const storeName='wordwise.progress.v1'
let journal={cards:[],tries:[]},persist=true
try{let old=JSON.parse(localStorage.getItem(storeName));if(Array.isArray(old?.cards)&&Array.isArray(old?.tries))journal=old}catch{persist=false}
function keep(){
 journal.cards=journal.cards.slice(0,150);journal.tries=journal.tries.slice(-500)
 try{localStorage.setItem(storeName,JSON.stringify(journal));persist=true}catch{persist=false}
 mini()
}
function saveCard(c){
 const k=[c.sentence,c.before,c.after].join('\n')
 if(journal.cards.some(x=>x.k===k))return
 const prior=journal.cards.find(x=>x.source===c.source&&x.before===c.before&&x.at===c.at&&c.sentence.startsWith(x.sentence)&&Date.now()-x.time<120000&&!x.done)
 if(prior){prior.k=k;prior.sentence=c.sentence;keep();return}
 journal.cards.unshift({...c,k,time:Date.now(),done:false});keep()
}
function recordTry(q,v,a,why){
 const w=targetOf(a),pred=w?estimate(w,q,past(w)).p:null
 const entry={q,v,a,why,time:Date.now(),ok:v===a,pred}
 journal.tries.push(entry)
 if(!entry.ok&&!journal.cards.some(c=>!c.done&&c.after===a&&c.before===v&&c.sentence===q.replace('___',()=>v)))saveCard({sentence:q.replace('___',()=>v),before:v,after:a,why,source:'Practice'})
 keep()
}
function rate(arr){return arr.length?Math.round(100*arr.filter(x=>x.ok).length/arr.length)+'%':'—'}
function chart(){
 const all=journal.tries, first=Math.max(0,all.length-20)
 const pts=all.slice(first).map((o,i)=>[14+i*372/Math.max(1,all.length-first-1),105-parseInt(rate(all.slice(Math.max(0,first+i-9),first+i+1)))*.92,o.ok])
 return '<svg viewBox="0 0 400 122" role="img" aria-label="Accuracy over the last ten answers at each attempt"><path stroke="currentColor" opacity=".24" stroke-dasharray="3 4" d="M14 13H386M14 59H386M14 105H386"/><polyline points="'+pts.map(p=>p.slice(0,2).join(',')).join(' ')+'" fill="none" stroke="#ff823f" stroke-width="3"/>'+pts.map(([x,y,ok])=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(ok?'#58c7a1':'#ff823f')+'"/>').join('')+'</svg>'
}
function mini(){
 const a=journal.tries
 $('mini').innerHTML='<hr><div class="line"><b>Learning curve</b><button id="openLog">Review '+journal.cards.filter(c=>!c.done).length+' ↗</button></div>'+(a.length?'<div class="line"><strong>'+rate(a.slice(-10))+'</strong> Last '+Math.min(10,a.length)+(a.length===1?' answer':' answers')+'</div>'+chart():'<small>Answer a practice question to start your curve.</small>')+'<div class="storage">'+(persist?'Saved in this browser · snippets & answers':'Storage unavailable · this tab only')+'</div>'
 const lead=ordered()[0]
 if(lead)$('mini').insertAdjacentHTML('beforeend',summaryRisk(lead)+'<button id="focusPractice">Practice first ↗</button>')
 if(lead)$('focusPractice').onclick=()=>adaptive(lead.w)
 $('openLog').onclick=openLog
}
const rules=[
 [/\b(do|does|did|doing|done)\s+((?:a|the|my|your|our|his|her)\s+(?:decision|mistake|plan)|decisions|plans|mistakes)\b/gi,{do:'make',does:'makes',did:'made',doing:'making',done:'made'},'英语里做决定、制订计划和犯错通常用 make。'],
 [/\b(make|makes|made|making)\s+((?:(?:some|my|your|our|the|his|her)\s+)?(?:homework|research))\b/gi,{make:'do',makes:'does',made:'did',making:'doing'},'做作业、做研究常用 do。'],
 [/\b(very)\s+(like|likes|liked|want|wants|enjoy|enjoyed|love|loved|miss|missed)\b/gi,{very:'really'},'这里的“很”修饰动词，通常用 really。'],
 [/\b(am|is|was)\s+(student|teacher|doctor|designer|engineer|artist|intern)\b(?![ -]+(?:life|work|housing|training|loans?|discounts?|services|fees|led|run|union|support|debt|visa|council|ID)\b)/gi,null,'用单数可数名词介绍身份时，通常需要 a 或 an。'],
 [/\b(discuss|discussed|discussing|discusses)\s+(about)\b/gi,{},'Discuss 是及物动词，后面直接接讨论的内容。']
]
let pendingCards=[]
function flushCards(){for(let c of pendingCards)if(!c.dismissed)saveCard(c);pendingCards=[]}
let saving,waiting,version=0,auto=false,lastSent='',lastAt=0
function stopLive(){version++;clearTimeout(saving);clearTimeout(waiting)}
function current(){
 let v=E.value,pos=E.selectionStart||v.length
 let start=v.slice(0,pos).replace(/[.!?\s]+$/,'').search(/[^.!?\n]*$/)
 let s=v.slice(start).match(/^[^.!?\n]+[.!?]*/)?.[0]||''
 return {s:s.trim(),start:start+s.length-s.trimStart().length}
}
function localHints(v){
 const hints=[]
 for(let [re,map,why] of rules)for(const m of v.matchAll(re)){
  let [before,a,b]=m,word=a.toLowerCase()
  let after=!map?a+(/^[aeiou]/i.test(b)?' an ':' a ')+b:map[word]?map[word]+' '+b:a
  if(/^[A-Z]/.test(a))after=after[0].toUpperCase()+after.slice(1)
  const left=v.slice(Math.max(0,m.index-85),m.index).split(/[.!?\n]/).pop()
  const right=v.slice(m.index+before.length,m.index+before.length+85).match(/^[^.!?\n]*[.!?]?/)[0]
  hints.push({before,after,why,source:'Live hint',at:m.index,sentence:(left+before+right).trim()})
  if(hints.length===12)break
 }
 return hints.sort((a,b)=>a.at-b.at).slice(0,12)
}
function hint(c,ver){
 const row=document.createElement('div');row.className='suggestion'
 row.innerHTML='<small>'+c.source+'</small><p><del>'+esc(c.before)+'</del> → <strong>'+esc(c.after)+'</strong></p><p>'+esc(c.why)+'</p><button>Apply ↗</button><button>Dismiss</button>'
 row.children[3].onclick=()=>{
  if(ver!==version||E.value.slice(c.at,c.at+c.before.length)!==c.before)return
  saveCard(c);E.setRangeText(c.after,c.at,c.at+c.before.length,'end');E.focus();E.dispatchEvent(new Event('input'))
 }
 row.children[4].onclick=()=>{c.dismissed=true;row.remove();journal.cards=journal.cards.filter(x=>x.k!==[c.sentence,c.before,c.after].join('\n')||Date.now()-x.time>60000);keep();$('liveState').textContent='● Live hints'}
 $('suggestions').append(row)
}
function liveInput(typed=true){
 stopLive();pendingCards=[];if($('input').hidden)return
 const v=E.value,ver=version
 $('liveState').textContent='● Live hints'
 if(!v.trim()){intro();return}
 const found=localHints(v)
 P.innerHTML='<b>02 / Live hints</b><div id="suggestions"></div><p id="pending" role="status"></p>'
 found.forEach(c=>hint(c,ver))
 const say=m=>{if(version===ver&&$('pending'))$('pending').textContent=m}
 say(found.length?'Review the highlighted phrases.':'No local flags yet.')
 pendingCards=typed?found:[]
 saving=setTimeout(()=>{if(ver===version)flushCards()},1000)
 if(!typed||!auto||v.length>30000)return
 const {s,start}=current()
 if(!s||s.length>360||s.split(/\s+/).length<3||lastSent===s)return
 say('Waiting for a pause…')
 waiting=setTimeout(async()=>{
  if(ver!==version||!auto||$('studio').hidden||$('input').hidden)return
  lastAt=Date.now();lastSent=s;say('Checking context…')
  try{
   let response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Wordwise-Code':access},body:JSON.stringify({draft:s,mode:'sentence'}),signal:AbortSignal.timeout(30000)})
   let data=await response.json()
   if(version!==ver)return
   if(!response.ok){lastSent='';say(data.error||'AI unavailable.');return}
   if(!data.issue){say('No additional AI flags.');return}
   let c={before:data.before,after:data.after,why:data.why,at:start+s.indexOf(data.before),source:'OpenAI',sentence:s}
   if(!found.some(x=>x.at<c.at+c.before.length&&c.at<x.at+x.before.length)){hint(c,ver);saveCard(c)}
   say('Context checked.')
  }catch{say('AI unavailable. Local hints still work.')}
 },Math.max(1800,lastAt+15000-Date.now()))
}
E.addEventListener('input',e=>{if(!e.isComposing)liveInput();else stopLive()})
$('auto').onclick=()=>{
 if(auto){auto=false;$('auto').textContent='AI context · Off';lastSent='';liveInput(false);return}
 popup('<b>Optional / Live AI</b><h2>Check each pause?</h2><p>After you pause, the current sentence goes to OpenAI for review. Up to 360 characters, at most once every 15 seconds. API usage may incur charges. Remove personal details first.</p><p>Review snippets stay in this browser. Reloading turns live AI off.</p><button id="allow" class="hot">Enable live AI</button>')
 $('allow').onclick=()=>{$('modal').close();auto=true;$('auto').textContent='AI context · On';liveInput()}
}
let filter='Due'
window.addEventListener('pagehide',flushCards)
$('modal').addEventListener('close',()=>{if(!$('history').hidden)openLog()})
function openLog(){
 flushCards();stopLive();$('landing').hidden=true;$('studio').hidden=true
 const H=$('history'),a=journal.tries,n=a.length,cards=journal.cards
 H.hidden=false;window.scrollTo(0,0)
 H.innerHTML='<div class="line"><button id="resume">← Essay studio</button><button id="wipe">Delete history</button></div><section><aside><b>01 / Learning curve</b><h2>'+rate(a.slice(-10))+'</h2><p>Accuracy · last '+Math.min(n,10)+(n===1?' answer':' answers')+'</p>'+(n?chart()+'<small>● Correct &nbsp; <span style="color:#ff823f">● Missed</span></small><p>Each dot shows accuracy over up to 10 answers ending at that attempt. Most recent '+Math.min(20,n)+(n===1?' attempt':' attempts')+' shown.</p>':'<p>Complete a word pair to start your chart.</p>')+'<button id="train">Practice a pair ↗</button><hr><p>'+n+(n===1?' answer':' answers')+' · '+cards.filter(x=>!x.done).length+' to review</p><small>'+(persist?'This browser only · latest 150 snippets and 500 answers.':'Session only · storage unavailable.')+'</small></aside><article><div id="risks"></div><b>03 / Review</b><div id="filters"></div><div id="logRows"></div></article></section>'
 drawRisk()
 $('resume').onclick=()=>{studio(true);if(!$('input').hidden)liveInput(false)}
 $('train').onclick=()=>{let top=ordered()[0];top?adaptive(top.w):quiz(n%4)}
 $('wipe').onclick=()=>{
  popup('<h2>Delete history?</h2><p>Remove all saved snippets and practice scores in this browser. Your draft stays open.</p><button id="erase" class="hot">Delete all records</button>')
  $('erase').onclick=()=>{journal={cards:[],tries:[]};memory={};keep();$('modal').close();openLog()}
 }
 for(let label of ['Due','Reviewed','Answers']){
  let b=document.createElement('button');b.textContent=label;b.className=filter===label?'chosen':'';b.onclick=()=>{filter=label;openLog()};$('filters').append(b)
 }
 const answers=filter==='Answers',rows=answers?a.slice().reverse():cards.filter(c=>c.done===(filter==='Reviewed'))
 if(!rows.length)$('logRows').textContent=answers?'Your answers will appear here.':filter==='Due'?'No pending reviews.':'No completed reviews yet.'
 for(let c of rows){
  let row=document.createElement('div');row.className='entry'
  let date=new Date(c.time).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  row.innerHTML='<small>'+date+' · '+(answers?(c.ok?'Correct':'Missed'):esc(c.source))+'</small><p>'+esc(answers?c.q:c.sentence)+'</p><div class="compare">'+(answers?esc(c.v)+(c.ok?' ✓':' → '+esc(c.a)):esc(c.before)+' → '+esc(c.after))+'</div><p>'+esc(c.why)+'</p>'
  if(!answers){
   const retry=document.createElement('button');retry.textContent='Try again ↗';retry.onclick=()=>retryCard(c)
   const mark=document.createElement('button');mark.textContent=c.done?'Reopen':'Mark reviewed';mark.onclick=()=>{c.done=!c.done;keep();openLog()}
   const remove=document.createElement('button');remove.textContent='Delete';remove.onclick=()=>{journal.cards=cards.filter(x=>x!==c);keep();openLog()}
   row.append(retry,mark,remove)
  }
  $('logRows').append(row)
 }
}
function retryCard(c){
 const q=c.sentence.replace(c.before,'___')
 popup('<b>Review / Choose the better fit</b><h2>Try again</h2><blockquote>'+esc(q)+'</blockquote><div id="retryChoices"></div><p id="verdict" role="status"></p>')
 for(let v of [c.before,c.after].sort(()=>Math.random()-.5)){
  const t=document.createElement('button');t.textContent=v
  t.onclick=()=>{
   const ok=v===c.after;c.done=ok
   recordTry(q,v,c.after,c.why)
   $('retryChoices').querySelectorAll('button').forEach(b=>b.disabled=true)
   $('verdict').textContent=(ok?'Correct. ':'Try this: ')+c.sentence.replace(c.before,()=>c.after)+' — '+c.why
   riskAfter('verdict',c.after)
   openLog()
  }
  $('retryChoices').append(t)
 }
}
$('curveLink').onclick=$('curveNav').onclick=openLog
$('clear').addEventListener('click',()=>{auto=false;lastSent='';$('auto').textContent='AI context · Off'})
mini()
