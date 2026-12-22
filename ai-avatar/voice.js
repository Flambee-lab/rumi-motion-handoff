// Use the same spherical emitters and trail shader as Idle.
// Store audio-driven positions in time, so trail length is frame-rate independent.
export function voiceMotion(view){
 const ease=(a,b,dt,tau)=>a+(b-a)*(-Math.expm1(-dt/tau))
 let phase,turn,energy,envelopes,levels,history,clock,trail,peaks
 const track=Array.from({length:36},()=>({a:null,b:null,f:0}))
 function reset(){
  view.arc=0;view.reflection=[0,0]
  phase=0;turn=.16;energy=clock=0;history=[]
  levels=[0,0,0];envelopes=[0,0,0];peaks=[.45,.45,.45]
 }
 reset()
 function draw(dt,s,amount,contrast,orbit,wake,reflection){
  const rms=Math.min(1,Math.max(0,(s.rms-.018)*1.3))
  energy=ease(energy,rms,dt,rms>energy?.045:.145)
  const drive=Math.min(1.25,energy*amount)
  turn+=dt*orbit*(.055+.29*drive)
  phase+=dt*orbit*(.34+1.75*drive)
  clock+=dt
  const points=[s.bass,s.mid,s.high].map((band,i)=>{
   peaks[i]=Math.max(.34,band,peaks[i]*Math.exp(-dt/2.2))
   const target=.45*rms+.68*(band/peaks[i])*Math.min(1,rms*5)
   envelopes[i]=ease(envelopes[i],target,dt,(target>envelopes[i]?.026:.095)+.009*i)
   levels[i]=ease(levels[i],envelopes[i],dt,.031+.009*i)
   const pulse=Math.tanh(1.48*levels[i]*amount)
   const a=i*2*Math.PI/3
   const depth=Math.cos(phase+a+2*Math.PI/3)
   const angle=turn+a+.08*Math.sin(phase+a)
   const radius=(.47+.065*Math.sin(phase+a)+.67*pulse)*(1+.12*contrast)
   return [radius*Math.cos(angle),radius*Math.sin(angle),depth,.493+.033*Math.sin(phase+a)+.046*pulse]
  })
  // Follow the overall phrase on one upper-left arc, independent of band positions.
  const target=Math.tanh(1.9*drive)
  view.arc=ease(view.arc,target,dt,target>view.arc?.19:.36)
  const angle=Math.atan2(-.31,.477225)+.255*reflection*view.arc
  const radius=Math.hypot(.31,.477225)
  view.reflection=[radius*Math.sin(angle)+.31,-radius*Math.cos(angle)+.477225]
  view.scale=1+.095*drive
  view.glow=.17*drive
  trail=wake
  if(dt||!history.length)history.unshift({t:clock,points})
  else history[0]={t:clock,points}
  while(history.length>2&&history.at(-2).t<clock-1.1)history.pop()
  let k=0
  track.forEach((slot,j)=>{
   const t=clock-j*.020*trail
   while(k+1<history.length&&history[k+1].t>t)k++
   const a=history[k],b=history[k+1]||a
   slot.a=a.points;slot.b=b.points
   slot.f=Math.min(1,Math.max(0,(a.t-t)/Math.max(.00001,a.t-b.t)))
  })
 }
 function point(i,j){
  const {a,b,f}=track[j]
  return a[i].map((v,n)=>v+(b[i][n]-v)*f)
 }
 return {reset,draw,point}
}
