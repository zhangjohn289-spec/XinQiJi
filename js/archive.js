const refs=[
  ['《宋史》卷四〇一 · 辛棄疾','https://zh.wikisource.org/wiki/宋史/卷401#辛棄疾'],
  ['中國古詩文精讀 · 破陣子','https://www.classicalchineseliterature.org/article.php?article=破陣子（醉裏挑燈看劍）'],
  ['中國古詩文精讀 · 青玉案','https://www.classicalchineseliterature.org/article.php?article=青玉案・元夕（東風夜放花千樹）'],
  ['苏州科技大学 · 唐诗宋词格律简介（二）','https://yuwei.usts.edu.cn/info/1014/1249.htm']
]
let c,section=0
function contents(){
  const {data,t,lang}=c,copy=data[lang+'-archive']
  const paragraphs=(...keys)=>keys.map(k=>'<p>'+copy[k]+'</p>').join('')
  const parts=data.poems.map((p,i)=>{
    const letter='ABC'[i]
    const title=`<h3 lang="zh-Hans">${p.title}</h3><em lang="${p.lang}">${p.foreign.join('<br>')} · ${p.lang==='en'?'English':'Français'}</em>`
    if(section===1){
      const groups=data.story[p.id].filter(f=>Array.isArray(f.content))
      const lines=groups.map(({content:[a,b,n]})=>{
        const pair=p.lines.slice(a,b)
        const aid=data[lang+'-notes'][p.id][n]
        return `<div class="pair"><div lang="zh-Hans">${pair.map(l=>l[0]).join('')}</div>
          <div lang="${p.lang}">${pair.map(l=>l[1]).join('<br>')}</div>
          ${aid?'<details><summary>'+t.read+'</summary><p>'+aid+'</p></details>':''}</div>`
      }).join('')
      return title+lines
    }
    return title+paragraphs([null,null,'note','read','comp'][section]+letter)
  }).join('')
  const sources='<h3>'+t.source+'</h3>'+refs.map(([name,url],i)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">[${i+1}] ${name} ↗</a>`).join('')
  return [paragraphs('bio','politics','lens'),paragraphs('form')+parts,parts,parts,paragraphs('compare')+parts,paragraphs('audience','outreach'),paragraphs('about','arts')+sources][section]
}
export function archive(ctx,keep=false,n=0){
  c=ctx
  const {stage,t,action,setPage,header}=c
  if(!keep)section=n
  const before=stage.querySelector('article')
  const blocks=el=>[...el.querySelectorAll(':scope > p,:scope > h3,.pair,a')]
  let index=0,offset=0,opened=[]
  if(keep&&before){
    index=blocks(before).findIndex(b=>b.getBoundingClientRect().bottom>before.getBoundingClientRect().top)
    offset=blocks(before)[index]?.getBoundingClientRect().top-before.getBoundingClientRect().top
    opened=[...before.querySelectorAll('details')].map(d=>d.open)
  }
  const nav=t.sections.map((s,i)=>action('section:'+i,'0'+(i+1)+'　'+s,i===section?'active':'')).join('')
  setPage('archive',header('menu',t.archive)+`<div class="library"><nav>${nav}</nav>
    <article tabindex="-1"><h1>${t.sections[section]}</h1>${contents()}</article></div>`)
  const after=stage.querySelector('article')
  stage.querySelector('nav .active').scrollIntoView({block:'nearest',inline:'center'})
  if(keep&&index>=0&&before.scrollTop!==undefined){
    after.querySelectorAll('details').forEach((d,i)=>d.open=!!opened[i])
    const target=blocks(after)[index]
    if(target)after.scrollTop+=target.getBoundingClientRect().top-after.getBoundingClientRect().top-offset
  }
}
export function selectSection(n){archive(c,false,n)}
