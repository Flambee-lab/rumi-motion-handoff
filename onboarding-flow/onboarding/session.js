// Keep prototype progress in this tab only, including when opened via file://.
const progressKey='rumi:onboarding:v1:'+location.pathname
function saveProgress(){
  const step=welcome.inert?stage:'welcome'
  const snapshot={
    step,speed:gradientSpeed,still,
    phone:field.value,city:city.value,typing:!keyboard.inert,mode:keyboard.dataset.mode,
    alternate:demoCode==='715206'
  }
  if(stage==='code'){
    snapshot.manual=manual
    snapshot.digits=code.value
    snapshot.waiting=suggestion.disabled
  }
  if(stage==='home'){
    snapshot.voice=main.classList.contains('speaking')
    snapshot.muted=$('#mute').getAttribute('aria-pressed')
    snapshot.draft=message.value
    snapshot.scroll=chat.scrollTop
    snapshot.history=Array.from(chat.children,node=>node.parts?
      {parts:node.parts,rating:node.dataset.rating,greeting:node.classList.contains('greeting')}:
      {text:node.textContent})
  }
  try{sessionStorage.setItem(progressKey,JSON.stringify(snapshot))}catch{}
}
function forgetProgress(){
  try{sessionStorage.removeItem(progressKey)}catch{}
}
function restoreProgress(){
  let saved
  try{saved=JSON.parse(sessionStorage.getItem(progressKey))}catch{saved=null}
  if(!saved)return reset()
  const selected=Array.from(speedControl.elements).find(input=>input.value===String(saved.speed))
  if(selected){
    selected.checked=true
    gradientSpeed=Number(selected.value)
  }
  setMotion(saved.still)
  if(saved.step==='welcome')return reset()
  field.value=saved.phone
  city.value=saved.city
  demoCode=saved.alternate?'715206':'483921'
  quiet=1
  if(saved.step==='home'){
    enterHome(saved.history,!saved.voice)
    message.value=saved.draft
    updateComposer()
    if(saved.voice){
      useScreenBackground('voice')
      setVoice(true,true)
      setMuted(saved.muted==='true')
    }else if(saved.typing)message.focus({preventScroll:true})
    chat.scrollTop=saved.scroll
  }else{
    details.inert=false
    changeStep(saved.step,true)
    details.classList.remove('changing')
    if(saved.step==='code'){
      if(saved.waiting)prepareCode()
      manual=saved.manual
      code.value=manual||saved.waiting?saved.digits:demoCode
      updateCode()
    }
    if(!saved.typing)keypad(false)
  }
  if(saved.mode!==keyboard.dataset.mode)buildKeys(saved.mode)
  render()
}
window.addEventListener('pagehide',saveProgress)
$('#replay').addEventListener('click',forgetProgress)
buildKeys('123')
restoreProgress()
// Commit the restored layout before enabling transitions between screens.
void main.offsetWidth
main.classList.remove('boot')
