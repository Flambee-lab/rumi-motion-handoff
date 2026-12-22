// Group syllables into phrases. The quiet gaps let the petals settle.
const accents=[
 [.32,.24,.61,0],[.65,.21,.87,1],[.94,.18,.46,2],[1.29,.32,.96,0],
 [1.67,.23,.56,1],[2.02,.33,.77,2],[2.78,.28,.5,1],[3.12,.26,.92,0],
 [3.42,.22,.63,2],[3.83,.38,.85,1],[4.22,.22,.41,0],[4.51,.26,.72,2],
 [5.18,.32,.89,1],[5.53,.22,.48,2],[5.9,.4,.73,0]]
export function phrase(t){
 const bands=[0,0,0]
 let rms=0
 for(const [at,width,level,lead] of accents){
  const x=(t%6.8-at)/width
  if(Math.abs(x)>1)continue
  const a=level*(1+Math.cos(Math.PI*x))*.5
  rms+=a
  for(let i=0;i<3;i++)bands[i]+=a*[1,.43,.16][(i+3-lead)%3]
 }
 return {rms,bass:bands[0],mid:bands[1],high:bands[2]}
}
