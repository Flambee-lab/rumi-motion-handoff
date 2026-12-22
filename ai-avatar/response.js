// The demo provides normalized envelopes. Local files use measured audio instead.
export function demo(t){
 const phase=t%6.8
 const phrase=phase<2.4||phase>2.85&&phase<5.65
 const syllable=.5+.5*Math.sin(22*t+1.8*Math.sin(5*t))
 return {
   mid:.5+.45*Math.sin(t*2.63+2),high:.42+.38*Math.sin(t*3.8+4),
   bass:Math.pow(.5+.5*Math.sin(1.76*t+.55*Math.sin(.93*t)),1.6),
   rms:phrase?(.12+.88*syllable)*(.72+.26*Math.sin(7*t)):0,
   pitch:.5+.32*Math.sin(4*t)+.15*Math.cos(9*t)
 }
}
export function audioReader(ctx,player,output=ctx.destination){
 const analyser=ctx.createAnalyser()
 analyser.fftSize=4096
 analyser.smoothingTimeConstant=.38
 player.connect(analyser).connect(output)
 const wave=new Float32Array(analyser.fftSize),bins=new Float32Array(analyser.frequencyBinCount)
 const hz=ctx.sampleRate/analyser.fftSize
 return ()=>{
   analyser.getFloatTimeDomainData(wave)
   analyser.getFloatFrequencyData(bins)
   let sum=0,bass=0,mid=0,high=0,peak=-Infinity,freq=0
   for(const sample of wave)sum+=sample*sample
   for(let i=Math.ceil(40/hz);i*hz<=6500;i++){
     if(i*hz<=220)bass+=10**(bins[i]/10)
     else if(i*hz<=1600)mid+=10**(bins[i]/10)
     else high+=10**(bins[i]/10)
     if(i*hz>=80&&bins[i]>peak){peak=bins[i];freq=i*hz}
   }
   return {mid:Math.min(1,13*Math.sqrt(mid)),high:Math.min(1,28*Math.sqrt(high)),bass:Math.min(1,10*Math.sqrt(bass)),rms:Math.min(1,5*Math.sqrt(sum/wave.length)),
     pitch:Math.min(1,Math.max(0,Math.log2(freq/85)/3))}
 }
}
