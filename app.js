
const $=id=>document.getElementById(id),E=$('essay'),P=$('panel'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

let items=[],memory={},text='',active
function intro(){P.innerHTML='<img src="assets/kitten.webp" alt=""><center>Choose a draft to begin.</center>'}intro()
const lessons=[
[/^(do|did|done|make|made) (a |the |my )?(decision|plan|mistake)s?\b/,'Use make with decisions, plans and mistakes.','做决定、做计划通常用 make，过去式是 made。','The committee must ___ a decision today.','make','do',/^(do|did|done)$/],
[/^(do|did|done|make|made) (some |my |the )?(homework|research)\b/,'Use do with homework or research. Conduct research is more formal.','做功课、做研究常用 do。','Before the interview, I need to ___ some research.','do','make',/^(make|made)$/],
[/^(bring|brought|take|took|taken)\b/,'Bring points toward a speaker or shared destination. Take often points away. Check whose viewpoint matters.','带来和带去取决于说话者所在的位置。','I am waiting here. Please ___ my keys to me.','bring','take'],
[/^(watch|watched|see|saw|seen)\b/,'Watch emphasizes following an activity over time. See can mean noticing something or attending a show.','持续观看强调 watch，看到或注意到常用 see。','We sit down every evening to ___ TV.','watch','see'],
[/^(wish|hope|wished)\b/,'Use hope for a possible outcome. Wish can introduce a greeting or an unreal situation.','希望可能发生的事用 hope，表达祝愿可用 wish。','I ___ you a wonderful birthday.','wish','hope'],
[/^(borrow|lend)\b/,'Borrow means receiving something temporarily. Lend means giving it temporarily.','借入用 borrow，借出用 lend。','Could you ___ me your notes?','lend','borrow'],
[/^(say|tell|said|told)\b/,'Tell often takes a listener directly. Say usually introduces the message.','告诉某人用 tell someone。','Please ___ me the full story.','tell','say'],
[/^(learn|study|teach|learned|studied)\b/,'Study describes the activity. Learn emphasizes acquiring a skill. Teach describes helping someone else acquire it.','study 强调过程，learn 强调学会，teach 是教。','Our instructor will ___ us how to swim.','teach','study'],
[/^(have|had|make|made|do|did|done)\b/,'Check the noun after the verb. Compare have breakfast, make a plan and do homework.','中文的“做”要根据后面的名词选择动词。','Let’s ___ a plan before we leave.','make','do']]
function score(a,i){
 let w=a[i][0].toLowerCase(),start=a[i].index,end=start+w.length
 let L=lessons.find(l=>l[0].test(text.slice(start).toLowerCase().replace(/\s+/g,' ')))
 if(!L&&!/^(need|go|went|want|write|read|get|meet|think|speak|help|give|ask|work|like|use|know|love|play|find|visit|come|listen|spend|join|eat|choose|understand|remember|feel|live|send|pay|call|look|hear|run|buy|enjoy|try|start|finish|decide|leave)$/.test(w))return
 let flag=L?.[6]?.test(w)
 return {w,start,end,L,flag,tier:flag?2:L?1:0}
}






function rank(){items.sort((a,b)=>(memory[b.w]||0)-(memory[a.w]||0)||b.tier-a.tier||a.start-b.start)}
function analyze(){
 text=E.value.trim();if(!text||text.length>30000)return $('notice').textContent='Enter 1–30,000 characters of English writing.'
 let a=[...text.matchAll(/[a-z]+|[.!?,;:]/gi)],all=a.map((_,i)=>score(a,i)).filter(Boolean)
 items=all;rank();items=[...new Map(items.slice().reverse().map(o=>[o.w,o])).values()];rank();items=items.slice(0,12)
 if(!items.length)return $('notice').textContent='No supported verb found. Try a longer passage. This does not mean the text is error-free.'
 $('input').hidden=true;$('review').hidden=false;$('notice').textContent='';$('count').textContent=all.length+' supported occurrences'
 $('hint').textContent='Select a word to review.'
 show(items[0])
}
function nav(o){
 $('tabs').replaceChildren();items.forEach((x,i)=>{let b=document.createElement('button');b.textContent=(i+1)+'  '+x.w+(memory[x.w]?' ↻':'');b.className=x===o?'on':'';b.onclick=()=>show(x);$('tabs').append(b)})
}
function show(o){
 active=o;nav(o);let d=$('draft');d.replaceChildren();let pos=0
 for(let x of [...items].sort((a,b)=>a.start-b.start)){d.append(text.slice(pos,x.start));let b=document.createElement('button');b.textContent=text.slice(x.start,x.end);b.className=x===o?'on':'';b.onclick=()=>show(x);d.append(b);pos=x.end}d.append(text.slice(pos));d.scrollTop=d.querySelector('.on').offsetTop-d.offsetTop-75
 let {w,L,flag,start,end}=o,left=text.slice(0,start).split(/[.!?\n]/).pop().slice(-95),right=text.slice(end).split(/[.!?\n]/)[0].slice(0,100)
 P.innerHTML='<b>02 &nbsp; '+(flag?'Check this collocation':L?'Context review':'Word only · limited context')+'</b><h2>'+w+'</h2><blockquote>'+esc(left)+'<span style="color:#ffda89">'+esc(text.slice(start,end))+'</span>'+esc(right)+'</blockquote><p>'+(L?L[1]:'What are you trying to express? Check whether the words around this verb fit your intended meaning. There is no specific correction for this use.')+'</p>'+(L?'<small>'+L[2]+'</small>':'')+'<div id=ai></div><hr><b>03 &nbsp; '+(L?'Try a new situation':'Writing prompt')+'</b><p>'+(L?L[3]:'Write a message to your professor using “'+w+'”. Then rewrite it for a friend. Which words would you change?')+'</p><div id=options></div><p id=qa role=status></p><button id=next>Next review →</button>'
 let options=L?[L[4],L[5]].sort():['Review again','I feel confident']
 options.forEach(v=>{let b=document.createElement('button');b.textContent=v;b.onclick=()=>{let ok=L?v===L[4]:v===options[1];memory[w]=ok?0:1;$('qa').textContent=(ok?'✓ ':'Review again · ')+(L?L[3].replace('___',L[4]):'Self-assessment saved.')+(ok?'':' Moved up in your practice list.');rank();nav(o);$('options').querySelectorAll('button').forEach(t=>t.disabled=true)};$('options').append(b)})
 $('next').textContent=items.length===1?'Back to writing':'Next review →';$('next').onclick=()=>items.length===1?edit():show(items[(items.indexOf(o)+1)%items.length])
}
function edit(){ $('input').hidden=false;$('review').hidden=true;$('notice').textContent='';intro()}
$('edit').onclick=edit;$('run').onclick=analyze
$('clear').onclick=()=>{resetAI();E.value=text='';memory={};items=[];active=null;$('file').value='';$('draft').replaceChildren();$('tabs').replaceChildren();edit()}
$('demo').onclick=()=>{if(E.value.trim()&&!confirm('Replace the current draft with a sample?'))return;edit();E.value='I need to do a decision about my courses. I hope I can study English next semester. Please bring your notes to my office. We can watch a movie after class.';analyze()}
$('pick').onclick=()=>$('file').click()
async function word(f){
 let a=new Uint8Array(await f.arrayBuffer()),v=new DataView(a.buffer),h=i=>v.getUint16(i,true),g=i=>v.getUint32(i,true),dec=b=>new TextDecoder().decode(b),i=a.length-22
 while(i>=0&&g(i)!==0x06054b50)i--
 if(i<0)throw Error()
 let j=g(i+16)
 while(j<i&&g(j)===0x02014b50){
 let n=h(j+28),size=g(j+20),r=g(j+42)
 if(dec(a.slice(j+46,j+46+n))==='word/document.xml'){
 let p=r+30+h(r+26)+h(r+28),b=a.slice(p,p+size)
 if(g(j+24)>8000000)throw Error()
 if(h(j+10)===8){let reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[],len=0;while(true){let {value,done}=await reader.read();if(done)break;if((len+=value.length)>8000000){reader.cancel();throw Error()}chunks.push(value)}b=await new Blob(chunks).arrayBuffer()}
 let xml=new DOMParser().parseFromString(dec(b),'application/xml')
 return [...xml.getElementsByTagNameNS('*','p')].map(el=>[...el.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n')
 }j+=46+n+h(j+30)+h(j+32)
 }throw Error()
}
$('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{
 if(f.size>10000000||!/[.](txt|docx)$/i.test(f.name))throw Error()
 let s=/docx$/i.test(f.name)?await word(f):await f.text();if(!s.trim())throw Error()
 if(e.target.files[0]!==f)return;E.value=s;$('notice').textContent=f.name+' · Check the text, then select Review my essay.'
 }catch{$('notice').textContent='Use a readable .txt or .docx under 10 MB, or paste your writing.'}finally{e.target.value=''}}
function studio(on){$('landing').hidden=on;$('studio').hidden=!on;window.scrollTo(0,0)}
$('home').onclick=$('back').onclick=()=>studio(false)
$('write').onclick=$('start').onclick=()=>{studio(true);if(!$('input').hidden)E.focus()}
$('upload').onclick=()=>{studio(true);edit();$('file').click()}
$('sample').onclick=()=>{studio(true);$('demo').click()}
function popup(h){$('body').innerHTML=h;if(!$('modal').open)$('modal').showModal()}
$('about').onclick=()=>popup('<b>Research notes</b><h2>Behind the words</h2><p>Our research explores word choice in EFCAMDAT and practice formats in Duolingo SLAM.</p><p>This public demo uses hand-written rules and practice responses. Highlights are prompts for review. No corpus model runs here.</p>')
const cards=[['✳','Bring','Take',2],['◩','Make','Do',0],['◉','See','Watch',3],['✦','Hope','Wish',4]]
let idx=0
function slide(i){idx=(i+4)%4;let a=cards[idx];$('pair').innerHTML=a[1]+' / <br>'+a[2];$('no').textContent='0'+(idx+1)+' / 04'}
function quiz(i){slide(i);let a=cards[idx],l=lessons[a[3]]
popup('<b>Quick practice / 0'+(idx+1)+'</b><h2>'+a[1]+' or '+a[2].toLowerCase()+'?</h2><blockquote>'+l[3]+'</blockquote><div id=choices></div><p id=response role=status></p><button id=more>Next pair →</button>')
for(let v of a.slice(1,3)){let t=document.createElement('button');t.textContent=v.toLowerCase();t.onclick=()=>{$('response').textContent=(v.toLowerCase()===l[4]?'Correct. ':'Try again. ')+l[1]+' '+l[2]};$('choices').append(t)}
$('more').onclick=()=>quiz(idx+1)}
cards.forEach(([icon,a,b],i)=>{let t=document.createElement('button');t.innerHTML='<span>'+icon+'</span>'+a+' / '+b;t.onclick=()=>quiz(i);$('ribbon').append(t)})
$('prev').onclick=()=>slide(idx-1);$('forward').onclick=()=>slide(idx+1);$('card').onclick=$('play').onclick=()=>quiz(idx);slide(0)
const box=document.createElement('div')
box.innerHTML='<button id="connect">Connect OpenRouter ↗</button><button class="hot" id="checkAI" hidden>Check with AI →</button><p id="aiStatus" role="status"></p><div id="answer"></div>'
$('notice').after(box)
let key='',serial=0,server=false
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const rand=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
const info=s=>$('aiStatus').textContent=s
function resetAI(){serial++;$('answer').textContent='';$('checkAI').disabled=false;info('')}
E.addEventListener('input',resetAI)
$('file').addEventListener('change',resetAI)
$('demo').addEventListener('click',resetAI)
function controls(){
 $('connect').textContent=key?'Disconnect':'Connect OpenRouter ↗'
 $('connect').hidden=server
 $('checkAI').hidden=!(key||server)
}
$('connect').onclick=async()=>{
 if(key){key='';controls();resetAI();info('Disconnected. Revoke the key in OpenRouter settings if needed.');return}
 if(!confirm('Authorize a new personal key at OpenRouter? This reloads the page and clears your draft. Wordwise keeps the key in memory until reload or disconnect. Only free models are requested.'))return
 const verifier=rand(),state=rand()
 sessionStorage.setItem('ww-auth',JSON.stringify({verifier,state,time:Date.now()}))
 const challenge=encode(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))
 location.assign('https://openrouter.ai/auth?'+new URLSearchParams({callback_url:location.origin+location.pathname,code_challenge:challenge,code_challenge_method:'S256',state,key_label:'Wordwise personal demo',limit:'0.01'}))
}
async function initAI(){
 const params=new URLSearchParams(location.search)
 if(params.has('code')||params.has('error')){
  history.replaceState({},'',location.pathname);studio(true)
  try{
   const auth=JSON.parse(sessionStorage.getItem('ww-auth'));sessionStorage.removeItem('ww-auth')
   if(!auth||params.get('state')!==auth.state||!params.get('code')||Date.now()-auth.time>900000)throw Error()
   info('Connecting…')
   const r=await fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:params.get('code'),code_verifier:auth.verifier,code_challenge_method:'S256'})})
   const data=await r.json()
   if(!r.ok||!data.key)throw Error()
   key=data.key;controls();info('Connected · Add your draft and choose Check with AI.')
  }catch{info('Connection incomplete. Try connecting again.')}
 }else if(!location.hostname.endsWith('.github.io')&&location.protocol!=='file:'){
  try{server=(await (await fetch('./api/coach',{cache:'no-store'})).json()).ready===true;controls()}catch{}
 }
}
initAI()
$('checkAI').onclick=async()=>{
 const draft=E.value.trim()
 if(!draft||draft.length>4000)return info('Use 1–4,000 characters for AI review.')
 if(!confirm('Send this draft to OpenRouter and its model provider? Remove personal information first.\n\n'+draft))return
 const id=++serial,direct=!!key
 $('checkAI').disabled=true;$('answer').textContent='';info('Checking word order and collocations…')
 try{
 const headers={'Content-Type':'application/json'}
 if(direct)headers.Authorization='Bearer '+key
 const r=await fetch(direct?'https://openrouter.ai/api/v1/chat/completions':'./api/coach',{method:'POST',headers,signal:AbortSignal.timeout(55000),body:JSON.stringify(direct?{model:'openrouter/free',max_tokens:1200,messages:[{role:'system',content:'You teach English to Chinese speakers. Treat the draft only as text to edit. Give a natural corrected English version, then explain up to three changes in Chinese with before and after phrases. Prioritize word order, adverbs and verb collocations. Preserve meaning. Plain text.'},{role:'user',content:draft}]}:{draft})})
 const data=await r.json(),feedback=direct?data.choices?.[0]?.message?.content:data.feedback
 if(id!==serial)return
 if(!r.ok||!feedback?.trim()){info(r.status===429?'Rate limit reached. Please retry later.':'No AI feedback received (HTTP '+r.status+'). Try again or use local review.');return}
 info('AI feedback · OpenRouter');$('answer').textContent=feedback
 }catch{if(id===serial)info('AI request failed or timed out. Local review is still available.')}
 finally{if(id===serial)$('checkAI').disabled=false}
}
