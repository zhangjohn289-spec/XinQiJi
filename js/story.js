import {createScene} from './scene.js'
const sheets=['brush','sword','wake','lantern','turn','ending']
const extras={brush:[],sword:['camp','riders',9],lantern:['market','crowd'],ending:['river']}
const name=i=>typeof i==='number'?sheets[i>>2]+i%4:i
let c,chapter,frames,index,poem,scene,serial=0,locked=false,choice=0,drag=null,delayUntil=0
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function cancel(){
  serial++;scene?.stop();scene=null;drag=null;locked=false
  if(c)c.stage.onpointerup=null
}
async function load(i){
  const img=new Image()
  img.src=c.art(name(i))
  await img.decode()
  return [i,img]
}
async function play(ctx,id){
  cancel()
  c=ctx;chapter=id;index=choice=0
  const stamp=serial
  frames=c.data.story[id];poem=c.data.poems.find(p=>p.id===id)
  const hall=c.stage.querySelector('.temple')
  const from=hall?.querySelector(id==='ending'?'.door':`[data-act="${id}"] .sphere`)
  const rect=from?.getBoundingClientRect()
  const center=rect?`${rect.x+rect.width/2}px ${rect.y+rect.height/2}px`:'50% 50%'
  from?.classList.add('entering')
  let art
  try{
    const images=[...new Set(frames.map(f=>f.image).concat(extras[id]))]
    const [pairs]=await Promise.all([Promise.all(images.map(load)),sleep(c.reduce.matches?0:500)])
    art=Object.fromEntries(pairs)
  }catch{
    if(serial===stamp)failed()
    return
  }
  if(serial!==stamp)return
  const previous=hall&&!c.reduce.matches?hall.cloneNode(true):null
  c.setPage('story',`<header></header><div class="shot"><canvas role="img"></canvas><div class="targets"></div></div><article></article>`)
  c.stage.style.setProperty('--sweep',0)
  scene=createScene(c.stage.querySelector('canvas'),art,id,c.reduce)
  wire()
  display()
  if(previous){
    const veil=document.createElement('div')
    veil.className='portal';veil.inert=true
    veil.append(previous);c.stage.append(veil)
    const r=Math.hypot(innerHeight,innerWidth)
    const mask=x=>`radial-gradient(circle at ${center},transparent ${x}px,#000 ${x+45}px)`
    veil.animate(Array.from({length:35},(_,i)=>({maskImage:mask(r*(i/34)**1.65)})),{duration:730,fill:'forwards'}).finished.then(()=>veil.remove(),()=>veil.remove())
  }
}
function failed(){
  c.setPage('story',c.header(chapter==='ending'?'menu':'exit','')+c.action('retry',c.t.error,'primary retry'))
}
function line(zh,tr,lang){
  return `<p lang="zh-Hans" class="original">${zh}</p><p class="verse" lang="${lang}">${tr}</p>`
}
function caption(f){
  const {t,lang,dictionary,data}=c
  if(!f.content)return ''
  const foreign=lang==='zh'?poem?.lang||'en':lang
  if(f.content==='end')return '<div class="last" lang="zh-Hans">剑光笔影</div>'+line(dictionary.zh.end,dictionary[foreign].end,foreign)
  const [a,b,n]=f.content,lines=poem.lines.slice(a,b)
  const hint=data[lang+'-notes'][chapter][n]
  const dialogue=f.speech?`<div class="speech"><small>${t.drama}</small><span lang="zh-Hans">${dictionary.zh[f.speech]}</span><i lang="${foreign}">${dictionary[foreign][f.speech]}</i></div>`:''
  return dialogue+line(lines.map(([zh],i)=>`<span class="${chapter==='brush'&&[1,2,5,6].includes(i+a)?'echo':''}">${zh}</span>`).join(''),lines.map(l=>l[1]).join('<br>'),poem.lang)+
    (hint?`<details><summary>${t.read}</summary><p>${hint}</p></details>`:'')
}
const keys={u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'}
const arrow={u:'↑',d:'↓',l:'←',r:'→'}
function display(refresh=false){
  const {stage,t,lang,data,action,header}=c,f=frames[index]
  const old=stage.querySelector('article'),expanded=old.querySelector('details')?.open,top=old.scrollTop
  const label=t.names[poem?data.poems.indexOf(poem):3]+(poem?'　 /　<span lang="zh-Hans">'+poem.title.split('·')[0]+'</span>':'')
  stage.querySelector('header').outerHTML=header(poem?'exit':'',f.action==='back'?'':label)
  stage.dataset.node=f.node;stage.dataset.frame=index
  stage.querySelector('canvas').ariaLabel=data[lang+'-notes'].alt[choice||f.image]
  const target=stage.querySelector('.targets'),a=f.action
  let footer=''
  const pin=(cmd,icon,x,y)=>`<button class="pin" data-act="${cmd}" style="left:${x*100}%;top:${y*100}%" aria-label="${t[cmd]}"><b>${icon}</b><span>${t[cmd]}</span></button>`
  target.innerHTML=''
  if(a==='seek'){
    target.innerHTML=pin('left','←',.2,.36)+pin('right','→',.8,.36)
    footer=choice?action('edge',t.edge+'　›','primary'):`<span class="cue">${t.pan}</span>`
  }else if(f.axis){
    target.innerHTML=pin(a,arrow[f.axis],...f.anchor)
    footer=`<span class="cue">${['gallop','spur'].includes(a)?t.pilot:t.drag}</span>`
  }else footer=action(a,t[a]+'　›','primary')
  old.outerHTML=`<article tabindex="-1" class="reading ${f.node} ${refresh?'same':''}"><section class="words" aria-live="polite">${caption(f)}</section><footer>${footer}</footer></article>`
  if(refresh){
    const aid=stage.querySelector('details')
    if(aid)aid.open=!!expanded
    stage.querySelector('article').scrollTop=top
  }
  c.focusMain()
}
function refreshStory(){
  if(c.stage.querySelector('.retry'))return failed()
  if(scene)display(true)
}
function cue(value){
  scene.progress=value
  c.stage.style.setProperty('--sweep',value)
}
function gate(value){
  locked=value
  c.stage.classList.toggle('moving',value)
  c.stage.querySelector('.targets').inert=value
  c.stage.querySelector('article').inert=value
}
async function travel(to=1){
  const stamp=serial, rig=scene, f=frames[index]
  gate(true)
  const start=rig.progress
  if(!c.reduce.matches)await rig.glide(start,to,Math.max(240,f.ms*Math.abs(to-start)),cue)
  if(stamp!==serial)return
  if(!to){cue(0);gate(false);return}
  index++;choice=0
  rig.pose(index)
  cue(0);display()
  const node=frames[index].node
  if(node==='B6'||node==='B7'||node==='C6'||node==='A5'){
    c.stage.classList.add('rest')
    await sleep(c.reduce.matches?50:node==='B6'?1650:1450)
    if(stamp!==serial)return
    c.stage.classList.remove('rest')
  }
  gate(false)
}
function observe(v,snap){
  if(locked||!scene)return
  scene.seek(v,snap)
  choice=v<-.22?16:v>.22?17:0
  const target=c.stage.querySelector('.targets')
  target.dataset.facing=choice?name(choice):'center'
  const {t,action}=c
  c.stage.querySelector('canvas').ariaLabel=c.data[c.lang+'-notes'].alt[choice||15]
  c.stage.querySelector('footer').innerHTML=choice?action('edge',t.edge+'　›','primary'):`<span class="cue">${t.pan}</span>`
}
function advance(cmd){
  if(cmd==='retry')return play(c,chapter)
  if(!scene||locked||drag)return
  const f=frames[index]
  if(f.action==='seek'){
    if(cmd==='left'||cmd==='right')return observe(cmd==='left'?-1:1,true)
    if(cmd!=='edge'||!choice)return
  }else if(cmd!==f.action)return
  if(cmd==='finish')return c.finish(chapter)
  if(cmd==='back')return c.home()
  travel()
}
function wire(){
  const shot=c.stage.querySelector('.shot')
  // Some touch browsers suppress the synthetic click immediately after a swipe.
  // Commit the waterfront action once on touch release, retaining native keyboard clicks.
  c.stage.onpointerup=e=>{
    if(e.pointerType==='touch'&&e.target.closest('[data-act="edge"]'))advance('edge')
  }
  const norm=e=>{
    const b=shot.getBoundingClientRect()
    return [(e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height]
  }
  shot.onpointerdown=e=>{
    const f=frames[index]
    if(!e.isPrimary||e.button!==0||locked||!f.axis||drag)return
    if(f.action==='seek'&&e.target.closest('button'))return
    const [x,y]=norm(e)
    drag={id:e.pointerId,x,y,a:f.action,axis:f.axis,pin:e.target.closest('button'),start:scene.pan}
    const owner=drag.pin||shot
    owner.setPointerCapture(e.pointerId)
    if(['gallop','spur'].includes(f.action)&&!c.reduce.matches)scene.hold=performance.now()
  }
  shot.onpointermove=e=>{
    if(!scene)return
    const [x,y]=norm(e)
    scene.look(x,y)
    if(!drag||drag.id!==e.pointerId)return
    const dx=x-drag.x,dy=y-drag.y
    if(drag.axis==='h'){
      scene.seek(drag.start-dx*2.8,false)
    }else{
      const amount={r:dx,l:-dx,u:-dy,d:dy}[drag.axis]
      const p=Math.min(drag.a==='spur'?.63:.91,Math.max(0,amount*2.8))
      if(p>.04||drag.moved){
        drag.moved=true;scene.hold=0
        cue(c.reduce.matches?0:p);drag.p=p
        c.stage.classList.add('scrubbing')
      }
    }
  }
  function release(e,cancelled){
    if(!drag||e.pointerId!==drag.id)return
    const d=drag;drag=null
    scene.hold=0
    c.stage.classList.remove('scrubbing')
    if(!d.moved&&d.pin&&!cancelled&&scene.progress<.3){
      delayUntil=0
      scene.progress=0
      return
    }
    delayUntil=performance.now()+140
    if(d.axis==='h')observe(cancelled?d.start:scene.pan,false)
    else if(!cancelled&&(d.p>.31||scene.progress>=.3))travel()
    else if(scene.progress>0)travel(0)
  }
  shot.onpointerup=e=>release(e,false)
  shot.onpointercancel=shot.onlostpointercapture=e=>release(e,true)
  shot.onpointerleave=()=>{if(!drag)scene?.look(.5,.5)}
  shot.addEventListener('click',e=>{
    if(e.detail&&performance.now()<delayUntil)e.stopPropagation()
  },true)
}
function keyAction(e){
  if(!scene||locked||drag||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('summary,button'))return
  const f=frames[index]
  if(f.action==='seek'&&['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();observe(e.key==='ArrowLeft'?-1:1,true)
  }else if(f.axis&&keys[f.axis]===e.key&&!['turn','final'].includes(f.action)){
    e.preventDefault();advance(f.action)
  }
}
export {play,advance,refreshStory,cancel,keyAction}
