const {sin,cos,PI}=Math
export function idle(i,t){
 const ph=i*2*PI/3
 const a=ph-2.72+t*.625+.39*sin(1.24*t)+.16*sin(.91*t+ph)+.08*sin(1.66*t+2*ph)
 const radius=.497+.044*sin(.94*t+ph)+.021*cos(1.72*t-ph)
 // Project a gently tilting orbit. The near sphere hides the far one.
 const tilt=.75+.47*sin(.67*t-.7)+.095*cos(.89*t+ph)
 const axis=.48*sin(.54*t)+.25
 const x=radius*cos(a-axis),y=radius*sin(a-axis)*cos(tilt)
 const z=sin(a-axis)*sin(tilt)+.09*cos(1.26*t+ph)
 const perspective=1/(1-.075*z)
 return [(x*cos(axis)-y*sin(axis))*perspective,(x*sin(axis)+y*cos(axis))*perspective,z,.54+.018*sin(1.33*t+ph)]
}
export function infinity(i,t,motion){
 const {levels}=motion,side=i-1,ph=i*2*PI/3,distance=1

   const pulse=levels[i]
   if(i===1)return [0,0,0,.516+.068*pulse]
   // Mirrored lemniscates, with a slight timing offset near the crossing.
   const phase=motion.theta+(t-motion.frame)*motion.speed*2*PI/8.6
   const theta=phase+side*.14*sin(phase)**2
   const x=side*.695*distance*motion.width*cos(theta)
   const y=side*.165*motion.height*sin(2*theta)
   const z=-side*(.82*sin(theta)+.24*cos(theta))
   return [x,y,z,.501+.043*pulse]
}
export function depth(i,t,motion){
 const {levels}=motion,side=i-1,ph=i*2*PI/3,distance=1

   const pulse=levels[i]
   if(i===1){
    const age=t-(motion.onset??-10)
    const nod=age>0&&age<.86?sin(PI*age/.86)**2:0
    return [0,(-.025*sin(t*1.65)-.115*nod-.033*pulse)*motion.attention,0,.516+.048*pulse]
   }
   // Each head stays on its own side. The slight delay changes sides over time.
   const phase=motion.theta+(t-motion.frame)*motion.speed*2*PI/4.5
   const wave=phase+.16*sin(phase*.73)+side*.16*cos(phase*.53)
   const outward=(.5-.5*cos(wave))**1.45
   const x=side*distance*(.595+motion.travel*(.335*outward+.065*pulse))
   // Depth takes two excursions to repeat and crosses zero at maximum separation.
   const z=-side*.42*cos(wave*.5)
   return [x,0,z,.501+.025*pulse]
}
// One continuous radius per pigment. Only change layer order at zero size.
export function radiusAt(u,opts){
 const r=baseRadius(u,opts)
 // Preserve the core, then ease into a smaller maximum on both legs.
 const x=Math.max(0,(r-.45)/.55)
 return r-(1-opts.peak)*x*x*(1.5-.5*x)
}
function baseRadius(u,opts){
 const peak=.27*opts.returnTime
 if(u<peak){
  const x=u/peak
  return x*x*(3-2*x)
 }
 // Ease out of the turn, then keep sinking at a steady pace.
 const x=(u-peak)/(1-peak)
 const ease=.065
 const remaining=1-(x<ease?x*x/(2*ease):x-ease/2)/(1-ease/2)
 // Slow the contraction of the small core. A square root gives equal
 // projected areas for equal phase steps. Soften the slope near zero.
 const k=.014
 return ((remaining+k)**opts.width-k**opts.width)/((1+k)**opts.width-k**opts.width)
}

