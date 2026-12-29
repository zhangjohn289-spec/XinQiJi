const {sin,cos,PI,abs,min,max,pow}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const frac=x=>x-Math.floor(x)
const rand=n=>frac(9431*sin(n*53.15+43))
const lerp=(a,b,p)=>a+(b-a)*p

// Camera width is 1000 world units. One persistent canvas per memory.
export function createScene(canvas,art,chapter,reduce){
  const g=canvas.getContext('2d',{alpha:false})
  const W=1000
  let H=600,t=0,u=0,v=0,tx=0,ty=0,age=0,index=0,pan=0,aim=0,run=0
  let raf,glide,last=0,dirty=true,poseTime=0
  const rig={
    progress:0,hold:0,
    get pan(){return pan},
    seek(n,smooth){
      aim=clamp(n,-1,1)
      if(!smooth||reduce.matches)pan=aim
      dirty=true
    },
    look(x,y){tx=x-.5;ty=y-.5},
    pose(i){
      index=i;poseTime=t;rig.progress=0;dirty=true
      if(chapter==='sword'&&i===6){tx=ty=u=v=0}
      paint()
    },
    glide(a,b,ms,update){
      return new Promise(done=>{glide={a,b,ms,update,done,time:performance.now()}})
    },
    stop(){cancelAnimationFrame(raf);observer.disconnect();glide?.done();glide=null}
  }
  function resize(){
    const s=canvas.getBoundingClientRect()
    if(!s.width||!s.height)return
    const scale=min(devicePixelRatio||1,1680/s.width,1100/s.height)
    canvas.width=Math.round(s.width*scale);canvas.height=Math.round(s.height*scale)
    H=W*canvas.height/canvas.width
    g.setTransform(canvas.width/W,0,0,canvas.width/W,0,0);dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize()
  function tick(stamp){
    raf=requestAnimationFrame(tick)
    if(document.hidden||document.querySelector('dialog[open]')){if(glide)glide.time+=stamp-last;last=stamp;return}
    if(reduce.matches&&!dirty&&!glide)return
    if(stamp-last<24&&!dirty)return
    const dt=clamp((stamp-last)/1000,0,.075)
    last=stamp
    if(!reduce.matches){
      t+=dt;u+=(tx-u)*min(1,dt*6);v+=(ty-v)*min(1,dt*6)
      pan+=(aim-pan)*min(1,dt*5.5)
      if(rig.hold)rig.progress=clamp((stamp-rig.hold)/1400,0,.68)
      if(chapter==='sword'&&index>=4&&index<6)run+=dt*(1.25+(index-4+rig.progress)*.7)
    }
    if(glide){
      const {a,b,ms,time,update,done}=glide
      const f=clamp((stamp-time)/ms)
      update(lerp(a,b,ease(f)))
      if(f===1){glide=null;done();return}
    }
    paint()
  }
  function paint(){
    dirty=false;age=t-poseTime
    g.fillStyle='#071719';g.fillRect(0,0,W,H)
    const p=rig.progress
    if(chapter==='brush')autumn(index,p)
    if(chapter==='lantern')festival(index,p)
    if(chapter==='sword')battle(index,p)
    if(chapter==='ending')passage(index,p)
    canvas.dataset.pose=index
    canvas.dataset.pan=pan.toFixed(3)
    canvas.dataset.progress=p.toFixed(3)
  }
  // Uniform lens projection. Background and foreground have independent travel.
  function picture(id,zoom=1.065,x=.5,y=.42,roll=0){
    const im=art[id],z=max(W/im.width,H/im.height)*zoom
    const w=im.width*z,h=im.height*z
    g.save();g.translate(500,H/2);g.rotate(roll)
    g.drawImage(im,-500-(w-W)*clamp(x),-H/2-(h-H)*clamp(y),w,h)
    g.restore()
  }
  function poly(pts,color){
    g.fillStyle=color;g.beginPath()
    pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    g.closePath();g.fill()
  }
  function stroke(x,y,a,b,width,col){
    g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
  }
  function glow(x,y,r,col,amount){
    g.save();g.globalAlpha*=clamp(amount)
    const l=g.createRadialGradient(x,y,0,x,y,r)
    l.addColorStop(0,col);l.addColorStop(1,col+'00')
    g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
  }
  function timber(x,w,shade='#431d14'){
    if(x<-w||x>W+w)return
    const l=g.createLinearGradient(x-w,0,x+w,0)
    ;['#180f0b',shade,'#23140f','#120e0b'].forEach((c,i)=>l.addColorStop([0,.18,.75,1][i],c))
    g.fillStyle=l;g.fillRect(x-w,0,w*2,H)
    for(let i=0;i<18;i++)stroke(x+w*(rand(i)*2-1),0,x+w*(rand(i)*2-1),H,.6,'#f0b96919')
    stroke(x-w+2,0,x-w+2,H,2,'#d1955c88')
    for(let y of [.12,.78])for(let a of [-5,0,12,16])stroke(x-w,y*H+a,x+w,y*H+a,1.4,'#b4854266')
  }
  function pass(p,before,after,dir=1,kind='wood'){
    if(p<=0)return before(0)
    if(p>=1)return after(0)
    const x=dir>0?1150-p*1300:p*1300-150
    g.save();g.beginPath();g.rect(x,0,-dir*1400,H);g.clip();before(p);g.restore()
    g.save();g.beginPath();g.rect(x,0,dir*1400,H);g.clip();after(1-p);g.restore()
    if(kind==='cloth')silk(x)
    else if(kind==='willow')willow(x)
    else timber(x,64,'#652e17')
  }
  function dust(n,wind=0,gold='#ffdb93',strength=1){
    g.save()
    for(let j=0;j<n;j++){
      const z=rand(j+31)
      const x=frac(rand(j)+t*(.006+.02*z+wind)+.04*sin(j+t*.3)-u*.09*z)*W
      const y=frac(rand(j+7)-t*(.012+.02*z)+.02*sin(t+j)-v*.08*z)*H
      g.globalAlpha=strength*(.26+.23*sin(j+t*1.7))
      g.fillStyle=gold;g.beginPath();g.arc(x,y,.55+z*1.65,0,PI*2);g.fill()
    }
    g.restore()
  }
  function leaf(x,y,s,a,red){
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s*(.6+.32*cos(a)))
    poly([[0,5],[-9,10],[-7,5],[-15,-1],[-8,-1],[-10,-10],[-4,-6],[0,-18],[4,-6],[10,-10],[8,-1],[15,-1],[7,5],[9,10]],red)
    stroke(0,-13,0,16,.8,'#f4bc78');stroke(0,4,8,-6,.6,'#f4bc78');stroke(0,4,-8,-6,.6,'#f4bc78')
    g.restore()
  }
  function autumnLeaves(wind=0,count=12){
    for(let j=0;j<count;j++){
      const z=.2+rand(j)*.8
      const x=frac(rand(j+24)+t*.026*z+wind*z*.6-u*.11*z+sin(t*.8+j)*.04)*W
      const y=frac(rand(j+9)+t*.078*z+sin(j+t)*.014+wind*.13)*(H+100)-50
      leaf(x,y,z**2*1.3+.14,t*(.58+z)+j+wind*4,j%3?'#ac3914':'#d57c1c')
    }
  }
  function autumn(i,p){
    const stairs=d=>{
      picture(0,1.03+.4*d,.54+.22*u,.5-.26*d+.12*v)
      glow(690-80*u,110,330,'#fff2b2',.24)
    }
    const balcony=(q,m=0)=>{
      const z=1.04+.095*sin(PI*q)+.58*m
      const x=.49+.12*u+.32*m+.28*sin(PI*2*q)
      const y=.34+.13*v
      // One camera and match points throughout the turn. The pillar hides the change of age.
      picture(1,z,x,y)
      if(q>0){
        g.fillStyle='rgba(225,114,30,'+(.26*q)+')'
        g.fillRect(0,0,W,H)
        const pole=1270-1550*q
        g.save();g.beginPath();g.rect(pole,0,2000,H);g.clip();picture(2,z,x,y);g.restore()
        timber(pole,82)
        glow(pole+123,170,325,'#fff1bd',.65*sin(PI*q))
      }
    }
    const close=d=>picture(3,1.055+.15*d,.55+.25*u,.36+.18*v)
    if(i===0)pass(p,stairs,d=>balcony(0,d*.13))
    if(i===1)balcony(p)
    if(i===2){
      balcony(1,p)
      if(p>0){
        const r=1200*ease((p-.13)/.87)
        g.save();g.beginPath();g.arc(797,.31*H,r,0,2*PI);g.clip();close(1-p);g.restore()
        glow(796,.31*H,480,'#ffe5af',.55*sin(p*PI))
      }
    }
    if(i===3)close(0)
    autumnLeaves(i+p,i>=3?4:13);dust(45)
  }
  function silk(x){
    const grad=g.createLinearGradient(x-108,0,x+108,0)
    ;['#50150f','#af4020','#762316','#54110e','#ae4623','#702015'].forEach((c,i)=>grad.addColorStop(i/5,c))
    g.fillStyle=grad;g.fillRect(x-108,0,216,H)
    for(let dx of [-103,-94,92,99])stroke(x+dx,0,x+dx,H,1.7,'#e3ad5c')
  }
  function standard(x,y,z,side){
    g.save();g.translate(x,y);g.scale(z*side,z)
    stroke(0,-28,0,H*4,7,'#48241a');stroke(2,-28,2,H*4,1.5,'#e0ae61')
    poly([[-7,-15],[0,-51],[7,-15],[0,0]],'#d29c55')
    for(let j=0;j<36;j++){
      const h=k=>7*sin(t*5-k*.28)+k*.38+2*cos(k*.35-t*3)
      const k=j*5,a=h(j),b=h(j+1),height=96-j*1.5+3*sin(j*.92)
      const r=125+Math.round(28*sin(t*5-j*.28))
      poly([[k,a],[k+6,b],[k+6,b+height],[k,a+height]],'rgb('+r+' 35 21)')
      for(let f of [4,height-7])stroke(k,a+f,k+5,b+f,2,'#d39a55')
    }
    g.restore()
  }
  function blade(raised){
    g.save();g.translate(860+50*u,H*(1.1-.28*raised))
    g.rotate(-.93+.75*raised+.022*sin(t*2))
    const h=H*.69
    poly([[-14,3],[-8,-h*.89],[0,-h],[10,-h*.89],[14,3]],'#9fced2')
    poly([[0,3],[0,-h],[10,-h*.88],[14,3]],'#48606a')
    stroke(-12,0,-3,-h*.94,2,'#ffedbd')
    poly([[-54,9],[-46,-12],[-21,-5],[0,-18],[22,-5],[46,-12],[54,9],[0,16]],'#9d5c24')
    stroke(-50,5,49,5,4,'#ffe2a3');stroke(0,15,0,250,19,'#33150f')
    glow(-5,-h*.78,31,'#fff2c5',.7)
    g.restore()
  }
  function camp(q){
    const yaw=clamp(.04+.92*q+.047*u)
    const bob=sin(PI*2*q*5)*.018
    picture('camp',max(1.23,W/H*.78)+.085*sin(PI*q),yaw,.57+.085*v+bob)
    // Near standards pass the eye faster than the distant rows of tents.
    for(let j=0;j<4;j++){
      const x=58+j*865-yaw*2460-64*u
      if(x>-200&&x<1220)standard(x,H*(.16+j%2*.09),.86+.08*sin(t),j%2?-1:1)
    }
    glow(445+1000*(.5-yaw),H*.47,250,'#ffad4f',.2+.045*sin(t*6))
    dust(55,.008)
    if(q>.53)blade(ease((q-.53)*2.2))
  }
  function charge(speed){
    const bounce=sin(run*6.28),sway=sin(run*3.14)
    picture(8,1.13+.09*speed,.49+.2*u+.055*sway,.54+.063*bounce+.09*v,.009*sway)
    const atlas=art.riders
    for(let j=0;j<6;j++){
      const side=j%2?1:-1
      const depth=.47+j*.098+.037*sin(run*1.6+j*3)
      const x=500+side*(depth**2*506+25*cos(run+j))-u*68*depth
      const h=H*depth*.57
      const phase=run*5+j*2.46
      const y=H*.38+depth*H*.045+sin(phase)*6
      const w=atlas.width/2
      g.drawImage(atlas,w*(j%2),0,w,atlas.height,x-h*.5,y,h,h)
      glow(x,y+h*.93,h*.58,'#fbd89c',.38)
    }
    for(let j=0;j<78;j++){
      const depth=frac(rand(j)+run*.27)**2,dx=rand(j+25)*2-1
      const x=500+dx*depth*1200,y=H*(.39+rand(j+7)*.65*depth)
      stroke(x,y,x+(x-500)*depth*.08,y+(y-H*.39)*.045,1.2*depth,'#fff1bd94')
    }
  }
  function battle(i,p){
    const lamp=d=>{
      picture(4,1.07+.24*d,.46+.25*u,.52-.32*d+.25*v,-.026*d)
      glow(186+80*u,H*(.34-.12*d),170+90*d,'#ffad32',.58+.07*sin(t*12))
      glow(506+u*580,H*.54-v*52,110,'#ffe5aa',.25+d*.7)
      dust(25)
    }
    if(i===0)pass(p,lamp,()=>camp(0),1,'cloth')
    if(i===1||i===2)camp((i-1+p)/2)
    if(i===3){
      const rush=ease((p-.25)/.74)
      pass(rush,()=>{camp(1);glow(790,180,320,'#ffe4ad',p*.4)},()=>charge(0),1,'cloth')
    }
    if(i===4)charge(p)
    if(i===5){
      // Only the final head pitch belongs to the dream. No compositing across the cut.
      if(p<.83)charge(1+p)
      else{
        const f=(p-.83)/.17
        picture(9,1.42+.32*f,.5,.39+.28*f,-.16+f*.55)
      }
    }
    if(i===6){
      const a=reduce.matches?8:age
      const shock=Math.exp(-1.36*a)
      const zoom=1.12+.19*shock+.21*p
      picture(10,zoom,.5+u*.47+.49*shock*cos(a*5),.46+v*.4+.4*p,-.068*shock*cos(a*4))
      if(p>0){
        const split=H*(1.3-1.6*p)
        g.save();g.beginPath();g.rect(0,split,W,H*2);g.clip()
        picture(11,1.07+.1*(1-p),.48+.16*u,p*.48)
        g.restore()
        const edge=g.createLinearGradient(0,split-82,0,split+82)
        edge.addColorStop(0,'#150f0e00');edge.addColorStop(.5,'#100e0dfc');edge.addColorStop(1,'#150f0e00')
        g.fillStyle=edge;g.fillRect(0,split-82,W,165)
      }
      dust(11,0,'#a1c9db',.65)
    }
    if(i===7){
      picture(11,1.07,.48+.16*u,.48+.25*v)
      glow(254,210,320,'#b9e1ef',.16*ease(age/2))
      dust(12,0,'#a1c9db',.65)
    }
  }
  function lantern(x,y,r,seed){
    if(x<-r*4||x>W+r*4)return
    g.save();g.translate(x,0);g.rotate(.038*sin(seed+t*1.1)+.015*u)
    stroke(0,0,0,y,1.3,'#412116')
    g.translate(0,y)
    const light=.55+.11*sin(seed+t*2.2)
    glow(0,0,r*3.1,'#fda22d',light)
    const paper=g.createRadialGradient(0,0,r*.12,0,0,r*1.16)
    paper.addColorStop(0,'#fff2aa');paper.addColorStop(.5,'#ff962e');paper.addColorStop(.88,'#b0240d');paper.addColorStop(1,'#600e09')
    g.beginPath();g.ellipse(0,0,r,r*1.18,0,0,2*PI);g.fillStyle=paper;g.fill()
    for(let j=1;j<=3;j++){
      g.strokeStyle='#8b361995';g.lineWidth=.9
      g.beginPath();g.ellipse(0,0,r*.31*j,r*1.16,0,0,PI*2);g.stroke()
    }
    for(let side of [-1,1]){
      stroke(-r*.45,r*1.12*side,r*.45,r*1.12*side,r*.22,'#602417')
      stroke(-r*.45,r*1.07*side,r*.45,r*1.07*side,r*.042,'#e9b950')
    }
    g.rotate(.1*sin(seed+t*2))
    stroke(0,r*1.18,0,r*1.55,1,'#ae5b24')
    stroke(0,r*1.5,0,r*2.1,r*.14,'#a83416')
    g.restore()
  }
  function fireworks(power){
    for(let k=0;k<4;k++){
      const stage=frac(t*.31+k*.27),r=(1-(1-stage)**3)*116
      const x=165+215*k+52*sin(k*3)-u*55,y=H*(.19+.14*rand(k+4))
      glow(x,y,172,'#ffe7b8',.29*(1-stage)*power)
      g.save();g.globalAlpha=power*pow(1-stage,1.8)
      for(let j=0;j<56;j++){
        const a=j*2.4,b=r*(.45+rand(j)*.72)
        const dx=cos(a)*b,dy=sin(a)*b
        stroke(x+dx*.91,y+dy*.91+64*stage**2,x+dx,y+dy+82*stage**2,j%2?1:2,'#fff4cb')
      }
      g.restore()
    }
  }
  function people(view,n,alpha=1){
    const im=art.crowd
    g.save();g.globalAlpha*=alpha
    for(let j=0;j<n;j++){
      const z=(j+.5)/n,dir=j%2?1:-1
      const walk=frac(rand(j*17+23)+dir*t*(.025+z*.03))
      const x=walk*1880-440-view*(460+z*440)-u*90*z
      const h=H*(.18+.67*z*z)
      if(x<-h*.5||x>W+h*.5)continue
      const y=H*(.45+.04*z)+sin(j+t*5.8)*h*.009
      g.save();g.translate(x,y);g.scale(dir,1)
      if(n>4)g.globalAlpha*=1-ease((x-710+view*510)/140)
      const w=im.width/4
      g.drawImage(im,w*(j%4),0,w,im.height,-h*.25,0,h*.5,h)
      g.restore()
    }
    g.restore()
  }
  function street(view,d=0){
    const yaw=clamp(.5+.47*view+.05*u)
    picture('market',max(1.16,W/H*.725)+.16*d,yaw,.48+.12*v)
    people(view,18,1-.76*d)
    for(let j=-5;j<=5;j++){
      const x=510+j*227-view*890-u*75
      lantern(x,47+rand(j+5)*73,13+rand(j+16)*13,j)
    }
    for(let side of [-1,1])lantern(500+side*444-view*1300-u*130,123+side*19,55,side+2)
    dust(58)
  }
  function willow(x){
    const bark=g.createLinearGradient(x-115,0,x+115,0)
    ;['#2a2c21','#131e1c','#101c1a','#172420','#353323'].forEach((v,k)=>bark.addColorStop(k/4,v))
    const side=(d,y)=>x+d*(114+sin(y*.013)*5)+12*sin(y*.009)
    const steps=Array.from({length:55},(_,k)=>k*H/54)
    poly([...steps.map(y=>[side(-1,y),y]),...steps.map(y=>[side(1,y),y]).reverse()],bark)
    for(let k=0;k<65;k++){
      const d=2*rand(k)-1
      g.beginPath();g.lineWidth=rand(k+43)*5+.35
      g.strokeStyle=k%3?'#0d191878':'#c4a97521'
      for(const y of steps)g.lineTo(side(d,y)+sin(.03*y+k)*5,y)
      g.stroke()
    }
  }
  function bank(reveal,d){
    picture(reveal?19:18,1.045+.21*d,.5+.34*u+(reveal?.42:-.42)*d,.58+.26*v,.017*sin(PI*d))
    if(reveal)glow(379-31*u,.596*H,95,'#ffc96b',.27+.08*sin(2*t))
    // Strands and leaves move at different speeds from the water.
    for(let j=0;j<29;j++){
      const x=rand(j+22)*1200-125-u*130+(reveal?-1:1)*d*510
      if(x>260&&x<755)continue
      let lastX=x,lastY=0
      for(let k=1;k<16;k++){
        const xx=x+sin(t*.72+j*.27+k*.14)*k*1.6-k*2
        const yy=(6+rand(j)*10)*k
        stroke(lastX,lastY,xx,yy,1,'#10211b')
        poly([[xx,yy],[xx+6,yy+7],[xx+4,yy+22]],'#14271edd')
        lastX=xx;lastY=yy
      }
    }
    for(let j=0;j<58;j++){
      const x=565+423*rand(j)+8*sin(t+j)
      const y=H*(.58+.24*rand(j+31))
      stroke(x,y,x+3+6*sin(t*.9+j),y,1,'#ffd89140')
    }
  }
  function festival(i,p){
    const stars=d=>{picture(12,1.17,.51+u*.2,.11+.84*d);fireworks(1-d)}
    const parade=q=>{
      picture(13,1.34+.1*sin(PI*q),.13+.73*q+.11*u,.36-.16*q+.12*v)
      people(.52*q,4,.85)
      lantern(746-q*780-90*u,93,42,2)
      lantern(1150-q*819-63*u,49,22,1)
      dust(80)
    }
    const scent=d=>{
      picture(14,1.18,.73-.65*d+.21*u,.21+.13*v)
      lantern(866+d*410-80*u,116,46,6)
      dust(52,.045)
    }
    if(i===0){
      const y=H*(1-p)
      g.save();g.beginPath();g.rect(0,0,W,y);g.clip();g.translate(0,y-H);stars(p);g.restore()
      g.save();g.beginPath();g.rect(0,y,W,H-y);g.clip();g.translate(0,y);parade(0);g.restore()
      if(p>0&&p<1){
        stroke(0,y,1000,y,19,'#3b2117')
        for(let j=0;j<7;j++)lantern(50+j*152,y+38,33,j)
      }
    }
    if(i===1)parade(p)
    if(i===2)pass(p,()=>parade(1),scent)
    if(i===3)pass(p,scent,d=>street(-.51*d))
    if(i===4)pass(p,d=>street(pan+(1-pan)*d,d),d=>bank(false,d),1,'willow')
    if(i===5){
      // Turn around the trunk. An angular sweep carries the near shore
      // across the field while the far water stays at a common horizon.
      const x=-132+1264*p
      g.save();g.beginPath();g.rect(x,0,1200,H);g.clip()
      g.translate(max(0,1000*p-49),0);bank(false,p);g.restore()
      if(p>0){
        g.save();g.beginPath();g.rect(0,0,Math.max(0,x),H);g.clip()
        g.translate(-max(0,1000*(1-p)-49),0);bank(true,1-p);g.restore()
        willow(x)
        for(let k=0;k<28;k++){
          const xx=x+126*sin(k*7),f=sin(t*.9+k)
          g.strokeStyle='#15251fee';g.lineWidth=1+k%3;g.beginPath()
          g.moveTo(xx,0);g.quadraticCurveTo(xx-77,88,xx-60+f*19,35+220*rand(k));g.stroke()
        }
      }
    }
    if(i===6)bank(true,0)
  }
  function corridor(q){
    picture('river',max(1.17,W/H*.74),.03+.94*q+.05*u,.42+.2*v)
    const vanish=500-52*u
    // Project pairs of pillars, rail and floor joints from a common vanishing point.
    const floor=H*.66
    const wash=g.createLinearGradient(0,floor,0,H)
    wash.addColorStop(0,'#422816');wash.addColorStop(.32,'#68432b');wash.addColorStop(1,'#281f1a')
    g.fillStyle=wash;g.fillRect(0,floor,W,H-floor)
    g.save();g.beginPath();g.rect(0,floor,W,H-floor);g.clip()
    glow(760-310*q,H*.72,310,'#ffcb6e',.52)
    for(let j=-16;j<=16;j++){
      const x=vanish+j*34
      stroke(x,floor,vanish+j*132,H,2,'#1a0e0c')
      stroke(x+1.5,floor,vanish+j*132+2,H,1,'#efb46f87')
      for(let line=0;line<16;line++){
        const n=j+rand(j*16+line)
        stroke(vanish+n*34,floor,vanish+n*132,H,1.4,line%3?'#210e0c25':'#ffcd781c')
      }
    }
    for(let j=0;j<8;j++){
      const z=frac(j/8+q*.65)
      stroke(0,floor+z**2*(H-floor),W,floor+z**2*(H-floor),1,'#220e08a6')
    }
    g.restore()
    for(let side of [-1,1]){
      const a=vanish+side*258,b=vanish+side*930
      stroke(a,H*.59,b,H*.79,13,'#461f10')
      stroke(a,H*.58,b,H*.78,2,'#e69d57')
      for(let j=12;j>=0;j--){
        const depth=j-4*q+.35
        if(depth<.12)continue
        const scale=1.5/depth,x=vanish+side*(245+scale*267)
        if(x<-110||x>1110)continue
        const y=H*(.66+scale*.168)
        stroke(x,H*(.585+scale*.08),x,y,6+scale*6,'#371a0e')
        if(j%2===0){
          g.save();g.beginPath();g.rect(0,0,1000,y);g.clip()
          timber(x,min(58,10+scale*24))
          g.restore()
          lantern(x-side*(27+scale*51),H*(.36-.14*scale),10+scale*21,j+side)
        }
      }
    }
    for(let k=0;k<11;k++){
      const z=frac(rand(k)+.85*q+t*.033)
      const x=476+z*(rand(k+1)-.5)*1340+28*cos(t+k)-u*z*140
      const y=H*(.36+(rand(k+3)-.5)*z*.97+.048*sin(t+k))
      g.save();g.translate(x,y);g.rotate(sin(k+t*.75+q)*.55)
      g.scale(.18+z*z,.18+z*z);g.globalAlpha=.82
      const curl=10*sin(k+t)
      poly([[-42,-19],[2,-25+curl],[39,-19],[46,12],[0,9+curl],[-30,18]],'#ffe3aa')
      for(let j=0;j<6;j++)stroke(-27+10*j,-14+curl*.48,-22+10*j,6+curl*.44,1,'#9356276e')
      g.restore()
    }
    dust(66)
  }
  function passage(i,p){
    const reading=d=>{picture(22,1.05+.19*d,.53+.21*u+.3*d,.24+.22*v);dust(24)}
    if(i===0)corridor(p)
    if(i===1)pass(p,()=>corridor(1),reading,-1)
    if(i===2){
      const y=H*(1-p)
      g.save();g.beginPath();g.rect(0,0,W,y);g.clip();g.translate(0,y-H);reading(p*.58);g.restore()
      g.save();g.beginPath();g.rect(0,y,W,H-y);g.clip();g.translate(0,y);picture(23,1.08,.5,.44);g.restore()
      if(p>0&&p<1)stroke(0,y,1000,y,13,'#3b2117')
      autumnLeaves(p,5)
    }
    if(i===3)picture(23,1.08,.5+u*.26,.44+.22*v)
  }
  paint()
  raf=requestAnimationFrame(tick)
  return rig
}
