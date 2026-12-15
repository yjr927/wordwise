// Logistic regression fitted on Duolingo SLAM en_es reverse-translation verbs.
// Only aggregate coefficients and a small allowlist of smoothed effects ship.
const model={"context": {"i like": -0.005005, "^ do": -0.015782, "do not": 0.032429, "study $": -0.015372, "can do": -0.15565, "do it": -0.085192, "do you": -0.031926, "see the": 0.005792, "i say": -0.002033, "please tell": 0.012584, "tell me": 0.011229, "we take": -0.013839, "take a": -0.013839, "i make": 0.006656, "i do": 0.075032, "i take": -0.037912, "not like": 0.047279, "like the": -0.010189, "i study": -0.020433, "like her": 0.008749, "like my": -0.000137, "i see": -0.042319, "^ take": 0.060121, "take me": 0.038565, "^ see": 0.044466, "see you": 0.040447, "see that": -0.052665, "you like": 0.016586, "do they": 0.223569, "like your": -0.003424}, "weights": [-0.3117894, 0.8176821, 0.0668027, 9.1967453, 0.1060824, 1.2120702, 0.3914697, 0.1194914, -0.9901556], "prior": 0.134136, "words": {"take": 0.139731, "make": 0.20592, "do": 0.42985, "see": 0.125305, "say": 0.170592, "tell": 0.191931, "study": 0.086539, "like": 0.044029}}
const bank={}
function pair(a,b,why,qa,qb){
 bank[a]={alt:b,why,qs:qa};bank[b]={alt:a,why,qs:qb}
}
pair('bring','take',lessons[2][2],[lessons[2][3],'I am at home. Can you ___ my bag here?','Please ___ your notes to me here in class.'],['Please ___ this box away from me.','When you leave here, ___ these papers with you.','We ___ our rubbish away when we leave.'])
pair('make','do',lessons[0][2]+' '+lessons[1][2],[lessons[0][3],'I ___ a plan every Sunday.','Let’s ___ a decision together.', 'Even careful writers ___ mistakes.'],[lessons[1][3],'I ___ my homework after school.','Can you ___ me a favor?','We need to ___ the dishes.'])
pair('see','watch',lessons[3][2],['I can ___ the moon from my desk.','I ___ a red dot in this photo.','Did you ___ that flash of light?'],[lessons[3][3],'Please ___ the baby while I cook.','We ___ TV together after dinner.'])
pair('hope','wish',lessons[4][2],['I ___ it stays sunny tomorrow.','We ___ to arrive on time.','I ___ your interview goes well.'],[lessons[4][3],'I ___ I were taller.','We ___ you a safe trip.'])
pair('borrow','lend',lessons[5][2],['May I ___ your pen for a minute?','Can we ___ a book from the library?'],[lessons[5][3],'Could you ___ me a pencil?'])
pair('say','tell',lessons[6][2],['What did she ___ to you?','Please ___ hello to your family.'],[lessons[6][3],'Can you ___ me the time?'])
pair('teach','study',lessons[7][2],[lessons[7][3],'Can you ___ me how to dance?'],['I ___ for my exam at night.','We ___ for our next biology test.'])
const targetOf=a=>{
 if(!/^[a-z]+$/i.test(a)&&! /^(?:make|makes|made|making|do|does|did|doing|done) (?:[a-z]+ )?(?:plans?|mistakes?|decisions?|homework|research)$/i.test(a))return null
 const w=String(a).trim().toLowerCase().split(/\s+/)[0]
 const key=({made:'make',makes:'make',making:'make',did:'do',does:'do',doing:'do',done:'do'})[w]||w
 return Object.hasOwn(bank,key)?key:null
}
function estimate(w,q,history,now=Date.now()){
 const b=model.words[w]??model.prior
 const tok=q.toLowerCase().match(/[a-z]+|___/g)||[],i=tok.indexOf('___')
 const context=[(tok[i-1]||'^')+' '+w,w+' '+(tok[i+1]||'$')].map(k=>model.context[k]).filter(Number.isFinite)
 const n=history.length,last=history.at(-1),miss=history.filter(x=>!x.ok).length
 const gap=last?Math.min(30,Math.max(0,(now-last.time)/86400000)):0
 const x=[1,Math.log(b/(1-b)),Math.min(12,tok.length),context.reduce((a,b)=>a+b,0)/(context.length||1),Math.log1p(Math.min(n,20)),miss/(n||1),last&&!last.ok?1:0,Math.log1p(gap),+!!n]
 const z=x.reduce((sum,v,i)=>sum+v*model.weights[i],0)
 return {w,q,n,miss,gap,shared:!model.words[w],context:!!context.length,p:100/(1+Math.exp(-z))}
}
function past(w){return journal.tries.filter(t=>targetOf(t.a)===w)}
function forecast(w){
 const h=past(w),qs=bank[w].qs
 let i=h.length%qs.length
 if(qs[i]===h.at(-1)?.q)i=(i+1)%qs.length
 return estimate(w,qs[i],h)
}
function ordered(){return Object.keys(bank).map(forecast).filter(r=>r.n).sort((a,b)=>b.p-a.p)}
const pct=r=>Math.round(r.p)+'%'
function summaryRisk(r){
 return '<div class="summaryRisk"><b>'+esc(r.w)+' · '+pct(r)+'</b> next error risk · experimental<br><small>'+r.miss+' missed / '+r.n+' tried · '+(r.n<3?'Early estimate':'Practice history')+(r.shared?' · pooled baseline':'')+'</small></div>'
}
function methods(){
 popup('<b>Research / Experimental</b><h2>How risk works</h2><p>Each estimate is for one target verb in its next practice sentence. It combines previous misses, the last result, attempts, time since practice, sentence length and available word and neighbor statistics. A pooled average replaces sparse word data.</p><p>We trained logistic regression on Duolingo SLAM English translation exercises for Spanish speakers. On 51,806 verb occurrences from separate learners, ROC AUC was 0.778 for the full research model. This site uses a smaller vocabulary and context table.</p><p>These percentages have not been validated for Chinese learners or this quiz format. Use them to choose practice. They do not measure mastery or predict an essay grade.</p><p>EFCAMDAT informed our focus on word choice. Its teacher annotations are separate from the probability model. Live hints and confidence clicks never count as answers.</p>')
}
function drawRisk(){
 const rows=ordered(),slot=$('risks')
 slot.innerHTML='<div class="line"><b>02 / Next error risk</b><button id="explain">How it works ↗</button></div><p class="caption">Experimental · next practice item per verb. Unvalidated for Chinese learners.</p>'
 $('explain').onclick=methods
 if(!rows.length){slot.insertAdjacentHTML('beforeend','<p>Try a word pair to get your first estimate.</p>');return}
 rows.forEach((r,i)=>{
  let wrap=document.createElement('div');wrap.className='riskRow'
  let age=r.gap<1?'Today':Math.floor(r.gap)+(r.gap>=30?'+':'')+'d ago'
  wrap.innerHTML='<div class="line"><strong>'+r.w+'</strong><strong>'+pct(r)+'</strong></div><div class="track"><i style="width:'+r.p+'%"></i></div><div class="line"><small>'+r.miss+' missed / '+r.n+' tried · '+age+'</small><button>'+(i?'Practice':'Practice first')+' ↗</button></div><details><summary>'+(r.n<3?'Early estimate':'View history')+(r.shared?' · pooled baseline':' · word baseline')+'</summary><p>'+(r.context?'Nearby words matched the training data.':'No matching neighbor data. Sentence length is included.')+'</p><p>Last attempts · oldest first</p><div class="trail"></div></details>'
  let trail=wrap.querySelector('.trail')
  const recent=past(r.w).slice(-8)
  const pts=recent.map((t,j)=>Number.isFinite(t.pred)?[10+j*300/Math.max(1,recent.length-1),95-t.pred*.9,t.ok]:null).filter(Boolean)
  if(pts.length>1)trail.insertAdjacentHTML('beforebegin','<svg viewBox="0 0 320 100" role="img" aria-label="Predicted error before each answer, scale zero to one hundred percent"><path d="M10 5H310 M10 50H310 M10 95H310" stroke="#bbb" stroke-dasharray="3 4"/><polyline fill="none" stroke="#333" stroke-width="2" points="'+pts.map(([x,y])=>x+','+y).join(' ')+'"/>'+pts.map(([x,y,ok])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+(ok?'#196252':'#de5000')+'"/>').join('')+'</svg>')
  for(const t of recent){
   let s=document.createElement('span');s.textContent=(t.ok?'✓':'×')+' '+(Number.isFinite(t.pred)?Math.round(t.pred)+'%':'—');s.title=t.q;trail.append(s)
  }
  trail.insertAdjacentHTML('afterend','<p>Each percentage was estimated before that answer. A dash means no estimate was saved.</p>')
  wrap.querySelector('button').onclick=()=>adaptive(r.w)
  slot.append(wrap)
 })
}
function adaptive(w){
 const r=forecast(w),a=bank[w]
 popup('<b>Adaptive practice / Fill the gap</b><h2>Which fits?</h2><blockquote>'+esc(r.q)+'</blockquote><div id="choices"></div><p id="response" role="status"></p><button id="more" hidden>Next practice →</button>')
 for(let v of [w,a.alt].sort()){
  let t=document.createElement('button');t.textContent=v
  t.onclick=()=>{
   $('choices').querySelectorAll('button').forEach(b=>b.disabled=true)
   recordTry(r.q,v,w,a.why)
   $('response').innerHTML=(v===w?'Correct. ':'Try this. ')+esc(r.q.replace('___',w))+'<br>'+esc(a.why)+summaryRisk(forecast(w))
   $('more').hidden=false
   $('more').onclick=()=>adaptive(ordered()[0].w)
  }
  $('choices').append(t)
 }
}
function riskAfter(id,a){
 const w=targetOf(a)
 if(w)$(id).insertAdjacentHTML('beforeend',summaryRisk(forecast(w)))
}
