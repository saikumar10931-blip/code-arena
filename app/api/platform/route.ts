import {NextRequest, NextResponse} from 'next/server';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {games} from '../../../lib/catalog';
import {rules,sectors} from '../../../lib/platform-data';
import {InputError,boardEntries,community,content,db,endSession,passwordHash,passwordMatches,player,publicContent,rateLimit,saveContent,session,startSession} from '../../../lib/platform-server';
import {isQuizGame} from '../../../lib/practice-formats';

export const runtime='nodejs';
const playerCookie='codearena_player';
const adminCookie='codearena_admin';
const headers={'Cache-Control':'private, no-store'};
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers});
const gameIds=new Set<string>(games.map(game=>game.id));
function text(value:unknown,label:string,max=120,min=1){
  if(typeof value!=='string'||value.trim().length<min||value.length>max)throw new InputError(label+' must be '+min+'–'+max+' characters.');
  return value.trim();
}
function password(value:unknown,min:number){
  if(typeof value!=='string'||value.length<min||value.length>128)throw new InputError('Password must be '+min+'–128 characters.');
  return value;
}
function number(value:unknown,label:string,min:number,max:number){
  if(typeof value!=='number'||!Number.isInteger(value)||value<min||value>max)throw new InputError(label+' must be a whole number from '+min+' to '+max+'.');
  return value;
}
function handle(value:unknown){
  const name=text(value,'Handle',24,3).toLowerCase();
  if(!/^[a-z0-9_]+$/.test(name))throw new InputError('Use only letters, numbers, and underscores in handles.');
  return name;
}
function game(value:unknown){
  const id=text(value,'Game',40);
  if(!gameIds.has(id))throw new InputError('Choose an available game.');
  return id;
}
function date(value:unknown){
  const day=text(value,'Date',10);
  const parsed=new Date(day+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)throw new InputError('Enter a valid calendar date.');
  return day;
}
function requestOrigin(request:NextRequest){
  if(process.env.CODEARENA_ORIGIN)return new URL(process.env.CODEARENA_ORIGIN).origin;
  const host=request.headers.get('host');
  const scheme=process.env.VERCEL==='1'?'https:':request.nextUrl.protocol;
  return host?new URL(scheme+'//'+host).origin:request.nextUrl.origin;
}
async function setup(request:NextRequest){
  if((await (await db()).execute('SELECT 1 FROM admin')).length)return null;
  if(process.env.CODEARENA_SETUP_KEY)return 'key';
  if(process.env.VERCEL!=='1'&&process.env.CODEARENA_LOCAL_SETUP==='1'&&['localhost','127.0.0.1','[::1]'].includes(new URL(requestOrigin(request)).hostname))return 'local';
  return null;
}
function origin(request:NextRequest){
  if(request.headers.get('origin')!==requestOrigin(request))throw new InputError('This request must come from CodeArena.',403);
}
function result(error:unknown){
  if(error instanceof InputError)return json({error:error.message},error.status);
  console.error('CodeArena platform error',error);
  return json({error:'The platform could not complete this request. Please retry.'},500);
}
async function auth(request:NextRequest,scope:'player'|'admin',id:number){
  const maxAge=scope==='admin'?8*3600:30*86400;
  const cookie=scope==='admin'?adminCookie:playerCookie;
  await endSession(request.cookies.get(cookie)?.value,scope);
  const response=json({ok:true});
  response.cookies.set(cookie,await startSession(scope,id,maxAge),{httpOnly:true,sameSite:'strict',secure:requestOrigin(request).startsWith('https:'),path:'/',maxAge});
  return response;
}
export async function GET(request:NextRequest){
  try{
    const view=request.nextUrl.searchParams.get('view');
    if(view==='admin'){
      const signedIn=Boolean(await session(request.cookies.get(adminCookie)?.value,'admin'));
      return json(signedIn?{signedIn,setup:null,content:(await content()).value,entries:await boardEntries(undefined,false,true)}:{signedIn,setup:await setup(request)});
    }
    if(view==='community')return json(await community(await session(request.cookies.get(playerCookie)?.value,'player')));
    if(view==='board'){
      const board=(await publicContent()).board;
      const onlyFriends=request.nextUrl.searchParams.get('group')==='friends';
      const id=await session(request.cookies.get(playerCookie)?.value,'player');
      return json({board,entries:board.enabled?await boardEntries(id,onlyFriends):[],signedIn:Boolean(id)});
    }
    return json(await publicContent());
  }catch(error){return result(error);}
}
export async function POST(request:NextRequest){
  try{
    origin(request);
    const payload=await request.text();
    if(payload.length>20000)throw new InputError('This update is too large.',413);
    let body:Record<string,unknown>;
    try{body=JSON.parse(payload);if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}
    catch{throw new InputError('Send a valid update.');}
    const action=text(body.action,'Action',32);
    const conn=await db();
    if(action==='admin-setup'){
      const mode=await setup(request);
      if(!mode)throw new InputError('Admin setup is unavailable.',403);
      await rateLimit('admin-setup',10);
      if(mode==='key'){
        const key=Buffer.from(process.env.CODEARENA_SETUP_KEY!);
        const supplied=Buffer.from(text(body.key,'Setup key',256));
        if(key.length!==supplied.length||!timingSafeEqual(key,supplied))throw new InputError('Invalid setup key.',403);
      }
      const inserted=await conn.write('INSERT OR IGNORE INTO admin VALUES(1,?)',[passwordHash(password(body.password,12))]);
      if(!inserted.changes)throw new InputError('The admin account already exists.',409);
      return await auth(request,'admin',1);
    }
    if(action==='admin-login'){
      await rateLimit('admin-login',12);
      const [row]=await conn.execute('SELECT password FROM admin WHERE id=1') as {password:string}[];
      if(!row||!passwordMatches(password(body.password,1),row.password))throw new InputError('Incorrect admin password.',401);
      return await auth(request,'admin',1);
    }
    if(action==='player-register'||action==='player-login'){
      const name=handle(body.handle);
      await rateLimit('community-auth',100);
      await rateLimit('player:'+name,12);
      const secret=password(body.password,action==='player-register'?8:1);
      const found=await player(name);
      if(action==='player-login'){
        if(!found||!passwordMatches(secret,found.password))throw new InputError('Incorrect handle or password.',401);
        return await auth(request,'player',found.id);
      }
      const inserted=await conn.write('INSERT OR IGNORE INTO players(handle,name,password) VALUES(?,?,?)',[name,text(body.name,'Display name',40),passwordHash(secret)]);
      if(!inserted.changes)throw new InputError('That handle is already taken.',409);
      return await auth(request,'player',Number(inserted.lastInsertRowid));
    }
    if(action==='admin-logout'||action==='player-logout'){
      const scope=action==='admin-logout'?'admin':'player';
      const cookie=scope==='admin'?adminCookie:playerCookie;
      await endSession(request.cookies.get(cookie)?.value,scope);
      const response=json({ok:true});
      response.cookies.set(cookie,'',{httpOnly:true,sameSite:'strict',path:'/',maxAge:0});
      return response;
    }
    if(action.startsWith('friend-')||action==='player-privacy'){
      const id=await session(request.cookies.get(playerCookie)?.value,'player');
      if(!id)throw new InputError('Sign in to your community account first.',401);
      if(action==='player-privacy'){
        if(typeof body.ranked!=='boolean')throw new InputError('Choose a ranking visibility setting.');
        await conn.write('UPDATE players SET ranked=? WHERE id=?',[Number(body.ranked),id]);
      }else if(action==='friend-request'){
        const target=await player(handle(body.handle));
        if(!target||target.id===id)throw new InputError('Enter another registered player’s handle.');
        const [low,high]=[id,target.id].sort((a,b)=>a-b);
        const inserted=await conn.write('INSERT OR IGNORE INTO friends(low,high,sender) VALUES(?,?,?)',[low,high,id]);
        if(!inserted.changes)throw new InputError('A friendship or request already exists.',409);
      }else{
        const rowId=number(body.id,'Request',1,Number.MAX_SAFE_INTEGER);
        const scope='id=? AND (low=? OR high=?)';
        const operations={
          'friend-accept':`UPDATE friends SET accepted=1 WHERE ${scope} AND accepted=0 AND sender<>?`,
          'friend-decline':`DELETE FROM friends WHERE ${scope} AND accepted=0 AND sender<>?`,
          'friend-cancel':`DELETE FROM friends WHERE ${scope} AND accepted=0 AND sender=?`,
          'friend-remove':`DELETE FROM friends WHERE ${scope} AND accepted=1`,
        };
        const query=operations[action as keyof typeof operations];
        if(!query)throw new InputError('Unknown action.');
        const changed=await conn.write(query,action==='friend-remove'?[rowId,id,id]:[rowId,id,id,id]);
        if(!changed.changes)throw new InputError('That request or friendship is no longer available.',409);
      }
      return json(await community(id));
    }
    if(!await session(request.cookies.get(adminCookie)?.value,'admin'))throw new InputError('Admin sign-in required.',403);
    const {value:data,revision}=await content();
    const id=body.id?text(body.id,'Item ID',80):randomUUID();
    const enabled=body.enabled!==false;
    if(action==='question-save'){
      if(!isQuizGame(String(body.game)))throw new InputError('Choose Bug Hunter or Output Predictor.');
      const gameId=body.game as 'bug-hunter'|'output-predictor';
      const sector=text(body.sector,'Sector',70);
      if(!(sectors as readonly string[]).includes(sector))throw new InputError('Choose a listed sector.');
      if(!Array.isArray(body.choices)||body.choices.length!==3)throw new InputError('Add three choices.');
      const choices=body.choices.map((value,index)=>text(value,'Choice '+(index+1),350));
      if(new Set(choices.map(value=>value.toLowerCase())).size!==3)throw new InputError('Answer choices must be distinct.');
      if(body.code!==undefined&&(typeof body.code!=='string'||body.code.length>2400))throw new InputError('Code or context must be at most 2,400 characters.');
      const value={id,game:gameId,sector,level:number(body.level,'Difficulty',0,2),enabled,prompt:text(body.prompt,'Prompt',240),code:typeof body.code==='string'?body.code:'',choices,answer:number(body.answer,'Correct answer',0,2),hint:text(body.hint,'Hint',500),why:text(body.why,'Explanation',900)};
      data.questions=[...data.questions.filter(item=>item.id!==id),value];
    }else if(action==='daily-save'){
      const day=date(body.date);
      data.daily=[...data.daily.filter(item=>item.date!==day),{date:day,game:game(body.game),title:text(body.title,'Title',80),description:text(body.description,'Instructions',450)}];
    }else if(action==='placement-save'){
      data.placement=[...data.placement.filter(item=>item.id!==id),{id,game:game(body.game),title:text(body.title,'Title',80),description:text(body.description,'Description',450),enabled}];
    }else if(action==='achievement-save'){
      const rule=rules.find(item=>item.id===body.rule);
      if(!rule)throw new InputError('Choose an achievement rule.');
      data.achievements=[...data.achievements.filter(item=>item.id!==id),{id,title:text(body.title,'Title',80),description:text(body.description,'Description',450),rule:rule.id,threshold:number(body.threshold,'Target',1,1000000),enabled}];
    }else if(action==='board-save'){
      data.board={title:text(body.title,'Title',80),description:text(body.description,'Description',450),enabled};
    }else if(action==='board-entry'||action==='board-delete'){
      const user=await player(handle(body.handle));
      if(!user)throw new InputError('That handle is not registered.',404);
      if(action==='board-entry')await conn.write('INSERT INTO board_entries VALUES(?,?) ON CONFLICT(player) DO UPDATE SET score=excluded.score',[user.id,number(body.score,'Score',0,1000000)]);
      else await conn.write('DELETE FROM board_entries WHERE player=?',[user.id]);
      return json({content:(await content()).value,entries:await boardEntries(undefined,false,true)});
    }else if(action==='daily-delete'){
      const day=date(body.date);
      data.daily=data.daily.filter(item=>item.date!==day);
    }else if(action==='question-delete'||action==='placement-delete'||action==='achievement-delete'){
      if(action==='question-delete')data.questions=data.questions.filter(item=>item.id!==id);
      if(action==='placement-delete')data.placement=data.placement.filter(item=>item.id!==id);
      if(action==='achievement-delete')data.achievements=data.achievements.filter(item=>item.id!==id);
    }else throw new InputError('Unknown action.');
    await saveContent(data,revision);
    return json({content:data,entries:await boardEntries(undefined,false,true)});
  }catch(error){return result(error);}
}



