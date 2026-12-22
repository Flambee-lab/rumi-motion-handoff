const field=$('#number'), next=$('#next'), keyboard=$('#keyboard'), details=$('#details'), welcome=$('#welcome')
const fit=()=>main.style.setProperty('--fit',Math.min(1.15,innerWidth/402,(innerHeight-(innerWidth<=1240?104:48))/874))
fit()
addEventListener('resize',fit)
function keypad(open){
  keyboard.parentElement.classList.toggle('typing',open)
  keyboard.inert=!open
  if(!open)activeInput().blur()
}
const screenBackgrounds={
  welcome:'Ambient', phone:'Parent', code:'Parent',
  city:'Child', home:'Chat', voice:'Ambient'
}
function useScreenBackground(screen){
  setBackground(screenBackgrounds[screen])
}
function screen(second){
  main.classList.remove('enter')
  welcome.inert=second
  details.inert=!second
  useScreenBackground(second?stage:'welcome')
  keypad(second)
  if(second)field.focus({preventScroll:true})
  else $('#begin').focus({preventScroll:true})
  if(still){quiet=Number(second);render()}
}
// Keep the inactive action focusable so it can explain what is missing.
function setReady(ready){
  next.setAttribute('aria-disabled',String(!ready))
}
function usPhone(value){
  const raw=value.trim()
  if(!raw)return {message:'Enter your U.S. mobile number.'}
  const invalid={message:'Enter a valid U.S. mobile number.',complete:true}
  const digits=raw.replace(/\D/g,'')
  const prefix=digits.startsWith('1')
  const national=prefix?digits.slice(1):digits
  if(!/^\+?[\d ().-]+$/.test(raw)||(raw.startsWith('+')&&!prefix))return invalid
  if(national.length<10)return {message:'Enter all 10 digits, including the area code.'}
  if(!/^(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}$/.test(raw))return invalid
  const phone=libphonenumber.parsePhoneNumberFromString('+1'+national)
  // US mobile and geographic lines often share the same numbering ranges.
  if(phone?.country!=='US'||!['MOBILE','FIXED_LINE_OR_MOBILE'].includes(phone.getType()))return invalid
  return {formatted:'+1 '+phone.formatNational()}
}
// Keep the outgoing text in place only for the duration of its fade.
function showError(input,output,message=''){
  input.setAttribute('aria-invalid',String(!!message))
  if(message){
    if(output.textContent!==message)output.textContent=message
    output.classList.add('error')
    output.classList.remove('clearing')
  }else if(output.classList.contains('error')&&!still){
    if(output.classList.contains('clearing'))return
    output.classList.add('clearing')
    const clear=()=>{
      if(!output.classList.contains('clearing'))return
      output.classList.remove('error','clearing')
      output.textContent=''
    }
    const fade=output.getAnimations().find(a=>a.transitionProperty==='opacity')
    if(fade)fade.finished.then(clear,clear)
    else clear()
  }else{
    output.classList.remove('error','clearing')
    output.textContent=''
  }
}
function update(check=false){
  const {message,formatted,complete}=usPhone(field.value)
  const error=message&&(check||complete)
  showError(field,$('#error'),error?message:'')
  setReady(!!formatted)
  next.textContent='Continue'
  return formatted
}
function reset(){
  if(stage==='home')leaveHome()
  if(stage!=='phone')changeStep('phone',false,true)
  city.value=''
  field.value=''
  update()
  screen(false)
  $('#begin').blur()
  backgroundTime=phase=age=quiet=0
  main.classList.add('enter')
  render()
}
$('#replay').onclick=reset
$('#begin').onclick=()=>screen(true)
$('#back').onclick=()=>{
  if(stage==='phone')screen(false)
  else changeStep(stage==='city'?'code':'phone',true)
}
field.onfocus=()=>keypad(true)
field.oninput=()=>update()
field.onblur=()=>update(!!field.value.trim())
details.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#keyboard,input,label,button'))keypad(false)
})
keyboard.onpointerdown=e=>e.preventDefault()
$('#suggest').onclick=e=>{
  if(stage==='code'){
    manual=true
    code.value=demoCode
    code.focus()
    updateCode()
    return
  }
  field.value=e.currentTarget.textContent
  field.focus({preventScroll:true})
  update()
}
function keypress(key){
  const field=activeInput()
  if(key==='↩'){
    if(stage==='home'&&field.value.trim())sendMessage()
    else if(stage==='phone'&&!update(true))field.focus()
    else keypad(false)
    return
  }
  if(stage==='code')manual=true
  if(key==='ABC'||key==='123'||key==='#+='||key==='⇧'){buildKeys(key);return}
  field.focus({preventScroll:true})
  const end=field.selectionEnd,start=field.selectionStart
  if(key==='⌫')field.setRangeText('',Math.max(0,start-Number(start===end)),end,'end')
  else if(field.value.length-(end-start)<(stage==='code'?6:field.maxLength))field.setRangeText(key,start,end,'end')
  if(stage==='city'||stage==='home'){
    if(stage==='home')updateComposer()
    else updateCity()
    if(keyboard.dataset.mode==='⇧'&&key!=='⌫')buildKeys('ABC')
  }else if(stage==='code')updateCode()
  else update()
}
function buildKeys(mode){
  keyboard.dataset.mode=mode
  const abc=mode==='ABC'||mode==='⇧',more=mode==='#+='
  const layout=abc?['qwertyuiop','asdfghjkl','⇧zxcvbnm⌫']:more?['[]{}#%^*+=','_\\|~<>€£¥•',['123','.',',','?','!',"'",'⌫']]:['1234567890','-/:;()$&@”',['#+=','.',',','?','!',"'",'⌫']]
  if(abc){
    layout[2]=[mode==='⇧'?'ABC':'⇧',...'zxcvbnm','⌫']
  }
  layout.push(abc?['123',',',' ','↩']:['ABC',' ','↩'])
  if(mode==='code')layout.splice(0,layout.length,'123','456','789',['','0','⌫'])
  $('#rows').replaceChildren()
  for(const keys of layout){
    const row=document.createElement('div')
    for(let key of keys){
      if(mode==='⇧')key=key.toUpperCase()
      const b=document.createElement('button')
      b.tabIndex=-1
      b.textContent=abc&&key==='ABC'?'⇧':key
      if(!key)b.disabled=true
      if(key==='⌫')b.setAttribute('aria-label','Delete')
      if(key===' ')b.className='space'
      else if(key.length>1||key==='⌫'||key==='↩')b.className='wide'
      b.onclick=()=>keypress(key)
      row.append(b)
    }
    $('#rows').append(row)
  }
}
document.addEventListener('keydown',e=>{
  if(details.inert||e.key!=='Escape')return
  if(details.classList.contains('typing'))keypad(false)
  else $('#back').click()
})

const code=$('#code'), feedback=$('#feedback'), resend=$('#resend')
const originalNumber=$('#suggest').textContent
const phoneTitle=$('#prompt h1').textContent, phoneCopy=$('#prompt p').textContent
const city=$('#city'), skip=$('#skip'), result=$('#result'), sms=$('#sms'), suggestion=$('#suggest')
let stage='phone', demoCode='483921', manual=false
const activeInput=()=>({phone:field,code,city,home:$('#message')})[stage]
const timers=new Set()
function later(delay,fn){
  const id=setTimeout(()=>{timers.delete(id);fn()},delay)
  timers.add(id)
}
let verificationTimer
function stopVerification(){
  clearTimeout(verificationTimer)
  verificationTimer=null
  next.disabled=false
  next.removeAttribute('aria-busy')
  next.removeAttribute('aria-label')
}
function verifyCode(){
  if(verificationTimer||stage!=='code')return
  next.disabled=true
  next.setAttribute('aria-busy','true')
  next.setAttribute('aria-label','Verifying code')
  verificationTimer=setTimeout(()=>{
    stopVerification()
    if(code.value===demoCode){
      changeStep('city')
      return
    }
    showError(code,feedback,'That code didn’t match. Try again.')
    code.focus()
    code.select()
  },900)
}
function cancelMessage(){
  stopVerification()
  timers.forEach(id=>clearTimeout(id))
  timers.clear()
  sms.classList.remove('visible')
  sms.setAttribute('aria-hidden','true')
  suggestion.disabled=false
}
function changeStep(target,back=false,resetting=false){
  cancelMessage()
  activeInput().blur()
  stage=target
  if(!resetting)useScreenBackground(target)
  const verify=stage==='code', locate=stage==='city'
  details.classList.toggle('verify',verify)
  details.classList.toggle('locate',locate)
  $('#phoneFields').hidden=stage!=='phone'
  $('#codeFields').hidden=!verify
  $('#cityFields').hidden=skip.hidden=$('#step').hidden=!locate
  suggestion.hidden=locate
  $('#prompt h1').textContent=locate?'Where are you located?':verify?'Enter your code':phoneTitle
  $('#prompt p').textContent=locate?'This helps me find a nearby pharmacy or in-network doctor when you need one.':verify?'We sent a 6-digit code to '+field.value.trim()+'.':phoneCopy
  keyboard.setAttribute('aria-label',locate?'City keyboard':verify?'Verification keypad':'Phone keypad')
  buildKeys(locate?'⇧':verify?'code':'123')
  next.textContent=verify?'Verify':'Continue'
  if(locate)updateCity()
  else if(verify){
    if(!back){
      demoCode='483921'
      prepareCode()
    }else{
      // Returning from location must not immediately advance again.
      code.value=''
      manual=true
      suggestion.textContent='From Messages · '+demoCode
      updateCode()
    }
  }else{
    suggestion.textContent=originalNumber
    update()
  }
  activeInput().focus({preventScroll:true})
  details.style.setProperty('--offset',back?'-18px':'18px')
  details.classList.remove('changing')
  void details.offsetWidth
  details.classList.add('changing')
}
function prepareCode(){
  cancelMessage()
  manual=false
  suggestion.disabled=true
  suggestion.textContent='Waiting for code…'
  code.value=''
  code.focus({preventScroll:true})
  updateCode()
  later(1400,()=>{
    $('#sms p').textContent='Your Rumi verification code is '+demoCode+'.'
    sms.removeAttribute('aria-hidden')
    sms.classList.add('visible')
    suggestion.textContent='From Messages · '+demoCode
    suggestion.disabled=false
    later(2900,()=>sms.classList.remove('visible'))
    const fill=count=>{
      if(manual)return
      code.value=demoCode.slice(0,count)
      updateCode()
      if(count<6)later(115,()=>fill(count+1))
    }
    later(800,()=>fill(still?6:1))
  })
}
function updateCity(){
  setReady(!!city.value.trim())
  showError(city,result)
}
city.oninput=updateCity
city.onfocus=()=>keypad(true)
function finish(skipped){
  keypad(false)
  updateCity()
  if(skipped)city.value=''
  enterHome()
}
skip.onclick=()=>finish(true)
function highlight(){
  const pos=Math.min(code.selectionStart,5)
  document.querySelectorAll('#slots i').forEach((slot,i)=>{
    slot.textContent=code.value[i]||''
    slot.classList.toggle('selected',document.activeElement===code&&i>=code.selectionStart&&i<code.selectionEnd)
    slot.classList.toggle('current',pos===i)
    slot.classList.toggle('empty',i>=code.value.length)
  })
}
function updateCode(){
  stopVerification()
  const clean=code.value.replace(/\D/g,'').slice(0,6)
  if(clean!==code.value)code.value=clean
  setReady(clean.length===6)
  showError(code,feedback)
  highlight()
  if(clean.length===6)verifyCode()
}
code.onfocus=()=>{keypad(true);highlight()}
code.onblur=highlight
code.oninput=()=>{manual=true;updateCode()}
code.onselectionchange=highlight
resend.onclick=()=>{
  demoCode=demoCode==='483921'?'715206':'483921'
  prepareCode()
  feedback.classList.remove('error','clearing')
  feedback.textContent='New code sent.'
}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(stage==='city'){
    if(city.value.trim())finish(false)
    else{
      city.focus()
      showError(city,result,'Enter your city and state or tap Skip.')
    }
    return
  }
  if(stage==='phone'){
    const formatted=update(true)
    if(!formatted){
      field.focus({preventScroll:true})
      return
    }
    field.value=formatted
    changeStep('code')
    return
  }
  if(code.value.length!==6){
    code.focus()
    showError(code,feedback,'Enter all 6 digits of your code.')
    return
  }
  verifyCode()
}
