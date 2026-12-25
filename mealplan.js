// MealPlan • state, recipe scaling and inventory
const date=()=>new Date().toLocaleDateString('en-CA');let S={fav:[],today:{},pantry:[],checks:{},seen:[],day:date()};try{Object.assign(S,JSON.parse(localStorage.mealplan||'{}'))}catch{}if(S.day!==date()){S.today={};S.checks={};S.day=date()}let craving='Craving',page='Discover',mode='Random',cuisine='All cuisines',limit=999,deck=[],history=[],current=null,detail=null,serv=1,done=[];const save=()=>{try{localStorage.mealplan=JSON.stringify(S)}catch{}};const fmt=n=>Math.round(n*100)/100;const days=d=>d?Math.round((Date.parse(d+'T00:00:00Z')-Date.parse(date()+'T00:00:00Z'))/86400000):Infinity;const valid=p=>days(p.exp)>=0;const aliases=Object.fromEntries(Object.entries({'green onion':['green onions','scallion','scallions','spring onion','spring onions'],'cilantro':['fresh cilantro','coriander leaves','fresh coriander leaves'],'bell pepper':['bell peppers','capsicum'],'egg':['eggs'],'garlic clove':['garlic cloves'],'chickpea':['chickpeas','garbanzo beans','garbanzo bean'],'zucchini':['courgette','courgettes','zucchinis'],'eggplant':['aubergine','aubergines','eggplants'],'tomato':['tomatoes'],'potato':['potatoes'],'onion':['onions'],'carrot':['carrots'],'lemon':['lemons'],'lime':['limes']}).flatMap(([k,v])=>[k,...v].map(x=>[x,k])));function norm(n){let x=String(n).toLowerCase().trim().replace(/\s+/g,' ');return Object.hasOwn(aliases,x)?aliases[x]:x}
const units={g:['g',1],gram:['g',1],grams:['g',1],kg:['g',1000],kilogram:['g',1000],kilograms:['g',1000],mg:['g',.001],ml:['ml',1],milliliter:['ml',1],milliliters:['ml',1],l:['ml',1000],liter:['ml',1000],liters:['ml',1000],each:['each',1],piece:['each',1],pieces:['each',1],tbsp:['tbsp',1],tablespoon:['tbsp',1],tablespoons:['tbsp',1],tsp:['tbsp',1/3],teaspoon:['tbsp',1/3],teaspoons:['tbsp',1/3],clove:['clove',1],cloves:['clove',1],slice:['slice',1],slices:['slice',1]};function unit(u){let x=String(u).trim().toLowerCase();return Object.hasOwn(units,x)?units[x]:[x,1]}
function key(n,u){return JSON.stringify([norm(n),unit(u)[0]])}
function base(q,u){return Number(q)*unit(u)[1]}
const qty=(n,u)=>S.pantry.filter(p=>key(p.n,p.u)===key(n,u)&&valid(p)).reduce((a,p)=>a+base(p.q,p.u),0)/unit(u)[1];const soon=r=>new Set(r.ing.filter(i=>S.pantry.some(p=>key(p.n,p.u)===key(i.n,i.u)&&p.q>0&&days(p.exp)>=0&&days(p.exp)<=3)).map(i=>key(i.n,i.u))).size;
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function refill(){deck=shuffle(recipes.filter(r=>(cuisine==='All cuisines'||r.cuisine===cuisine)&&r.time<=limit&&matchesCraving(r)).map(r=>r.id));if(mode==='Explore')deck.sort((a,b)=>Number(S.seen.includes(a))-Number(S.seen.includes(b)));if(mode==='Use Soon')deck=deck.filter(i=>soon(recipes[i])>0).sort((a,b)=>soon(recipes[b])-soon(recipes[a]));if(deck.length>1&&deck[0]===current)deck.push(deck.shift())}
function next(){if(!deck.length)refill();current=deck.shift()??null;if(current!==null&&!S.seen.includes(current))S.seen.push(current);save()}
function reset(){deck=[];history=[];next();render()}
function commitSwipe(like){if(current===null)return;let added=like&&!S.fav.includes(current);if(added)S.fav.push(current);history.push({id:current,added});next();render(false,true);if(like)msg('Saved to Favorites')}
function undo(){if(document.querySelector('#swipe')?.dataset.busy)return;let h=history.pop();if(!h)return msg('No swipes yet');if(current!==null)deck.unshift(current);current=h.id;if(h.added)S.fav=S.fav.filter(x=>x!==h.id);save();render()}
function opts(a,v){return a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}
function photoFailed(img){if(!img.dataset.retried){img.dataset.retried='1';img.referrerPolicy='no-referrer';img.src=img.dataset.url;return}img.hidden=true;img.parentElement.querySelector('.photo-fallback').hidden=false}
function amount(i,n,r){if(i.q===null)return null;if(i.scaling==='fixed')return i.base??i.q*n;if(i.scaling==='damped'||i.scaling==='sublinear')return i.base*Math.pow(n/r.baseServings,.75);return i.q*n}
function grocery(){let m=new Map();Object.entries(S.today).forEach(([id,n])=>recipes[id].ing.forEach(i=>{if(i.q===null)return;let k=key(i.n,i.u);if(!m.has(k))m.set(k,{n:norm(i.n),u:unit(i.u)[0],q:0,k});m.get(k).q+=base(amount(i,n,recipes[id]),i.u)}));return [...m.values()].map(i=>({...i,q:Math.ceil(Math.max(0,i.q-qty(i.n,i.u))*1000000)/1000000})).filter(i=>i.q>0.000001)}
function category(n){return /tomato|broccoli|garlic|basil|mushroom|cucumber|lemon|carrot|spinach|avocado|lime|onion|berries/.test(n)?'Produce':/salmon|chicken|pork/.test(n)?'Meat & seafood':/egg|yogurt|parmesan/.test(n)?'Dairy & eggs':'Pantry staples'}
function newId(){return globalThis.crypto?.randomUUID?.()||'p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function cook(id,n=S.today[id]){if(!n)return;let shortages=[];for(let i of recipes[id].ing){if(i.q===null)continue;let left=base(amount(i,n,recipes[id]),i.u);for(let p of S.pantry.filter(p=>key(p.n,p.u)===key(i.n,i.u)&&valid(p)).sort((a,b)=>days(a.exp)-days(b.exp))){let take=Math.min(left,base(p.q,p.u));p.q=Math.max(0,p.q-take/unit(p.u)[1]);left-=take;if(left<=1e-9)break}if(left>1e-6)shortages.push(i.n)}S.pantry=S.pantry.filter(p=>p.q>1e-9);if((S.today[id]||0)>n)S.today[id]-=n;else delete S.today[id];S.checks={};save();render();msg(shortages.length?'Pantry updated. Short on '+[...new Set(shortages)].join(', ')+'.':'Cooked. Pantry updated.')}
function edit(id){let p=S.pantry.find(p=>p.id===id);document.querySelector('#pn').value=p.n;document.querySelector('#pq').value=p.q;let us=document.querySelector('#pu');if(!Array.from(us.options).some(o=>o.value===p.u))us.add(new Option(p.u,p.u));us.value=p.u;document.querySelector('#pl').value=p.loc;document.querySelector('#pe').value=p.exp;document.querySelector('#pid').value=id;document.querySelector('#pn').focus()}
function add(e){e.preventDefault();let g=id=>document.querySelector('#'+id).value;let p={id:g('pid')||newId(),n:g('pn').trim(),q:+g('pq'),u:g('pu'),loc:g('pl'),exp:g('pe')};if(!p.n||p.q<=0)return;S.pantry=S.pantry.filter(x=>x.id!==p.id);S.pantry.push(p);dialog.close();S.checks={};save();render()}
function remove(id){dialog.close();S.pantry=S.pantry.filter(p=>p.id!==id);S.checks={};save();render()}
function copyList(){let t=grocery().map(i=>`${i.n}: ${i.q} ${i.u}`).join('\n');if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>msg('Copied.')).catch(()=>prompt('Copy grocery list',t));else prompt('Copy grocery list',t)}
let cooking=null,wakeLock=null,wakePending=false;
async function keepAwake(){if(!cooking||wakeLock||wakePending||document.hidden||!navigator.wakeLock)return;wakePending=true;try{const session=cooking;const lock=await navigator.wakeLock.request('screen');if(cooking!==session||document.hidden){await lock.release();return}wakeLock=lock;lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null})}catch{}finally{wakePending=false;}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)keepAwake()});
function exitCooking(redraw=true){cooking=null;if(wakeLock){const lock=wakeLock;wakeLock=null;lock.release().catch(()=>{})}if(redraw)render()}
function startCooking(){if(detail===null||!recipes[detail].steps.length)return;cooking={id:detail,n:serv,step:0};render();window.scrollTo(0,0);keepAwake()}
function moveCooking(d){if(!cooking)return;cooking.step=Math.max(0,Math.min(recipes[cooking.id].steps.length-1,cooking.step+d));render()}
function finishCooking(){if(!cooking)return;const {id,n,step}=cooking;if(step!==recipes[id].steps.length-1)return;exitCooking(false);detail=null;page='Today';cook(id,n)}

const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const icons={
 Discover:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z',
 Favorites:'M12 21 3.7 13C-2 6.7 6.5.1 12 6.1 17.5.1 26 6.7 20.3 13Z',

 Groceries:'M2 4h3l2.2 11a2 2 0 0 0 2 1.5H19a2 2 0 0 0 1.8-1.6L22 8H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 Pantry:'M5 3h14v4H5zM7 7c0 3-2 2-2 5v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7c0-3-2-2-2-5M5 12h14M5 17h14',
 Recipes:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 settings:'M9.5 2h5l.7 2.7L18 6.2l2.5-.5 2 4.1-2.1 1.8v1.8l1.8 1.7-2.3 4-2.5-.8-2.5 1.3-.6 2.4H9.7L9 19.6l-2.4-1.3-2.5.8-2.3-4 1.8-1.7v-2.3L1.8 9.4l2.3-4 2.6.8L9 4.7z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
 time:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6.5V12l3.5 2',
 energy:'M11 2c0 6-7 8-7 13a8 7 0 0 0 16 0c0-3-1.5-6-3-7 0 2-1 3-2 3 .5-3-1-6-4-9zM12 15c4 4 2 6 0 6s-4-2 0-6z',

 down:'M6 9l6 6 6-6',shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3',
 undo:'M4 10l5-5m-5 5 5 5M4 10h10a6 6 0 0 1 0 12h-3',close:'M5 5l14 14M19 5 5 19',plus:'M5 12h14M12 5v14',minus:'M5 12h14',ok:'M4 12l5 5L20 6',edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',back:'M15 5l-7 7 7 7',more:'M9 5l7 7-7 7'
}
icons.protein='M3 10v4m3-7v10m12-10v10m3-7v4M3 12h18'
function ic(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
function btn(k,label,fn,cl=''){return '<button class="icon '+cl+'" aria-label="'+label+'" title="'+label+'" onclick="'+fn+'">'+ic(k)+'</button>'}
const action=(t,fn,cl='primary')=>'<button class="'+cl+'" onclick="'+fn+'">'+t+'</button>'
function stats(r){return '<div class="stats"><span>'+ic('time')+r.time+' min</span><span>'+ic('energy')+r.cal+' kcal</span><span>'+ic('protein')+r.protein+' g protein</span></div>'}


const tabs=['Discover','Favorites','Groceries','Pantry','Recipes']
let previous='Discover', query='', timer
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
const empty=(title,label,fn)=>`<section class="panel pad"><p>${title}</p>${action(label,fn,'soft')}</section>`
function msg(text){
  clearTimeout(timer)
  $('#notice').textContent=text
  if(text)timer=setTimeout(()=>msg(''),text.length>45?6500:1700)
}
function go(p){
  exitCooking(false)
  if(p==='Settings')previous=page
  if(page!==p)query=''
  page=p;detail=null
  if(p==='Discover'&&mode==='Use Soon')return reset()
  render()
}
function openRecipe(id){
  exitCooking(false)
  detail=id;serv=S.today[id]||1;render()
}
function eat(id,n=1){
  S.today[id]=(S.today[id]||0)+n
  S.checks={};save();render(true);msg('Added to today’s meals')
}
function eatBtn(id,n=1){
  return S.today[id]?action(ic('ok')+'Added',"go('Today')",'soft'):action(ic('plus')+'Eat today',`eat(${id},${n})`)
}
function favorite(id){
  if(S.fav.includes(id))S.fav=S.fav.filter(i=>i!==id)
  else S.fav.push(id)
  save();render(true)
}
function heart(id){
  const saved=S.fav.includes(id)
  return btn('Favorites',saved?'Remove favorite':'Save favorite',`favorite(${id})`,saved?'green filled':'green')
}
function photo(r,thumb=false){
  const url=esc(r.image?.url||'')
  const fallback=`<div class="photo-fallback" ${url?'hidden':''}>${ic('Recipes')}
    ${thumb?'':url?`<a href="${url}" target="_blank" rel="noopener noreferrer">Open photo</a>`:`<span>${esc(r.cuisine)}</span>`}</div>`
  return `<div class="photo ${thumb?'thumb':'hero'}">${fallback}
    ${url?`<img draggable="false" alt="${thumb?'':esc(r.name)}" referrerpolicy="no-referrer" loading="${thumb?'lazy':'eager'}" data-url="${url}" onerror="photoFailed(this)" src="${url}">`:''}</div>`
}
function credit(r){
  const image=r.image
  if(!image?.url)return ''
  if(image.publisher)return `<p class="muted">Photo · <a href="${esc(image.source)}" target="_blank" rel="noopener noreferrer">${esc(image.publisher)}</a></p>`
  if(image.licenseUrl)return `<p class="muted"><a href="${esc(image.source)}" target="_blank" rel="noopener noreferrer">Photo</a> · ${esc(image.author)} · <a href="${esc(image.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(image.license)}</a></p>`
  return `<p class="muted"><a href="${esc(image.source||image.url)}" target="_blank" rel="noopener noreferrer">Photo</a> · ${esc(image.author||'Wikimedia Commons')} ${esc(image.license||'')}</p>`
}
const cravings={
  Savory:/cheese|pork|beef|chicken|soy sauce|mushroom|miso|lamb|bacon|stock|fish sauce/i,
  Creamy:/cream|yogurt|coconut milk|mascarpone|béchamel|ricotta/i,
  Spicy:/chilli|chili|jalapeño|harissa|cayenne|gochujang|sriracha/i,
  Fresh:/fresh|salad|cucumber|lime|mint|avocado/i,
  Sweet:/dessert|cake|cookie|chocolate|custard|sweet pastry|pudding|sorbet|ice cream|tiramisu|syrup/i
}
function matchesCraving(r){
  return craving==='Craving'||cravings[craving].test([r.name,r.desc,...r.ing.map(i=>i.n)].join(' '))
}
function pick(label,values,selected,fn,display){
  const modePicker=label==='Discovery mode'
  return `<label class="filter ${modePicker?'mode':selected===values[0]?'':'on'}">
    ${modePicker?ic('shuffle'):''}<span>${esc(display)}</span>${ic('down')}
    <select aria-label="${label}" onchange="${fn};reset()">${opts(values,selected)}</select></label>`
}
function filters(){
  const cuisines=['All cuisines',...new Set(recipes.map(r=>r.cuisine).sort())]
  return `<div class="filters">${pick('Cuisine',cuisines,cuisine,'cuisine=this.value',cuisine==='All cuisines'?'Cuisine':cuisine)}
    ${pick('Craving',['Craving',...Object.keys(cravings)],craving,'craving=this.value',craving)}
    ${pick('Time',['Any time','15 min','30 min','45 min'],limit===999?'Any time':limit+' min','limit=parseInt(this.value)||999',limit===999?'Time':limit+' min')}</div>`
}
function clearFilters(){mode='Random';cuisine='All cuisines';limit=999;craving='Craving';reset()}
function card(r){
  const el=document.createElement('article')
  el.className='card';el.dataset.id=r.id
  el.innerHTML=`${photo(r)}<div class="verdict"></div><div class="copy">
    <div class="kicker">${esc(r.cuisine)}</div><h2>${esc(r.name)}</h2>${stats(r)}
    <div class="row">${action(ic('Recipes')+'View recipe',`openRecipe(${r.id})`,'outline')}${eatBtn(r.id)}</div></div>`
  return el
}
// Peek at the queue without marking the upcoming dish seen. Promote that
// same DOM node after a swipe so the image remains on screen throughout.
function discover(promote){
  if(current===null){
    main.innerHTML=filters()+empty(mode==='Use Soon'?'No matches expiring soon':'No matches','Clear filters','clearFilters()')
    return
  }
  if(!deck.length)refill()
  const pending=promote&&$('.upcoming')
  const front=pending&&+pending.dataset.id===current?pending:card(recipes[current])
  front.remove()
  front.className='card';front.id='swipe';front.inert=false
  front.removeAttribute('aria-hidden');front.removeAttribute('style')
  main.innerHTML=filters()+`<div class="deck"></div>
    <div class="controls">${btn('undo','Undo','undo()')}${btn('close','Skip','act(false)')}${btn('Favorites','Favorite','act(true)','filled')}</div>`
  const stack=$('.deck')
  if(deck.length&&deck[0]!==current){
    const behind=card(recipes[deck[0]])
    behind.classList.add('upcoming');behind.inert=true;behind.setAttribute('aria-hidden','true')
    stack.append(behind)
  }
  stack.append(front);drag(front)
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function act(like){
  const front=$('#swipe')
  if(!front||front.dataset.busy)return
  front.dataset.busy='1'
  const under=$('.upcoming'),id=current,dir=like?1:-1
  if(under)under.style.transform='none'
  const fx=front.animate([{transform:front.style.transform||'none'},
    {transform:`translateX(${dir*(main.clientWidth+85)}px) rotate(${dir*15}deg)`}],
    {duration:reduced()?0:265,easing:'cubic-bezier(.3,.65,.48,1)',fill:'forwards'})
  fx.onfinish=()=>{
    if(front.isConnected&&current===id&&page==='Discover'&&detail===null)commitSwipe(like)
  }
}
function drag(front){
  let start=null
  const under=$('.upcoming'),badge=front.querySelector('.verdict')
  function restore(){
    start=null
    front.classList.remove('dragging')
    front.style.transform='none';badge.style.opacity=0
    if(under)under.style.transform=''
  }
  front.onpointerdown=e=>{
    if(e.button||!e.isPrimary||front.dataset.busy||e.target.closest('a,button'))return
    start={x:e.clientX,y:e.clientY,id:e.pointerId}
    front.setPointerCapture(e.pointerId);front.classList.add('dragging')
  }
  front.onpointermove=e=>{
    if(!start||start.id!==e.pointerId||front.dataset.busy)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>15)return restore()
    const t=Math.min(Math.abs(dx)/(main.clientWidth*.5),1)
    front.style.transform=`translateX(${dx}px) rotate(${reduced()?0:dx/18}deg)`
    if(under)under.style.transform=`translateY(${9*(1-t)}px) scale(${.95+.05*t})`
    badge.style.opacity=Math.min(1,Math.abs(dx)/85)
    badge.style.color=dx>0?'var(--green)':'var(--red)'
    badge.textContent=dx>0?'Favorite':'Skip'
  }
  front.onpointerup=e=>{
    if(!start||start.id!==e.pointerId)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    start=null
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy))act(dx>0)
    else if(Math.hypot(dx,dy)<6)openRecipe(current)
    else restore()
  }
  front.onpointercancel=front.onlostpointercapture=()=>{if(start)restore()}
}


function mini(r,extra=heart(r.id)){
  return `<div class="line"><button class="item" onclick="openRecipe(${r.id})">${photo(r,true)}
    <span>${esc(r.name)}<small>${esc(r.cuisine)} · ${r.time} min</small></span></button>${extra}</div>`
}
function list(rows){
  return rows.length?`<div class="panel">${rows.map(r=>mini(r,`<div class="mini-actions">${heart(r.id)}${btn(S.today[r.id]?'ok':'plus',S.today[r.id]?'View today’s meals':'Eat today',S.today[r.id]?"go('Today')":`eat(${r.id})`,'green')}</div>`)).join('')}</div>`:'<p class="pad">No matches</p>'
}
function results(){
  const s=query.trim().toLowerCase()
  return list(recipes.filter(r=>(r.name+' '+r.cuisine).toLowerCase().includes(s)))
}
function stepper(n,fn){
  return `<div class="stepper">${btn('minus','Fewer servings',fn+'-1)')}<span>${plural(n,'serving')}</span>${btn('plus','More servings',fn+'1)')}</div>`
}
function amountText(q,u){return q===null?esc(u):fmt(q)+(u==='each'?'':' '+esc(u))}
function changeServings(d){serv=Math.max(1,serv+d);render(true)}
function recipe(){
  const r=recipes[detail]
  return `<div class="detail">${photo(r)}</div><div class="kicker">${esc(r.cuisine)} · ${esc(r.difficulty||'easy')}</div>
    <h1>${esc(r.name)}</h1>${stats(r)}<p>${esc(r.desc)}</p>
    <h3>Ingredients</h3>${stepper(serv,'changeServings(')}
    <div class="row recipe-actions">${action('Start cooking','startCooking()','soft')}${eatBtn(r.id,serv)}</div>
    <div class="panel">${r.ing.map(i=>`<div class="line"><div class="grow">${cap(esc(i.n))}${i.note?`<small>${esc(i.note)}</small>`:''}</div><span class="qty">${amountText(amount(i,serv,r),i.u)}</span></div>`).join('')}</div>
    <h3>Method</h3><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <p class="muted">Refrigerate leftovers within 2 hours. Use within 3–4 days or freeze.</p>
    <p class="muted">Estimated nutrition per serving${r.source?` · ${r.fat} g fat · ${r.carbs} g carbs</p><p class="muted">Prep ${r.prep} min · Cook ${r.cook} min · <a href="https://theunitools.com/en/data" target="_blank" rel="noopener">UniTools</a> (CC BY-SA 4.0)`:' · Original recipe'}</p>${credit(r)}`
}
function cookingView(){
  const {id,n,step}=cooking,r=recipes[id],total=r.steps.length
  return `<div class="detail">${photo(r)}</div><h2>${esc(r.name)}</h2>
    <small>${plural(n,'serving')} · ${r.time} min</small>
    <h3>Step ${step+1} of ${total}</h3><progress max="${total}" value="${step+1}" aria-label="Cooking progress"></progress>
    <p class="cooking" aria-live="polite">${esc(r.steps[step])}</p>
    <div class="row">${step?action('Previous','moveCooking(-1)','outline'):''}${step===total-1?action('Finish cooking','finishCooking()'):action('Next','moveCooking(1)')}</div>
    <p class="muted">Check the recipe for adjusted quantities. Finishing updates your pantry.</p>`
}
function adjust(id,d){
  if(!d)delete S.today[id]
  else S.today[id]=Math.max(1,S.today[id]+d)
  S.checks={};save();render(true)
}
function meals(){
  const items=Object.entries(S.today)
  return (items.length?items.map(([id,n])=>`<div class="panel">
    ${mini(recipes[id],btn('close','Remove meal',`adjust(${id},0)`))}
    <div class="row pad meal-actions">${stepper(n,`adjust(${id},`)}${action('Cooked',`cook(${id})`)}</div></div>`).join('')+action(ic('Groceries')+'View groceries',"go('Groceries')",'soft full')
    :empty('No meals selected','Discover meals',"go('Discover')"))
}
function checkItem(index,yes){
  const item=grocery()[index]
  S.checks[item.k]=yes;save()
  $('#purchased').disabled=!grocery().some(i=>S.checks[i.k])
}
function transfer(){
  const items=grocery().filter(i=>S.checks[i.k])
  if(!items.length)return
  for(const i of items){
    const loc=category(i.n)==='Pantry staples'?'Pantry':'Fridge'
    const existing=S.pantry.find(p=>!p.exp&&p.loc===loc&&p.u===i.u&&norm(p.n)===i.n)
    if(existing)existing.q+=i.q
    else S.pantry.push({id:newId(),n:i.n,q:i.q,u:i.u,loc,exp:''})
  }
  S.checks={};save();go('Pantry');msg('Added to pantry')
}
function groceries(){
  const items=grocery(),count=Object.keys(S.today).length
  const link=action(`Today’s meals <span>${count}</span>${ic('more')}`,"go('Today')",'soft full today-link')
  if(!items.length)return link+(count?'<p class="pad">Your pantry covers these meals.</p>':empty('No groceries yet','Choose meals',"go('Discover')"))
  return link+['Produce','Meat & seafood','Dairy & eggs','Pantry staples'].map(c=>{
    const rows=items.map((i,j)=>category(i.n)===c?`<label class="check"><input type="checkbox" ${S.checks[i.k]?'checked':''} onchange="checkItem(${j},this.checked)">
      <span class="grow">${cap(esc(i.n))}</span><span class="qty">${amountText(i.q,i.u)}</span></label>`:'').join('')
    return rows?`<h3>${c}</h3><div class="panel">${rows}</div>`:''
  }).join('')+`<div class="row">${action('Copy list','copyList()','outline')}<button class="primary" id="purchased" ${items.some(i=>S.checks[i.k])?'':'disabled'} onclick="transfer()">Move to pantry</button></div>`
}
function pantryView(){
  const groups=[[],[],[]]
  for(const p of S.pantry.slice().sort((a,b)=>days(a.exp)-days(b.exp))){
    const n=days(p.exp),g=n<0?0:n<=3?1:2
    const due=!p.exp?'No date':n===0?'Today':n===1?'Tomorrow':new Date(p.exp+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
    groups[g].push(`<div class="line"><div class="grow"><strong>${cap(esc(p.n))}</strong><small>${amountText(p.q,p.u)} · ${esc(p.loc)}</small></div>
      <span class="${g===2?'muted':'red'}">${due}</span>${btn('edit','Edit ingredient',`editor(${S.pantry.indexOf(p)})`)}</div>`)
  }
  const matches=recipes.map(r=>({r,score:r.ing.filter(i=>i.q!==null&&i.q>0&&qty(i.n,i.u)>=i.q).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3)
  return (S.pantry.length?groups.map((rows,g)=>rows.length?`<h3>${['Past date','Use soon','In stock'][g]}</h3><div class="panel">${rows.join('')}</div>`:'').join('')+'<small>Dates are reminders. Past-date items are excluded.</small>':'<p class="pad">Your pantry is empty.</p>')+(matches.length?'<h3>Pantry matches</h3>'+list(matches.map(x=>x.r)):'')
}
function editor(index=-1){
  const p=S.pantry[index]
  dialog.innerHTML=`<form onsubmit="add(event)">
    <div class="bar"><h2 id="editor-title">${p?'Edit':'Add'} ingredient</h2>
    <button type="button" class="icon" aria-label="Cancel" onclick="dialog.close()">${ic('close')}</button></div>
    <input type="hidden" id="pid"><label>Ingredient<input id="pn" list="ingredients" required placeholder="Tomato"></label>
    <datalist id="ingredients">${opts([...new Set(recipes.flatMap(r=>r.ing.map(i=>i.n)))].sort(),'')}</datalist>
    <div class="row"><label>Quantity<input id="pq" type="number" min="0.000001" step="any" required></label>
    <label>Unit<select id="pu">${opts(['g','kg','mg','ml','l','each','tbsp','tsp','cup','clove','slice','pinch','sprig'],'g')}</select></label></div>
    <label>Storage<select id="pl">${opts(['Fridge','Freezer','Pantry'],'Fridge')}</select></label>
    <label>Expiry date (optional)<input id="pe" type="date"></label>
    <div class="row">${p?'<button type="button" class="danger" onclick="remove(document.getElementById(\'pid\').value)">Remove</button>':''}<button class="primary">Save</button></div></form>`
  dialog.showModal();if(p)edit(p.id)
}
function settings(){
  return `<section class="panel pad"><h2>MealPlan V2.1</h2><p>${recipes.length} recipes · 24 original · 501 from <a href="https://theunitools.com/en/data" target="_blank" rel="noopener">UniTools</a> (CC BY-SA 4.0).</p>
    <p class="muted">Photos retain their individual licenses. App by <a href="https://nicobeep.github.io/nicolecheng/" target="_blank" rel="author noopener noreferrer" style="color:inherit">Nicole Cheng</a>.</p></section>
    <section class="panel pad"><h2>Saved data</h2><p>Data stays in this browser. Today’s meals reset when you reopen the app on a new day.</p>
    ${action('Reset saved data','clearData()','danger full')}</section>`
}
function clearData(){if(confirm('Delete all saved MealPlan data in this browser?')){localStorage.removeItem('mealplan');location.reload()}}
function render(stay=false,promote=false){
  const scroll=main.scrollTop
  msg('')
  const active=page==='Today'?'Groceries':page
  $('nav').innerHTML=tabs.map(t=>`<button ${active===t?'aria-current="page"':''} onclick="go('${t}')">${ic(t)}${t}</button>`).join('')
  let heading=`<h1>${page==='Today'?'Today’s meals':page}</h1>`
  let actions=btn('settings','Settings',"go('Settings')")
  if(cooking){heading='<h1>Cooking</h1>';actions=action('Exit','exitCooking()','soft')}
  else if(detail!==null){heading=action(ic('back')+'Back','detail=null;render()','green');actions=heart(detail)}
  else if(page==='Discover')actions=pick('Discovery mode',['Random','Explore','Use Soon'],mode,'mode=this.value',mode==='Use Soon'?'Use soon':mode)+actions
  else if(page==='Settings')actions=action('Done','go(previous)','green')
  else if(page==='Pantry')actions=action(ic('plus')+'Add','editor()','soft')
  else if(page==='Today')actions=action('Done',"go('Groceries')",'green')
  $('header').innerHTML='<div class="brand">mealplan.</div><div class="screen-heading">'+heading+'<div class="row">'+actions+'</div></div>'
  if(cooking)main.innerHTML=cookingView()
  else if(detail!==null)main.innerHTML=recipe()
  else if(page==='Discover')discover(promote)
  else if(page==='Favorites')main.innerHTML=S.fav.length?list(S.fav.map(i=>recipes[i])):empty('No favorites yet','Discover meals',"go('Discover')")
  else if(page==='Today')main.innerHTML=meals()
  else if(page==='Groceries')main.innerHTML=groceries()
  else if(page==='Pantry')main.innerHTML=pantryView()
  else if(page==='Recipes')main.innerHTML=`<input type="search" placeholder="Search recipes or cuisines" aria-label="Search recipes" value="${esc(query)}" oninput="query=this.value;document.getElementById('results').innerHTML=results()"><div id="results">${results()}</div>`
  else main.innerHTML=settings()
  main.scrollTop=stay?scroll:0
}
next();render()

