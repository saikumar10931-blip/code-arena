import {DatabaseSync} from 'node:sqlite';
import {createClient,type Client,type InValue} from '@libsql/client/web';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {defaults,type Content,type Community,type Entry} from './platform-data';

type DbUser={id:number;handle:string;name:string;ranked:number;password:string};
export class InputError extends Error{
  constructor(message:string,readonly status=400){super(message);}
}


type SqlValue = string|number|null;
type WriteResult = {changes:number;lastInsertRowid:bigint|number|undefined};
type PlatformDatabase = {
  execute(sql:string,args?:SqlValue[]):Promise<object[]>;
  write(sql:string,args?:SqlValue[]):Promise<WriteResult>;
};
let connection:Promise<PlatformDatabase>|undefined;
async function initialize():Promise<PlatformDatabase>{
  const schema=readFileSync(join(process.cwd(),'database/migrations/001-platform.sql'),'utf8');
  const url=process.env.TURSO_DATABASE_URL;
  const token=process.env.TURSO_AUTH_TOKEN;
  if(url||token||process.env.VERCEL==='1'){
    if(!url||!token||!/^libsql:\/\/|^https:\/\//.test(url))throw new InputError('Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for the hosted database.',503);
    const client:Client=createClient({url:url.replace(/^libsql:\/\//,'https://'),authToken:token});
    try{
      const statements=schema.split(';').map(statement=>statement.trim()).filter(Boolean);
      await client.batch([...statements,{sql:'INSERT OR IGNORE INTO content VALUES(1,?)',args:[JSON.stringify(defaults)]}],'write');
    }catch(error){client.close();throw error;}
    return {
      async execute(sql,args=[]){return (await client.execute({sql,args:args as InValue[]})).rows;},
      async write(sql,args=[]){
        const result=await client.execute({sql,args:args as InValue[]});
        return {changes:result.rowsAffected,lastInsertRowid:result.lastInsertRowid};
      },
    };
  }
  const directory=process.env.CODEARENA_DATA_DIR||join(process.cwd(),'.data');
  mkdirSync(directory,{recursive:true});
  const local=new DatabaseSync(join(directory,'platform.sqlite'));
  local.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  local.exec(schema);
  local.prepare('INSERT OR IGNORE INTO content VALUES(1,?)').run(JSON.stringify(defaults));
  return {
    async execute(sql,args=[]){return local.prepare(sql).all(...args);},
    async write(sql,args=[]){
      const result=local.prepare(sql).run(...args);
      return {changes:Number(result.changes),lastInsertRowid:result.lastInsertRowid};
    },
  };
}
export function db(){
  connection??=initialize().catch(error=>{connection=undefined;throw error;});
  return connection;
}
export async function content(){
  const [row]=await (await db()).execute('SELECT json FROM content WHERE id=1') as {json:string}[];
  return {value:JSON.parse(row.json) as Content,revision:row.json};
}
export async function saveContent(value:Content,revision:string){
  const changed=await (await db()).write('UPDATE content SET json=? WHERE id=1 AND json=?',[JSON.stringify(value),revision]);
  if(!changed.changes)throw new InputError('Content changed during this update. Refresh and try again.',409);
}
export async function publicContent():Promise<Content>{
  const {value}=await content();
  return {
    ...value,
    questions:value.questions.filter(item=>item.enabled),
    placement:value.placement.filter(item=>item.enabled),
    achievements:value.achievements.filter(item=>item.enabled),
  };
}
export function passwordHash(password:string){
  const salt=randomBytes(16).toString('hex');
  return salt+':'+scryptSync(password,salt,64).toString('hex');
}
export function passwordMatches(password:string,hash:string){
  const [salt,key]=hash.split(':');
  const actual=scryptSync(password,salt,64);
  return timingSafeEqual(actual,Buffer.from(key,'hex'));
}
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
type Scope='player'|'admin';
export async function startSession(scope:Scope,id:number,seconds:number){
  const token=randomBytes(32).toString('hex');
  const conn=await db();
  await conn.write('DELETE FROM sessions WHERE expires<=?',[Date.now()]);
  await conn.write('INSERT INTO sessions VALUES(?,?,?,?)',[digest(token),scope,id,Date.now()+seconds*1000]);
  return token;
}
export async function session(token:string|undefined,scope:Scope){
  if(!token)return;
  const [row]=await (await db()).execute('SELECT user_id FROM sessions WHERE token=? AND scope=? AND expires>?',[digest(token),scope,Date.now()]) as {user_id:number}[];
  return row?.user_id;
}
export async function endSession(token:string|undefined,scope:Scope){
  if(token)await (await db()).write('DELETE FROM sessions WHERE token=? AND scope=?',[digest(token),scope]);
}
export async function rateLimit(key:string,limit:number){
  const now=Date.now();
  const conn=await db();
  await conn.write('DELETE FROM auth_limits WHERE expires<=?',[now]);
  const [row]=await conn.execute('INSERT INTO auth_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts',[key,now+600000]) as {attempts:number}[];
  if(row.attempts>limit)throw new InputError('Too many attempts. Try again in ten minutes.',429);
}
export async function player(handle:string){
  const [user]=await (await db()).execute('SELECT * FROM players WHERE handle=?',[handle]) as DbUser[];
  return user;
}
export async function community(id:number|undefined):Promise<Community>{
  if(!id)return {identity:null,friends:[]};
  const conn=await db();
  const [user]=await conn.execute('SELECT handle,name,ranked FROM players WHERE id=?',[id]) as Pick<DbUser,'handle'|'name'|'ranked'>[];
  if(!user)return {identity:null,friends:[]};
  const rows=await conn.execute(`
    SELECT f.id,p.handle,p.name,
      CASE WHEN f.accepted=1 THEN 'accepted' WHEN f.sender=? THEN 'outgoing' ELSE 'incoming' END AS direction
    FROM friends f JOIN players p ON p.id=CASE WHEN f.low=? THEN f.high ELSE f.low END
    WHERE f.low=? OR f.high=? ORDER BY p.name COLLATE NOCASE,p.handle
  `,[id,id,id,id]) as Community['friends'];
  return {identity:{...user,ranked:Boolean(user.ranked)},friends:rows};
}
export async function boardEntries(id?:number,onlyFriends=false,includePrivate=false):Promise<Entry[]>{
  if(onlyFriends&&!id)return [];
  const sql=`SELECT p.handle,p.name,b.score FROM board_entries b JOIN players p ON p.id=b.player
    WHERE ${includePrivate?'1=1':'p.ranked=1'}
    ${onlyFriends?'AND (p.id=? OR EXISTS(SELECT 1 FROM friends f WHERE f.accepted=1 AND ((f.low=? AND f.high=p.id) OR (f.high=? AND f.low=p.id))))':''}
    ORDER BY b.score DESC,p.handle`;
  return await (await db()).execute(sql,onlyFriends?[id!,id!,id!]:[]) as Entry[];
}


