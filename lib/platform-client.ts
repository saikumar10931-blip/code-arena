'use client';
import {useEffect,useState} from 'react';
import {defaults,type Content} from './platform-data';
export async function platform<T>(view='',data?:Record<string,unknown>):Promise<T>{
  const response=await fetch('/api/platform'+(view?'?'+view:''),{
    cache:'no-store',
    ...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),
  });
  const result=await response.json();
  if(!response.ok)throw new Error(result.error??'Something went wrong. Please try again.');
  return result;
}
export function usePublished(){
  const [data,setData]=useState<Content>(defaults);
  useEffect(()=>{
    let active=true;
    function refresh(){void platform<Content>().then(value=>{if(active)setData(value);}).catch(()=>{});}
    refresh();
    window.addEventListener('focus',refresh);
    return ()=>{active=false;window.removeEventListener('focus',refresh);};
  },[]);
  return data;
}

