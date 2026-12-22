const home=$('#home'), chat=$('#conversation'), message=$('#message'), composer=$('#composer')
const topics=$('#topics'), tabs=[...home.querySelectorAll('nav button')]
const typingDuration=1600
let replyTimer
function enterHome(history,replayLatest=true){
  stage='home'
  details.inert=true
  home.inert=false
  useScreenBackground('home')
  suggestion.hidden=true
  home.append(keyboard)
  keyboard.setAttribute('aria-label','Message keyboard')
  buildKeys('⇧')
  chat.replaceChildren()
  message.value=''
  updateComposer()
  if(history?.length){
    for(const item of history){
      if(item.text!==undefined)addBubble(item.text)
      else {
        // Replay only the latest reply, even if it had finished before refresh.
        const shown=replayLatest&&item===history.at(-1)?0:item.parts.length
        respond(item.parts,item.greeting,shown,item.rating)
      }
    }
    scrollToLatest()
    return
  }
  respond([
    "I'm Rumi. Ask me anything about your health, your care, or what's coming up next.",
    "If you'd like, connect your health records or calendar below so I can give answers that fit you. Both are optional.",
    "Rumi can make mistakes. Check anything important with your care team."
  ],true)
}
function leaveHome(){
  hideNotice()
  clearTimeout(replyTimer)
  keypad(false)
  setVoice(false,true)
  showTopics(false)
  details.append(keyboard)
  home.inert=true
}
function scrollToLatest(){
  chat.scrollTop=chat.scrollHeight
}
function revealLines(p){
  if(still)return
  setLineMasks(p)
  function clearMask(){
    p.classList.remove('writing')
    p.style.removeProperty('--line-masks')
    p.style.removeProperty('--line-offsets')
  }
  p.addEventListener('animationend',clearMask,{once:true})
  p.addEventListener('animationcancel',clearMask,{once:true})
  p.classList.add('writing')
}
function respond(parts,greeting=false,shown=0,rating){
  clearTimeout(replyTimer)
  const reply=document.createElement('div')
  reply.parts=parts
  reply.dataset.rating=rating||''
  reply.className=greeting?'reply greeting':'reply'
  reply.innerHTML='<div class="thinking" role="status" aria-label="Rumi is typing"><i></i><i></i><i></i></div>'
  chat.append(reply)
  scrollToLatest()
  let index=0
  function reveal(restoring=false){
    const follow=chat.scrollHeight-chat.scrollTop-chat.clientHeight<45
    if(!index)reply.replaceChildren()
    const text=parts[index++]
    const p=document.createElement('p')
    if(greeting&&index===parts.length)p.className='care-note'
    p.textContent=text
    reply.append(p)
    if(!restoring)revealLines(p)
    if(index===parts.length-Number(greeting)){
      addReplyActions(reply,parts.slice(0,index).join('\n\n'),rating,restoring)
    }
    if(follow)scrollToLatest()
    if(!restoring&&index<parts.length){
      const delay=greeting&&index===parts.length-1?930:Math.min(460,300+text.length*1.75)
      replyTimer=setTimeout(reveal,still?0:delay)
    }
  }
  while(index<shown)reveal(true)
  if(index<parts.length)replyTimer=setTimeout(reveal,still?180:shown?320:typingDuration)
}
function updateComposer(){
  const draft=!!message.value.trim()
  composer.classList.toggle('draft',draft)
  $('#send').setAttribute('aria-label',draft?'Send':'Voice')
}
function addBubble(text){
  const bubble=document.createElement('div')
  bubble.className='outgoing'
  bubble.textContent=text
  chat.append(bubble)
}
function sendMessage(){
  const text=message.value.trim()
  if(!text)return
  showTopics(false)
  keypad(false)
  chat.querySelector('.thinking')?.parentElement.remove()
  addBubble(text)
  message.value=''
  updateComposer()
  buildKeys('⇧')
  const visit=['Let’s make a short list for your visit.', 'What’s the one thing you want to make sure you discuss?', 'We can put that at the top.']
  const pharmacy=[city.value.trim()?'Let’s start in '+city.value.trim()+'.':'What city or ZIP code should we start with?', 'Do you need a pharmacy that’s open late or one that offers delivery?']
  respond(/pharmac|drugstore/i.test(text)?pharmacy:/visit|appointment/i.test(text)?visit:[
    'I can help you organize your questions for a visit or look for a nearby pharmacy.',
    'Which would you like to start with?'
  ])
}
function showTopics(open){
  topics.hidden=!open
  $('#more').setAttribute('aria-expanded',String(open))
  if(open)keypad(false)
}
$('#more').onclick=()=>showTopics(topics.hidden)
for(const button of topics.children)button.onclick=()=>{message.value=button.textContent;sendMessage()}
message.oninput=updateComposer
message.onfocus=()=>{showTopics(false);keypad(true);scrollToLatest()}
message.onkeydown=e=>{if(e.key==='Enter')sendMessage()}
chat.onpointerdown=()=>{keypad(false);showTopics(false)}
$('#send').onclick=()=>message.value.trim()?sendMessage():setVoice(true)
// Rumi V2: one reversible timeline drives the composer, controls and orb.
const voicePanel=$('#voicePanel'), mic=$('#mute'), endVoice=$('#endVoice')
const wordmark=$('#wordmark'), orb=$('#orb'), more=$('#more')
let voiceProgress=0, voiceTime=0, voiceGoal=0
function setMuted(muted){
  mic.setAttribute('aria-pressed',String(muted))
  mic.title=muted?'Unmute microphone':'Mute microphone'
  mic.setAttribute('aria-label',mic.title)
}
mic.onclick=()=>setMuted(mic.getAttribute('aria-pressed')!=='true')
function setVoice(open,instant=false){
  keypad(false)
  showTopics(false)
  if(!open&&!voiceTransition)return
  voiceGoal=Number(open)
  main.classList.toggle('speaking',open)
  if(open&&!voiceTransition){
    voiceTime=0
    setMuted(false)
    home.prepend(orb)
    voicePanel.hidden=false
    voiceTransition=animateVoice
  }
  if(!instant)useScreenBackground(open?'voice':'home')
  if(instant)voiceProgress=voiceGoal
  render()
}
function animateVoice(delta){
  const step=delta/(voiceGoal?2.32:1.61)
  voiceProgress=still?voiceGoal:voiceProgress+Math.sign(voiceGoal-voiceProgress)*Math.min(step,Math.abs(voiceGoal-voiceProgress))
  const range=(a,b)=>Math.max(0,Math.min(1,(voiceProgress-a)/(b-a)))
  function ease(a,b){
    const x=range(a,b)
    return x*x*(3-2*x)
  }
  function settle(a,b,tail=3){
    const u=range(a,b)
    return 1-(1+tail*u)*Math.pow(1-u,tail)
  }
  function style(el,opacity,y=0,scale=1){
    el.style.opacity=opacity
    el.style.transform='translateY('+y+'px) scale('+scale+')'
  }
  const close=settle(.020,.409,2.65)
  style(chat,1-settle(0,.435,2.6),-48*settle(0,.495,3.2))
  style(wordmark,1-ease(.032,.432),-26*settle(.029,.498))
  // The waveform is pinned to the right edge, so it travels with the shell.
  composer.style.width=(370-316*close)+'px'
  style(composer,1-settle(.296,.642,2.35),0,1-.82*ease(.277,.638))
  style(more,1-ease(.027,.22))
  style(message,1-settle(0,.165))
  style(mic,settle(.285,.636),0,.54+.46*settle(.266,.74,3.6))
  style(endVoice,settle(.322,.684),0,.56+.44*settle(.304,.776,3.45))
  voicePanel.inert=!voiceGoal||voiceProgress<=.46
  composer.inert=chat.inert=!!voiceGoal||voiceProgress>.22
  orb.style.opacity=ease(.19,.24)
  state=range(.19,.93)
  if(voiceProgress>.19){
    voiceTime+=Math.min(delta,.07)*ease(.19,.504)*.96
    if(draw)draw(still?0:voiceTime,true)
  }
  if(!voiceGoal&&!voiceProgress){
    voiceTransition=null
    voicePanel.hidden=true
    welcome.prepend(orb)
    orb.style.removeProperty('opacity')
    for(const el of [wordmark,chat,composer,more,message,mic,endVoice]){
      el.style.removeProperty('opacity')
      el.style.removeProperty('transform')
    }
    composer.style.removeProperty('width')
  }
}
$('#endVoice').onclick=()=>setVoice(false)
const notice=$('#demoNotice')
let noticeTimer, noticeTarget
function positionNotice(){
  if(!noticeTarget)return
  const phone=main.getBoundingClientRect()
  const target=noticeTarget.getBoundingClientRect()
  const controls=$('aside').getBoundingClientRect()
  const center=target.top+target.height/2
  const left=phone.right+12
  const available=innerWidth-left-12
  notice.style.maxWidth=Math.max(0,available)+'px'
  const limit=center+notice.offsetHeight/2>controls.top?Math.min(available,controls.left-left-12):available
  if(limit>=132){
    notice.style.maxWidth=limit+'px'
    notice.style.left=left+'px'
    notice.style.top=center+'px'
  }else{
    // Narrow screens: stay above the composer or voice controls.
    const anchor=voicePanel.hidden?composer:voicePanel
    notice.style.maxWidth=Math.max(0,phone.width-24)+'px'
    notice.style.left=phone.left+(phone.width-notice.offsetWidth)/2+'px'
    notice.style.top=anchor.getBoundingClientRect().top-12-notice.offsetHeight/2+'px'
  }
}
function hideNotice(){
  clearTimeout(noticeTimer)
  noticeTarget=null
  notice.classList.remove('visible')
  if(still)notice.textContent=''
  else noticeTimer=setTimeout(()=>{notice.textContent=''},280)
}
function showNotice(event){
  clearTimeout(noticeTimer)
  noticeTarget=event.currentTarget
  notice.textContent='Not included in this demo'
  positionNotice()
  notice.classList.add('visible')
  noticeTimer=setTimeout(hideNotice,2400)
}
window.addEventListener('resize',positionNotice)
function returnToChat(){
  hideNotice()
  setVoice(false)
}
tabs[0].onclick=returnToChat
tabs[1].onclick=tabs[2].onclick=showNotice
home.addEventListener('pointerdown',e=>{
  if(!e.target.closest('nav'))hideNotice()
})
document.addEventListener('keydown',e=>{
  if(stage!=='home'||e.key!=='Escape')return
  if(notice.textContent)hideNotice()
  else returnToChat()
})

function addReplyActions(reply,text,rating,restoring){
  const row=document.createElement('div')
  row.className='reply-actions'
  row.setAttribute('role','group')
  row.setAttribute('aria-label','Response actions')
  if(restoring)row.style.animation='none'
  const status=document.createElement('span')
  status.setAttribute('role','status')
  let timeout
  function notify(text){
    clearTimeout(timeout)
    status.textContent=text
    timeout=setTimeout(()=>{status.textContent=''},2200)
  }
  function rate(value){
    reply.dataset.rating=value
    for(const b of row.querySelectorAll('[aria-pressed]')){
      b.setAttribute('aria-pressed',String(b.name===value))
    }
  }
  for(const [name,label] of [['ThumbsUp','Like'],['ThumbsDown','Dislike'],['Copy','Copy response'],['ArrowUpFromSquare','Share response']]){
    const button=document.createElement('button')
    button.name=name
    button.title=label
    button.setAttribute('aria-label',label)
    const icon=document.createElement('img')
    icon.src='onboarding/'+name+'.svg'
    icon.alt=''
    button.append(icon)
    if(name.startsWith('Thumbs')){
      button.setAttribute('aria-pressed','false')
      button.onclick=()=>rate(reply.dataset.rating===name?'':name)
    }else{
      button.onclick=async()=>{
        try{
          if(name!=='Copy'&&navigator.share){
            await navigator.share({text})
            return
          }
          await navigator.clipboard.writeText(text)
          notify('Copied')
        }catch(error){
          if(error.name!=='AbortError')notify('Action unavailable')
        }
      }
    }
    row.append(button)
  }
  row.append(status)
  reply.append(row)
  rate(rating||'')
}
