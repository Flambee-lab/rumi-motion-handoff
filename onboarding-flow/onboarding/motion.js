// Figma Screen Background: base, then x/y/width/height/opacity/RGB/blur.
const backgrounds={"Ambient":[[246,246,242],[[230,-170,320,300,0.65,[168,232,213],120],[300,40,200,180,0.35,[255,233,166],110],[-160,700,340,260,0.35,[246,207,200],130]]],
"Parent":[[246,246,242],[[230,-170,320,300,0.65,[168,232,213],120],[300,40,200,180,0.35,[255,233,166],110],[-160,700,340,260,0.35,[246,207,200],130]]],
"Child":[[246,246,242],[[230,-170,320,300,0.4,[168,232,213],120],[300,40,200,180,0.2,[255,233,166],110],[-160,700,340,260,0.2,[246,207,200],130]]],
"Chat":[[248,246,242],[[-120,-140,420,360,0.45,[248,217,210],130],[-120,650,380,300,0.85,[143,227,203],100],[120,690,300,260,0.75,[255,227,138],100],[220,610,300,280,0.7,[246,195,186],110],[40,760,220,160,0.5,[76,200,171],80],[-60,560,520,180,0.55,[255,255,255],70]]],
"Expressive":[[247,246,241],[[150,-120,380,420,0.85,[143,227,203],110],[250,-40,180,200,0.45,[76,200,171],90],[-170,150,360,380,0.8,[246,195,186],120],[190,260,300,280,0.65,[255,227,138],120],[-80,560,360,300,0.45,[191,239,221],130],[-40,-160,320,300,0.7,[255,255,255],100]]]}
const $=s=>document.querySelector(s)
const main=$('main'), light=$('#light'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
const noise=$('#grain').getContext('2d'), grain=noise.createImageData(402,874)
for(let i=0;i<grain.data.length;i+=4){
  grain.data.fill(Math.random()*255,i,i+3)
  grain.data[i+3]=255
}
noise.putImageData(grain,0,0)
let draw, voiceTransition
try{draw=initOrb($('#orb canvas'))}catch{$('#orb').classList.add('fallback')}
let layers=[], phase=0, age=0, last=0, quiet=0, still=false, raf=0
const speedControl=$('#backgroundSpeed'), backgroundHost=$('#backgroundHost')
const collection=window.RumiBackgrounds?.['5.1']
let backgroundTime=0, backgroundVariant, gradientSpeed=1
if(speedControl)speedControl.onchange=e=>{gradientSpeed=Number(e.target.value)}
const releaseBackground=backgroundHost && collection?.mount(backgroundHost,'Ambient')
if(releaseBackground){
  backgroundHost.hidden=false
  light.hidden=$('#grain').hidden=true
  addEventListener('pagehide',event=>{
    if(!event.persisted)releaseBackground.destroy()
  })
}
function setBackground(variant='Ambient'){
  if(variant===backgroundVariant)return
  backgroundVariant=variant
  if(releaseBackground){
    releaseBackground.set(variant,still||main.classList.contains('boot')?0:1.35)
    return
  }
  const [base,glows]=backgrounds[variant]
  light.style.backgroundColor='rgb('+base+')'
  light.replaceChildren()
  layers=glows.map(([x,y,w,h,a,color,blur],i)=>{
    const el=document.createElement('i')
    el.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:rgb(${color});filter:blur(${blur/2}px)`
    light.append(el)
    return {el,a,peak:[6,4,8,5,7,6][i],gain:[.2,.24,.22][i%3]}
  })
  render()
}
function setLineMasks(p){
  const height=parseFloat(getComputedStyle(p).lineHeight)
  const lines=Math.max(1,Math.round(p.offsetHeight/height))
  // Overlap the rows within the same one-second envelope, even for long replies.
  const spread=Math.min(.34,(lines-1)*.14)
  const masks=[], offsets=[]
  if(CSS.supports('height','1lh') && 'registerProperty' in CSS){
    for(let i=0;i<lines;i++){
      const start=spread*i/Math.max(1,lines-1)
      const scale=1.85/(1-spread)
      const edge='(var(--ink-progress) - '+start*100+'%) * '+scale
      masks.push('linear-gradient(to right,#000 calc('+edge+' - 85%),transparent calc('+edge+'))')
      offsets.push('0 '+i*height+'px')
    }
    p.style.setProperty('--line-masks',masks.join(','))
    p.style.setProperty('--line-offsets',offsets.join(','))
  }
}
// The type and the orbit share a clock, including on slower displays.
const welcomeView=$('#welcome'), beginButton=$('#begin')
const liftStart=1.23, liftDuration=1.08, liftDistance=24
const buttonStart=liftStart+liftDuration, buttonDuration=.69
function smoothProgress(time,start,duration){
  const u=Math.min(1,Math.max(0,(time-start)/duration))
  return u*u*(3-2*u)
}
function welcomeOffset(time){
  // Use a gentler first beat, cubic-bezier(.33,.40,.33,1),
  // for both elements and the orb's trailing samples.
  const x=(time-liftStart)/liftDuration
  if(x<=0)return liftDistance
  if(x>=1)return 0
  let lo=0,hi=1
  for(let i=0;i<16;i++){
    const t=(lo+hi)/2
    if(.99*t*(1-t)+t*t*t<x)lo=t
    else hi=t
  }
  const t=(lo+hi)/2
  return liftDistance*(1-t)*(1-t)*(1+.8*t)
}
function welcomeEntry(){
  const time=still?buttonStart+buttonDuration+1:age
  const offset=welcomeOffset(time)
  welcomeView.style.setProperty('--lift',offset+'px')
  welcomeView.style.setProperty('--intro-progress',1-offset/liftDistance)
  const button=smoothProgress(time,buttonStart,buttonDuration)
  welcomeView.style.setProperty('--button',button)
  beginButton.inert=button<.08
  if(button===1)main.classList.remove('enter')
  return time
}
function render(delta=0){
  releaseBackground?.render(backgroundTime,still?0:delta,still)
  const t=still?0:phase%12
  const intensity=main.querySelector('#home:not([inert])')?1:1-.38*quiet
  layers.forEach(({el,a,peak,gain},i)=>{
    const p=t<peak?t/peak:(12-t)/(12-peak)
    const wave=(1-Math.cos(Math.PI*p))/2
    const increase=layers.length===3?(i===0?.30:.25):.12
    el.style.opacity=Math.min(1,a+wave*increase*a/(layers.length===3?(i===0?.65:.35):1))*intensity
    el.style.transform='scale('+(1+gain*wave)+')'
  })
  if(voiceTransition){
    voiceTransition(delta)
    return
  }
  const entry=main.classList.contains('enter')?welcomeEntry():null
  state=still?1:Math.min(age/1.72,1)
  if(draw && (!$('#welcome').inert||quiet<.6)) draw(still?0:Math.max(0,age-.45)*.96,false,entry)
}
function tick(now){
  const delta=last?Math.min(.08,(now-last)/1000):0
  last=now
  quiet+=(Number($('#welcome').inert)-quiet)*(1-Math.exp(-delta*4))
  // Scale only the accumulated gradient time. Crossfades use real seconds.
  const backgroundDelta=delta*gradientSpeed
  phase+=backgroundDelta*(1-.55*quiet)
  backgroundTime+=backgroundDelta
  age+=delta
  render(delta)
  raf=requestAnimationFrame(tick)
}
function setMotion(value){
  still=value
  if(speedControl)speedControl.disabled=still||reduce.matches
  document.body.classList.toggle('still',still)
  $('#motion').setAttribute('aria-pressed',still)
  $('#motion').textContent=still?'▷':'Ⅱ'
  cancelAnimationFrame(raf)
  last=0
  if(still){age=Math.max(2,age);quiet=Number($('#welcome').inert);render()}
  else raf=requestAnimationFrame(tick)
}
$('#motion').onclick=()=>setMotion(!still)
reduce.onchange=()=>setMotion(reduce.matches)
setBackground()
setMotion(reduce.matches)
