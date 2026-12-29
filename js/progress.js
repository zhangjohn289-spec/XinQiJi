export const ids=['brush','sword','lantern']
const key='xin-qiji:progress', pref='xin-qiji:locale'
export function load(){
  const state={done:new Set(),lang:'',error:false,locked:false}
  try{
    state.lang=localStorage.getItem(pref)||''
    const raw=localStorage.getItem(key)
    if(raw!==null){
      const data=JSON.parse(raw)
      if(data?.version!==1){state.locked=true;throw Error()}
      state.done=new Set(ids.filter(k=>data[k+'Done']===true))
      if(ids.some(k=>typeof data[k+'Done']!=='boolean'))state.error=true
    }
  } catch{state.error=true}
  return state
}
export function save(state,chapter){
  if(ids.includes(chapter))state.done.add(chapter)
  try{
    if(chapter&&!state.locked){
      const data={version:1}
      ids.forEach(k=>data[k+'Done']=state.done.has(k))
      localStorage.setItem(key,JSON.stringify(data))
    }
    if(!chapter)localStorage.setItem(pref,state.lang)
  } catch{state.error=true}
}
