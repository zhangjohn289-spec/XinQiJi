import {ids,load,save} from './progress.js'
import {play,advance,refreshStory,cancel,keyAction} from './story.js'
import {archive,selectSection} from './archive.js'

const stage=document.querySelector('main'), notice=document.querySelector('aside'), modal=document.querySelector('dialog')
const languages=['zh','en','fr'], names=['简体中文','English','Français']
const state=load(), dictionary={}, reduce=matchMedia('(prefers-reduced-motion: reduce)')
let page, timer, pending=false, t
const file=async key=>(await fetch('./data/'+key+'.json')).json()
const art=key=>'./assets/'+key+'.webp'
const action=(key,label,cls='')=>'<button class="'+cls+'" data-act="'+key+'">'+label+'</button>'
const langButtons=()=>languages.map((l,i)=>action('lang:'+l,names[i],state.lang===l?'active':'')).join('')
const header=(back='',label='')=>`<header>${back?action(back,'‹　'+t[back],'nav'):'<span></span>'}<span class="caption">${label}</span><div>${action('langs','◎　'+names[languages.indexOf(state.lang)],'nav')}</div></header>`
function message(str){
  clearTimeout(timer)
  notice.textContent=str
  timer=setTimeout(()=>notice.textContent='',3600)
}
function focusMain(){
  const el=stage.querySelector('h1,article,[tabindex="-1"]')||stage
  el.tabIndex=-1;el.focus({preventScroll:true})
}
function setPage(name,html){
  if(name!==page)notice.textContent=''
  delete stage.dataset.node
  delete stage.dataset.frame
  stage.style.removeProperty('--mx');stage.style.removeProperty('--my')
  page=name;stage.className=name;stage.innerHTML=html;focusMain()
}
function home(){
  cancel()
  const intro=!languages.includes(state.lang)
  setPage('home',`<div class="depth"><div class="cover"></div><div class="dust"></div></div>${intro?'':header()}
  <section class="front"><div class="kicker">${intro?'辛弃疾　·　XIN QIJI':t.subtitle}</div>
  <h1 lang="zh-Hans">剑光笔影<small>稼<br>轩</small></h1>
  <div class="translation">${intro||state.lang==='zh'?dictionary.en.title:t.title}</div>
  <nav>${intro?langButtons():action('hall',t.story,'lead')+action('archive',t.archive)}</nav></section>
  <div class="edition">${intro||state.lang==='zh'?'南 宋':state.lang==='en'?'Southern Song':'Song du Sud'}　 /　 1140 — 1207</div>`)
  new Image().src=art('hall')
}
function hall(from,first){
  cancel()
  const count=state.done.size, open=count===3
  pending=!!from
  setPage('hall',`<div class="depth"><div class="wall"></div></div>${header('menu',t.hall)}
  <section class="temple ${open?'open':''} ${from?'returning':''} ${first&&open?'unlock':''}">
  <div class="doorway"><div class="gateway"></div>
  <button class="door" data-act="door" aria-label="${open?t.ready:t.gate}">
  <span class="lights">${ids.map(k=>'<i class="'+(state.done.has(k)?'lit ':'')+(k===from?'fresh':'')+'"></i>').join('')}</span>
  ${open?'<strong>'+t.ready+'　›</strong>':''}</button></div>
  <div class="orbs">${ids.map((k,i)=>`<button class="orb ${state.done.has(k)?'lit':''} ${k===from?'glow':''}" data-act="${k}">
  <span class="sphere"><i class="vision ${k}"></i><b lang="zh-Hans">${'笔剑灯'[i]}</b></span>
  <span>${t.names[i]}</span><small>${state.done.has(k)?'✓ '+t.again:''}</small></button>`).join('')}</div>
  </section><div class="hint">${open?t.ready:t.choose}　·　${count} / 3</div>`)
  if(!from)return
  stage.querySelector('.temple').classList.add('arrive')
  const pos=s=>stage.querySelector(s).getBoundingClientRect()
  const a=pos('.glow .sphere'),b=pos('.fresh')
  const spark=document.createElement('em')
  spark.className='spark';stage.append(spark)
  for(let i=0;i<12;i++){
    const dot=i?spark.cloneNode():spark
    stage.append(dot)
    const path=Array.from({length:21},(_,j)=>{
      const p=j/20,x=(a.x+a.width/2)*(1-p)+(b.x+b.width/2)*p,y=(a.y+a.height/2)*(1-p)+(b.y+b.height/2)*p-60*Math.sin(p*Math.PI)
      return {transform:`translate(${x}px,${y}px) scale(${1-i*.066})`,opacity:1-i*.066}
    })
    dot.animate(path,{duration:reduce.matches?1:740,delay:reduce.matches?0:i*13,easing:'ease-in-out',fill:'backwards'}).finished.then(()=>dot.remove())
  }
  setTimeout(()=>pending=false,reduce.matches?120:first&&open?2100:900)
}
function finish(id){
  const first=!state.done.has(id)
  save(state,id);hall(id,first)
  if(state.error)message(t.warn)
}
function render(){
  if(page==='hall'&&stage.querySelector('.entering')){
    stage.querySelector('header').outerHTML=header('menu',t.hall)
  }
  else if(page==='hall')hall()
  else if(page==='story')refreshStory()
  else if(page==='archive')archive(ctx,true)
  else home()
}
function applyLanguage(lang){
  state.lang=lang;t=dictionary[lang];document.documentElement.lang=lang==='zh'?'zh-Hans':lang
  document.title=lang==='zh'?t.title:'剑光笔影 · '+t.title
  Object.assign(ctx,{t,lang})
}
const ctx={stage,art,action,header,setPage,focusMain,finish,home,dictionary,reduce,message}
function dialog(body){
  modal.innerHTML=body
  modal.showModal()
}
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
async function dispatch(key){
  if(pending)return
  const [cmd,arg]=key.split(':')
  if(cmd==='close'){modal.close();return}
  if(cmd==='langs')return dialog('<h2>'+t.language+'</h2>'+langButtons()+action('close',t.close))
  if(cmd==='lang'){
    modal.close();applyLanguage(arg);save(state);render()
    if(state.error)message(t.warn)
    return
  }
  if(cmd==='menu')return home()
  if(cmd==='hall'){modal.close();return hall()}
  if(cmd==='archive')return archive(ctx)
  if(cmd==='section')return selectSection(+arg)
  if(cmd==='exit')return dialog('<p>'+t.confirm+'</p>'+action('close',t.stay)+action('hall',t.exit))
  if(cmd==='door'){
    if(state.done.size<3)return message(t.locked.replace('{n}',state.done.size))
    return play(ctx,'ending')
  }
  if(ids.includes(cmd))return play(ctx,cmd)
  return advance(key)
}
let lastAdvance=0
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]')
  if(!btn||btn.disabled)return
  if(btn.closest('.reading')&&e.detail){
    if(performance.now()-lastAdvance<145)return
    lastAdvance=performance.now()
  }
  dispatch(btn.dataset.act)
})
stage.addEventListener('pointermove',e=>{
  if(reduce.matches||!['home','hall'].includes(page)||pending)return
  stage.style.setProperty('--mx',(e.clientX/innerWidth-.5).toFixed(3))
  stage.style.setProperty('--my',(e.clientY/innerHeight-.5).toFixed(3))
})
document.addEventListener('keydown',e=>{
  if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault()
  if(!modal.open&&page==='story')keyAction(e)
})
async function start(){
  try{
    ctx.data={}
    await Promise.all(['story','poems',...languages.flatMap(l=>[l+'-ui',l+'-notes',l+'-archive'])].map(async k=>ctx.data[k]=await file(k)))
    languages.forEach(l=>dictionary[l]=ctx.data[l+'-ui'])
    if(languages.includes(state.lang))applyLanguage(state.lang)
    else state.lang=''
    home()
    if(state.lang&&state.error)message(t.warn)
  }catch{stage.innerHTML='<button onclick="location.reload()">重新加载 · Reload · Réessayer</button>'}
}
start()
