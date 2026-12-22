import {animation} from './motion.js?v=04j-4'
import {audioReader} from './response.js'
const $=s=>document.querySelector(s)
const groups=[
 ['Idle',['v2','Original orbit']],
 ['Listening',['04o','Listening dots'],['04j','Parallax'],['04c','Alternating depth'],['04a','Infinity loop']],
 ['Speaking',['03i','Outer reflection'],['03c','Flower in depth']]
]
const shapes={
 v2:[[10,12,14],[20,11,14],[15,20,15]],
 '04o':[[15,15,25],[15,15,17],[15,15,9]],
 '04j':[[19,13,9],[14,16,25],[16,15,17]],
 '04c':[[8,15,13],[15,15,14],[22,15,13]],
 '04a':[[8,12,13,10,30],[15,15,10],[22,18,13,10,30]],
 '03i':[[21,16,15,10,10],[10,20,15,10,-40],[14,9,15,10,70]],
 '03c':[[13,15,24,10,0],[14,17,23,10,120],[17,13,23,10,60]]
}
function icon(id){
 const items=shapes[id].map(([x,y,w,h=w,a=0],i)=>({x,y,w,h,a,color:['#f4a8a0','#ffda64','#42c6ac'][i]}))
 return '<span class="icon" aria-hidden="true">'+items.sort((a,b)=>b.w-a.w).map(({x,y,w,h,a,color})=>
  '<b style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;--a:'+a+'deg;background:'+color+'"></b>').join('')+'</span>'
}
const media=matchMedia('(prefers-reduced-motion: reduce)')
const animate=animation($('canvas'))
let active=0,playing=!media.matches,last,raf,ctx,read,url
const defaultVoice='./jessica.mp3'
const recording=fetch(defaultVoice).then(r=>r.arrayBuffer()).catch(()=>null)
const audio=new Audio()
audio.onended=()=>{
 if(url&&audio.ended&&active!==0)select(0)
}
let output,input,muted=false,clip,source,started,offset=0
function stopClip(reset){
 if(source){
  offset=Math.min(ctx.currentTime-started,source.buffer.duration)
  source.onended=null
  source.stop()
  source.disconnect()
  source=null
 }
 if(reset)offset=0
}
// Join the quiet gaps after "today" and before "If you're not sure".
function editGreeting(buffer){
 const rate=buffer.sampleRate
 const cut=Math.round(3.72*rate), resume=Math.round(6.12*rate)
 const fade=Math.round(.025*rate)
 const length=cut+buffer.length-resume-fade
 const result=ctx.createBuffer(buffer.numberOfChannels,length,rate)
 for(let i=0;i<buffer.numberOfChannels;i++){
  const src=buffer.getChannelData(i),dest=result.getChannelData(i)
  dest.set(src.subarray(0,cut))
  for(let j=0;j<fade;j++){
   const k=cut-fade+j
   dest[k]+=(src[resume+j]-dest[k])*j/fade
  }
  dest.set(src.subarray(resume+fade),cut)
 }
 return result
}
function startClip(buffer){
 if(source||url||active!==2||!playing||document.hidden)return
 source=ctx.createBufferSource()
 source.buffer=buffer
 source.onended=event=>{
  if(event.target!==source)return
  source.disconnect()
  source=null
  offset=0
  if(!url&&active===2)select(0)
 }
 source.connect(input)
 started=ctx.currentTime-offset
 source.start(0,offset)
}
function updateVoice(){
 const run=playing&&!document.hidden
 if(url||active!==2||!run)stopClip(url||active!==2)
 if(!run||(!url&&active!==2)){audio.pause();return}
 try{
  if(!read){
   ctx=new AudioContext()
   output=ctx.createGain()
   output.gain.value=muted?0:1
   output.connect(ctx.destination)
   input=ctx.createGain()
   ctx.createMediaElementSource(audio).connect(input)
   read=audioReader(ctx,input,output)
  }
  const ready=ctx.resume()
  if(!url){
   clip??=recording.then(bytes=>ctx.decodeAudioData(bytes)).then(editGreeting)
   Promise.all([ready,clip]).then(([,buffer])=>startClip(buffer)).catch(()=>{
    $('#notice').textContent='Voice unavailable. Please reload.'
   })
  }else if(audio.paused&&!(active===0&&audio.ended)){
   Promise.all([ready,audio.play()]).catch(e=>{
    if(e.name!=='AbortError')restoreVoice('Unable to play this file. Try another audio track.')
   })
  }
 }catch{$('#notice').textContent='Audio unavailable in this browser.'}
}
function inputSignal(){
 return url||active===2?read?.():undefined
}
const chosen=groups.map(g=>g[1][0])
groups.forEach(([name,...options],index)=>{
 const section=document.createElement('section')
 section.className='group'
 section.innerHTML='<h2><button class="heading" role="switch" aria-checked="false">'+name+'<span class="toggle"></span></button></h2>'
 section.querySelector('button').onclick=()=>select(index)
 for(const [id,title] of options){
  const btn=document.createElement('button')
  btn.className='option'
  btn.dataset.id=id
  btn.innerHTML=icon(id)+title+'<svg viewBox="0 0 18 18"><path d="M3 9l4 4 8-9"/></svg>'
  btn.onclick=()=>select(index,id)
  section.append(btn)
 }
 $('#groups').append(section)
})
function select(index,id=chosen[index]){
 active=index;chosen[index]=id
 updateVoice()
 document.querySelectorAll('.group').forEach((g,i)=>{
  g.querySelector('.heading').setAttribute('aria-checked',i===active)
  g.querySelectorAll('.option').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))
 })
 animate.select(id,!playing||media.matches)
 $('canvas').setAttribute('aria-label',groups[index][0]+' · '+$('.option[aria-pressed=true]').textContent)
 if(!playing)animate.draw(0,inputSignal())
}
const bars=document.querySelectorAll('#wave i')
function tick(now){
 const dt=last==null?0:Math.min(.08,(now-last)/1000)
 last=now
 const level=animate.draw(dt,inputSignal())
 bars.forEach((b,i)=>b.style.transform='scaleY('+(.22+level*(.66+.3*Math.sin(now*.014+i*2)))+')')
 if(playing&&!document.hidden)raf=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(raf);last=null
 const run=playing&&!document.hidden
 document.body.classList.toggle('paused',!run)
 const btn=$('#play')
 btn.title=playing?'Pause':'Play'
 btn.setAttribute('aria-label',btn.title)
 btn.innerHTML='<svg viewBox="0 0 24 24">'+(playing?'<path d="M9 6v12M15 6v12" stroke-width="3"/>':'<path d="M7 5l11 7-11 7z" fill="currentColor"/>')+'</svg>'
 updateVoice()
 if(!document.hidden)raf=requestAnimationFrame(tick)
}
$('#play').onclick=()=>{playing=!playing;sync()}
$('#restart').onclick=()=>{$('#notice').textContent='';animate.reset();stopClip(true);if(url)audio.currentTime=0;playing=true;sync()}
$('#phone-mic').onclick=()=>{
 muted=!muted
 if(output)output.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.01)
 $('#phone-mic').setAttribute('aria-pressed',muted)
 $('#phone-mic').title=muted?'Unmute preview audio':'Mute preview audio'
 $('#phone-mic').setAttribute('aria-label',$('#phone-mic').title)
}
$('#phone-end').onclick=()=>select(0)
function restoreVoice(message=''){
 audio.pause()
 if(url)URL.revokeObjectURL(url)
 url=null
 audio.removeAttribute("src")
 $('#source').textContent='Rumi voice'
 $('#notice').textContent=message
 $('#remove').hidden=true;$('#load').hidden=false
 sync()
}
$('#remove').onclick=()=>restoreVoice()
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  audio.pause()
  if(url)URL.revokeObjectURL(url)
  audio.src=url=URL.createObjectURL(file)
  $('#source').textContent=file.name
  $('#remove').hidden=false;$('#load').hidden=true;$('#notice').textContent=''
  playing=true;sync()
 }catch{restoreVoice('Audio unavailable. Using Rumi voice.')}
}
function fit(){
 const small=innerWidth<=640
 const h=small?Math.min(500,innerHeight*.42):Math.max(548,innerHeight-64)
 document.body.style.setProperty('--phone-scale',Math.min(1,h/874,(small?innerWidth-32:innerWidth*.43)/402))
}
window.addEventListener('resize',fit)
document.addEventListener('visibilitychange',sync)
media.onchange=()=>{playing=!media.matches;sync()}
fit();select(0);sync()
