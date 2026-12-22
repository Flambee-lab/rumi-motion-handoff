import {idle,depth,infinity,radiusAt} from './paths.js'
import {voiceMotion} from './voice.js'
import {initOrb} from './renderer.js'
import {demo} from './response.js'
import {phrase} from './phrase.js'

const tau=Math.PI*2
const smooth=x=>x*x*(3-2*x)
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=(a,b,dt,t)=>a+(b-a)*(-Math.expm1(-dt/t))
const parallax={amount:.50,size:.82,returnTime:.66,width:.70,peak:.91}
function pose(){
 return {points:new Float32Array(432),style:[0,0,0,0],opacity:[1,1,1],ext:[0,0,0],angles:[0,0,0],
 light:[-.5,-.675,1.8,1],zoom:1,glow:0,radius:1,energy:0,depthFlower:0}
}
// Morph each color's center, depth, radius, history and material as one unit.
// A curved path separates colors when two positions exchange sides.
function morph(from,to,t){
 const k=smooth(t)
 const out=pose()
 for(const key of Object.keys(out)){
  if(key==='points')continue
  if(typeof out[key]==='number')out[key]=from[key]+(to[key]-from[key])*k
  else out[key]=to[key].map((v,i)=>from[key][i]+(v-from[key][i])*k)
 }
 for(let i=0;i<3;i++){
  // Capsules are symmetric, so rotate to the nearest equivalent axis.
  const start=i*144
  const end=to.angles[i]
  const begin=from.ext[i]?from.angles[i]:end
  const delta=end-begin
  out.angles[i]=to.ext[i]?begin+(delta-Math.PI*Math.round(delta/Math.PI))*k:begin
  const x=to.points[start]-from.points[start],y=to.points[start+1]-from.points[start+1]
  for(let j=0;j<36;j++){
   const a=start+j*4
   const w=smooth(clamp((t-.15*j/35)/(1-.15*j/35)))
   for(let n=a;n<a+4;n++)out.points[n]=from.points[n]+(to.points[n]-from.points[n])*w
   out.points[a]-=.75*w*(1-w)*y
   out.points[a+1]+=.75*w*(1-w)*x
  }
 }
 return out
}

export function animation(canvas){
 const render=initOrb(canvas)
 const voice={},bloom=voiceMotion(voice)
 let current='v2',shown,origin,transition=1,time,phase,listen,turn,depthTurn,energy,filtered,petals
 function reset(){
  time=phase=depthTurn=energy=0
  listen={speed:1,width:1,height:1,travel:1.2,attention:1.5,levels:[0,0,0],quiet:1}
  filtered=[0,0,0];petals=[0,0,0];turn=-Math.PI/2
  bloom.reset()
  transition=1;origin=null
 }
 reset()
 function select(id,reduced=false){
  if(id===current)return
  origin=shown
  current=id
  transition=reduced||!origin?1:0
  phase=0
 }
 function draw(dt,audio){
  time+=dt
  transition=Math.min(1,transition+dt/.86)
  const id=current
  const signal=audio||phrase(time)
  const ear=audio||(id==='04a'?demo(time):signal)
  const channels=[ear.bass,ear.mid,ear.high]
  const rms=clamp((signal.rms-.018)*1.3)
  energy=ease(energy,rms,dt,rms>energy?.085:.24)
  depthTurn+=dt*(.79+energy*.28)
  turn+=dt*(.045+energy*.19)
  bloom.draw(dt,signal,1,0,1,1,1)
  listen.frame=time
  listen.theta=time*tau/(id==='04a'?8.6:4.5)
  listen.power=ease(listen.power||0,ear.rms,dt,.28)
  if(ear.rms<.09)listen.quiet+=dt
  if(ear.rms>.16){
   if(listen.quiet>.32)listen.onset=time
   listen.quiet=0
  }
  const p=pose()
  const radial=id==='04j'||id==='04o'
  const flower=id==='03f',speaking=id==='03i'
  const fn={v2:idle,'04c':depth,'04a':infinity}[id]
  if(radial){
   phase=(phase+dt*(id==='04j'?1:.85)*(1+.65*listen.power)*smooth(transition)/6.9+1)%1
   p.style[id==='04j'?1:0]=1
   p.light[3]=0
  }else if(id==='03c'){
   p.depthFlower=1;p.energy=energy
  }else if(flower){
   p.style[2]=1;p.energy=energy
  }else if(speaking){
   p.style[3]=1;p.zoom=voice.scale;p.glow=voice.glow;p.radius=1.16
   p.light[0]+=voice.reflection[0]/.62;p.light[1]+=voice.reflection[1]/.707
  }else if(id!=='v2'){
   p.light=[-.5,-.51,1.8,.66]
   if(id!=='04c')p.zoom=1+.025*(Math.sin(time*1.6)+ear.bass)
  }
  for(let i=0;i<3;i++){
   listen.levels[i]=ease(listen.levels[i],channels[i],dt,.19)
   const level=[signal.bass,signal.mid,signal.high][i]
   const target=Math.min(1,.34*rms+.86*level*Math.min(1,rms*6))
   filtered[i]=ease(filtered[i],target,dt,(target>filtered[i]?.045:.13)+.018*i)
   petals[i]=ease(petals[i],filtered[i],dt,.048+.013*i)
   let fixed
   if(id==='03c'){
    const axis=i*tau/3,orbit=depthTurn+axis+tau/3
    const offset=.225*Math.sin(orbit)/.7
    p.angles[i]=axis
    p.ext[i]=.545+.31*Math.tanh(1.65*petals[i])
    fixed=[offset*Math.cos(axis),offset*Math.sin(axis),Math.cos(orbit),.51]
   }else if(flower){
    p.ext[i]=.345+.82*Math.tanh(1.65*petals[i])
    p.angles[i]=turn+i*Math.PI/3
    fixed=[0,0,0,.345]
   }else if(id==='04o'){
    const age=(phase+(.52+2-i)/3)%1
    const r=.49*age+.108*smooth(clamp(age/.19))
    const y=.078*Math.sin(tau*phase-.18)*.70*(.68-age)*smooth(clamp(age/.16))
    fixed=[0,-2.2*y,1-2*age,2.2*.7*r]
    p.opacity[i]=1-smooth(clamp((age-.69)/.31))
   }else if(id==='04j'){
    const u=(phase+.16+i/3)%1
    const travel=.215*parallax.size*parallax.amount*(u-.32)*smooth(clamp(Math.min(u,1-u)/.16))
    const x=travel*Math.cos(tau*phase+.38)
    const y=travel*.52*Math.sin(tau*phase-.18)
    const radius=radiusAt(u,parallax)
    // Fade the shrinking foreground core before it becomes a pinprick.
    if(u>2/3)p.opacity[i]=smooth(clamp((radius-.14)/.18))
    fixed=[2.2*x/.7,2.2*y/.7,2*u-1,2.2*.55*parallax.size*radius]
   }
   for(let j=0;j<36;j++){
    const pt=fixed||(speaking?bloom.point(i,j):fn(i,(id==='v2'?.96:1)*time-j*(['04a','04c'].includes(id)?.047:.098),listen))
    p.points.set(pt,i*144+j*4)
   }
  }
  shown=transition<1?morph(origin,p,transition):p
  render(shown)
  return signal.rms
 }
 return {draw,select,reset}
}
