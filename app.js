'use strict';
const $=s=>document.querySelector(s);
const {match,parse,missing,items,models,initial,empty,meals,travel,owners,fmt,ppl,price}=Picker;
const {get,packMap,fitMap,lookup,groups,pin,slot}=Picker;
const icons={
  heart:'M20 5c-2-2-5-2-8 1C9 3 6 3 4 5c-2.7 2.7-2 6.7.5 9.2L12 21l7.5-6.8C22 11.7 22.7 7.7 20 5Z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.3 2.7Q12 12 12 14M12 17h.01',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  spark:'M10 3c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9ZM19 2v6m-3-3h6M20 16v4m-2-2h4',
  x:'M6 6l12 12M6 18 18 6',plus:'M5 12h14M12 5v14',down:'m6 9 6 6 6-6',
  n:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M17 14a5 5 0 0 1 5 5v1',
  money:'M20 9V7H5a2 2 0 0 1 0-4h13v4M3 5v13a2 2 0 0 0 2 2h15v-4M22 11h-5a2.5 2.5 0 1 0 0 5h5ZM17 13.5h.02',
  car:'M3 17h18v-6l-2-1-2-5H7l-2 5-2 1zM5 10h14M5 17v2H3v-2m16 0v2h2v-2M6 14h2m8 0h2',
  country:'m2 11 10-9 10 9M5 9v12h14V9M10 21v-8h4v8',
  walk:'M15 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 0 1 15 4ZM5 13l1-4 5-2 5 5h3m-7-5-2 7 5 3 1 5m-6-8-2 5-4 2',
  food:'M12 2c1 6-8 7-8 13a8 8 0 1 0 16 0c0-4-1-6-3-8 0 3-1 4-2 4 1-4-1-7-3-9ZM12 14c-1 2-3 3-3 5a3 3 0 1 0 6 0c0-2-1-3-3-5Z',
  compare:'M4 20V10m5 10V4m6 16V7m5 13V13',
  check:'m4 12 5 5L20 6',link:'M14 4h6v6m0-6L10 14M10 5H4v15h15v-6',
  leaf:'M4 20l11-11M6 18C-2 7 13 6 20 3c1 10-2 19-14 15Z',
  star:'m12 2 3 6.6 7 .9-5 5 .9 7-5.9-3.4-5.9 3.4.9-7-5-5 7-.9Z',
  share:'M9 15l6-6M11 6l1-1a5 5 0 1 1 7 7l-2 2M7 10l-2 2a5 5 0 1 0 7 7l1-1',
  own:'M3 5h18l-2 8H5ZM8 13l-3 8m11-8 3 8M7 17h10M7 8v1m4-1v1m4-1v1',
  table:'M2 5h20v4H2zM5 9v11M19 9v11'
};
function icon(k,cl=''){return '<svg class="ico '+cl+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));
const button=(act,label,value='',cls='outline')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-val="'+value+'">'+label+'</button>';
const query=$('#query'), dialog=$('#dialog'),modal=$('#modal');
let first=true;
const pantry=Groceries.attach({
  getTrip:()=>state,
  changeGuests:n=>{first=false;state={...state,n};status='';render();updateLink()},
  copy,setCook,paintCook
});
let state={...initial}, result, selected, status='',waiting=false, timer, back=null;
const presets=[
  {...initial,n:2,money:15000,food:'meat'},
  {...initial,n:10,trip:'country',money:32000},
  {...initial,n:6,money:10000},
  {...initial,n:6,trip:'country',money:35000,food:'meat',steel:true,lid:true}
];
const choices={n:[2,4,6,8,10,12],money:[15000,20000,25000,30000,40000,Infinity],trip:Object.keys(travel),food:Object.keys(meals),own:['s','d','p','other','unknown','new'],table:[true,false]};
const questions={n:'Сколько вас будет?',money:'Сколько готовы потратить на снаряжение?',trip:'Как доберётесь до места?',food:'Что будете готовить?',own:'Какой мангал у вас уже есть?',table:'Добавить навесные столики?'};
const tips={n:'По числу гостей подберу размер жаровни и количество шампуров.',money:'Укажите сумму на весь комплект, без продуктов и угля.',trip:'Для пешего маршрута важен вес. Если мангал уже на месте, его можно исключить из подбора.',food:'Для шашлыка нужны шампуры, а для стейков, рыбы и овощей подойдёт решётка.',own:'Подберём только аксессуары. Стоимость мангала в расчёт не входит.',table:'Два столика крепятся по бокам мангала. На них можно поставить посуду и разложить продукты.'};
const defaults={n:'Сколько человек?',money:'Бюджет',trip:'Куда едем?',food:'Что готовим?'};
function label(key,v){
  if(v==null)return defaults[key];
  return {n:()=>ppl(v),money:()=>price(v),trip:()=>travel[v],food:()=>meals[v],own:()=>owners[v],table:()=>v?'Со столиками':'Без столиков'}[key]();
}
function desc(s,short=false){
  if(s.cook)s={...s,food:Cooking.menu(s.cook)||s.food};
  const words=['n','trip','food','money',...(s.own!=='new'?['own']:[]),...(s.table?['table']:[])].filter(k=>s[k]!=null).map(k=>label(k,s[k]));
  if(s.own==='unknown')words[words.indexOf(owners.unknown)]='Мангал уже есть';
  if(s.own==='other')words[words.indexOf(owners.other)]='Мангал есть, модель не указана';
  if(s.onlyExtras)words.push('Только дополнения');
  if(s.haveSk)words.push('Свои шампуры');
  if(s.haveGrid)words.push('Своя решётка');
  if(s.steel)words.push(s.own==='new'?'Нержавейка':'Аксессуары из нержавейки');
  if(s.lid)words.push('С крышкой');
  if(s.series&&s.own==='new')words.push('«'+models[['s','d','p'].indexOf(s.series)].name+'»');
  if(short)for(const id of s.pins||[])words.push(get(id).name);
  return words.map((a,i)=>i&&!short?a[0].toLowerCase()+a.slice(1):a).join(short?' · ':', ');
}
function encode(s){
  const base=[s.n,s.money===Infinity?'any':s.money,s.trip,s.food,s.own,+s.table];
  if(s.steel||s.lid||s.series||s.pins?.length||s.haveSk||s.haveGrid||s.onlyExtras)base.push(+!!s.steel,+!!s.lid,s.series||'',(s.pins||[]).join('.'));
  if(s.haveSk||s.haveGrid||s.onlyExtras)base.push(+!!s.haveSk,+!!s.haveGrid,+!!s.onlyExtras);
  return base.join('~')+(s.cook?'!'+Cooking.encode(s.cook):'')
}
function decode(k){
  if(typeof k!=='string')return;
  const [key,weights]=k.split('!');
  const cook=weights?Cooking.decode(weights):null;
  if(weights&&!cook)return;
  const [n,b,trip,food,own,t,steel='0',lid='0',series='',ids='',sk='0',grid='0',extras='0']=key.split('~');
  if(!/^[1-9]\d{0,2}$/.test(n)||!(/^\d{1,12}$/.test(b)||b==='any')||!choices.trip.includes(trip)||!choices.food.includes(food)||!choices.own.includes(own)||![t,steel,lid,sk,grid,extras].every(x=>['0','1'].includes(x)))return;
  const pins=ids?ids.split('.').map(Number):[];
  if(!['','s','d','p'].includes(series)||pins.some(id=>!get(id))||new Set(pins.map(slot)).size!==pins.length)return;
  return Picker.normalize({...(cook?{cook}:{}),n:+n,money:b==='any'?Infinity:+b,trip,food,own,table:t==='1',steel:steel==='1',lid:lid==='1',series,pins,haveSk:sk==='1',haveGrid:grid==='1',onlyExtras:extras==='1'});
}
function readFav(){try{const arr=JSON.parse(localStorage.getItem('picnic-favs')||'[]');return arr.filter(x=>decode(x.s)&&[0,1,2].includes(x.i)).slice(0,40)}catch{return []}}
let favs=readFav();
const has=(i)=>favs.some(a=>a.s===encode(state)&&a.i===i);
function mark(){ $('#num').hidden=!favs.length;$('#num').textContent=favs.length }
function toast(msg){const t=$('#toast');t.hidden=false;t.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>{t.hidden=true},2600)}
function show(title,body,wide=false){
  modal.innerHTML='<div class="head"><h2 id="modalTitle">'+title+'</h2><button type="button" aria-label="Закрыть" data-act="close">'+icon('x')+'</button></div>'+body;
  dialog.classList.toggle('wide',wide);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0; modal.querySelector('button').focus({preventScroll:true});
}
function updateLink(){
  if(!/^https?:$/.test(location.protocol))return;
  const hash=state.n&&state.money!=null&&state.trip&&state.food?'#trip='+encode(state):'';
  try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function change(s,notice='',reset=false,children){
  first=s===initial;
  const before=state;
  state=Picker.normalize(s);status=notice;dialog.close();query.value='';
  if(state.cook){
    if(['cold','pot'].includes(state.food)||state.onlyExtras)delete state.cook;
    else if(before.own!==state.own&&!reset)state.cook={...state.cook,pick:0};
  }
  render();pantry.refresh(reset,children);
  if(reset&&first){try{history.replaceState(null,'',location.pathname+location.search)}catch{}}
  else updateLink();
}
function ownerOptions(){
  return '<div class="options models">'+choices.own.slice(0,4).map((v,j)=>button('set',j<3?models[j].name+' · '+models[j].len+' × 30 см':owners[v],'own-'+j,state.own===v?'selected':'')).join('')+'</div>';
}
function mode(){
  const mine=state.own!=='new';
  const selector=mine?'<button type="button" class="chip modelChip" data-act="edit" data-val="own">'+icon('own')+(state.own==='other'?'Другая модель':state.own==='unknown'?'Выбрать модель':owners[state.own].slice(5))+icon('down')+'</button>':'';
  return '<div class="segments">'+['Нужен мангал','Мангал уже есть'].map((l,i)=>'<button type="button" data-act="mode" data-val="'+i+'" aria-pressed="'+(!!i===mine)+'">'+(!!i===mine?icon('check'):'')+l+'</button>').join('')+'</div>'+selector;
}
function chip(k){return button('edit',icon(k==='trip'?(state.trip||'car'):k)+label(k,k==='food'&&state.cook?Cooking.menu(state.cook)||state.food:state[k])+icon('down'),k,'chip')}
function options(k){
  if(k==='own')return ownerOptions();
  return '<div class="options">'+choices[k].map((v,j)=>button('set',label(k,v),k+'-'+j,state[k]===v?'selected':'')).join('')+'</div>';
}
function custom(k){
  if(!['n','money'].includes(k))return '';
  return '<form class="custom" data-key="'+k+'"><label>'+(k==='n'?'Число человек':'Сумма в рублях')+'<input autocomplete="off" type="number" step="1" min="'+(k==='n'?1:0)+'" max="'+(k==='n'?999:999999999)+'" required inputmode="numeric" value="'+(Number.isFinite(state[k])?state[k]:'')+'"></label><button class="go">Применить</button></form>';
}
function itemPhoto(p,decorative=false){return '<img loading="lazy" src="items/'+p.id+'.jpg" alt="'+(decorative?'':p.name)+'">'}
function visuals(x){
  if(x.count>1&&!x.own){
    const tiles={4:0,6:0,0:1,1:1,5:2,2:2,15:3,34:3,26:4,44:4,31:5,70:5,56:5,73:5};
    const thumb=p=>{
      const i=tiles[p.id];
      return i==null?itemPhoto(p,true):'<span class="photo p'+i+'" style="--x:'+(i%3)*50+'%;--y:'+(i>2?100:0)+'%"></span>';
    };
    const grills=Array.from({length:x.count},()=>thumb(x.parts[0].item)).join('');
    return '<div class="multiPhotos" aria-hidden="true"><div class="pair units'+x.count+'">'+grills+'</div>'+
      (x.parts.length>1?'<div class="toolsPhoto">'+x.parts.slice(1,4).map(r=>thumb(r.item)).join('')+'</div>':'')+'</div>';
  }
  if(x.model.steel||x.parts.slice(0,3).some(y=>![4,0,5,15,34,26,44,31,70].includes(y.item.id))){
    return '<div class="objects realItems" aria-hidden="true">'+x.parts.slice(0,3).map(({item})=>itemPhoto(item,true)).join('')+'</div>';
  }
  const pos={4:0,6:0,0:1,1:1,5:2,2:2,15:3,34:3,26:4,44:4,31:5,70:5,56:5,73:5};
  return '<div class="objects" aria-hidden="true">'+x.parts.slice(0,3).map(({item},j)=>{
    const i=pos[item.id];
    return i==null?itemPhoto(item):'<span class="photo p'+i+(j?' extra':' main')+'" style="--x:'+(i%3)*50+'%;--y:'+(i>2?100:0)+'%"></span>';
  }).join('')+'</div>';
}
function setCook(c){
  first=false;
  state={...state};
  if(c)state.cook=c;else delete state.cook;
  status='';render();updateLink();
}
function cookingSummary(x){
  const c=state.cook||Cooking.defaults,m=x.model;
  const count=x.count||1;
  const part=id=>x.parts.filter(r=>slot(r.item.id)===slot(id)).reduce((n,r)=>n+r.q,0);
  const a=x.timing||Cooking.timing(m,1,c,
    state.haveSk&&['meat','mix'].includes(state.food)?m.cap:part(m.sk)*6,
    state.haveGrid&&['grill','mix'].includes(state.food)?1:part(m.grid));
  if(!a.slots&&!a.racks)return '';
  const rate=n=>Cooking.num(Math.round(n/100)/10||Math.round(n)/1000)+' кг/ч';
  const skewCount=part(m.sk)*6;
  const lines=[];
  if(a.slots)lines.push('<div><span>Мясо · '+a.slots+' '+(a.slots%100>=11&&a.slots%100<=14?'шампуров':a.slots%10===1?'шампур':a.slots%10>=2&&a.slots%10<=4?'шампура':'шампуров')+' за раз</span><strong>'+rate(a.meatRate)+'</strong><small>'+Cooking.kg(a.meatLoad)+' за '+c.cycle+' мин</small></div>');
  if(a.racks)lines.push('<div><span>Овощи · '+a.racks+(a.racks===1?' решётка':' решётки')+' за раз</span><strong>'+rate(a.vegRate)+'</strong><small>'+Cooking.kg(a.vegLoad)+' за '+c.vegCycle+' мин</small></div>');
  const batch=(n,t)=>n+' × '+t+' мин';
  const cycles=[a.meatRounds?'мясо '+batch(a.meatRounds,c.cycle):'',a.vegRounds?'овощи '+batch(a.vegRounds,c.vegCycle):''].filter(Boolean).join(', ');
  return '<div class="cookMetrics">'+(x.timing?'<div class="duration"><span>'+Cooking.units(count)+' · '+Cooking.kg(c.meat+c.veg)+'</span><strong>≈ '+Cooking.time(a.minutes)+'</strong></div><p class="small">'+(a.overlap?'По отдельности':'По заходам')+' · '+cycles+'</p>'+(a.overlap?'<p class="parallel">Мясо и овощи можно жарить параллельно. Экономия '+Cooking.time(a.overlap)+'.</p>':''):'')+
    '<div class="rateGrid">'+lines.join('')+'</div><p class="small">'+
    (x.timing?'В среднем для вашего объёма ≈ '+rate(a.average)+'. ':'')+
    (x.timing&&skewCount>a.slots?'В комплекте '+skewCount+' шампуров, одновременно используем '+a.slots+'. ':'')+
    (x.timing&&skewCount&&skewCount<m.cap*count?'Учитываем все шампуры в комплекте ('+skewCount+' шт.). ':'')+
    'Расчёт для готовых углей.'+(state.haveSk||state.haveGrid?' Считаем, что своих принадлежностей хватает для загрузки.':'')+'</p>'+
    (x.timing?button('toPlans','К сравнению мангалов','','plainAction'):button('startPlan','Рассчитать время для этой модели',x.index*4+1,'plainAction'))+'</div>';
}
function paintCook(){
  const target=$('#cookBoard'),c=state.cook;
  if(!target||!c||!result)return;
  const options=result.offers||[],cur=result.sets[0],owned=state.own!=='new';
  if(!options.length){
    target.innerHTML='<div class="planNotice">'+(result.need?questions[result.need]:result.reason||'Измените условия поездки.')+
      ' '+button('seePlan','К условиям','','plainAction')+'</div>';
    return;
  }
  const time=Cooking.time,units=Cooking.units;
  const rows=[...new Map(options.map(x=>[x.index,x.model])).values()];
  const slow=Math.max(...options.map(x=>x.timing.minutes));
  const cell=(m,n)=>{
    const x=options.find(o=>o.count===n&&o.index===m.index);
    if(!x)return '<div class="noUnit">Нет в наличии</div>';
    const active=x===cur,tag=!x.inBudget?'Сверх бюджета':!x.inTime?'Не успеем':active?'Выбрано':c.goal?'Успеваем':'';
    const title=(owned?'Есть ':'')+units(n)+' «'+m.name+'» · '+time(x.timing.minutes)+' · '+fmt(x.total);
    return '<button type="button" class="planCell'+(!x.inBudget||!x.inTime?' warn':'')+'" data-act="planPick" data-val="'+x.key+'" aria-label="'+title+'" aria-pressed="'+active+'">'+
      '<span><strong>'+time(x.timing.minutes)+'</strong><small>'+tag+'</small></span><i><b style="width:'+Math.max(3,x.timing.minutes/slow*100)+'%"></b></i><span>'+(!x.total?'Всё есть':fmt(x.total))+'</span></button>';
  };
  function table(n){
    return '<div class="planGrid"><div class="planLabels"><span>Модель</span><span>'+units(n)+'</span><span>'+units(n+1)+'</span></div>'+
      rows.map(m=>'<div class="planLine"><div><strong>'+m.name+'</strong><small>'+m.len+' × 30 см · до '+m.cap+' шамп.</small></div>'+cell(m,n)+cell(m,n+1)+'</div>').join('')+'</div>';
  }
  const expanded=target.querySelector('details')?.open||cur?.count>2;
  const more=options.some(x=>x.count>2)?'<details class="moreUnits" '+(expanded?'open':'')+'><summary>Сравнить 3 и 4 мангала</summary>'+table(3)+'</details>':'';
  const advise=cur?'<div class="planDecision"><div><strong>'+units(cur.count)+' «'+cur.model.name+'» · ≈ '+time(cur.timing.minutes)+'</strong><p>'+
    (owned?'К покупке только аксессуары. ':'')+(cur.inTime?(!c.pick&&c.goal?'Успеваем в срок с минимальными затратами. ':!c.pick?'Самый доступный вариант. ':result.switched?'Вариант на замену. ':'Вы выбрали этот вариант. '):'Дольше желаемого на '+time(cur.timing.minutes-c.goal)+'. ')+
    (cur.total?fmt(cur.total):'Всё есть')+'</p></div>'+button('seePlan','Состав комплекта','','go')+'</div>':'<p class="planNotice">'+result.reason+'</p>';
  const timely=options.filter(x=>x.inTime&&(!owned||x.count===1)).sort((a,b)=>a.total-b.total)[0];
  const budgetLine=c.goal&&!cur?.inTime&&!owned&&timely&&!timely.inBudget?'<p class="planNotice">Чтобы успеть за '+time(c.goal)+', нужен бюджет от '+fmt(timely.total)+'.</p>':'';
  target.innerHTML='<div class="planHead"><strong>'+(owned?'Сколько своих мангалов используете?':'Сравните варианты')+'</strong>'+
    button('edit',price(state.money)+icon('down'),'money','outline')+'</div>'+
    '<p class="small">'+(owned?'Укажите только те мангалы, которые у вас есть. Цены показаны за недостающие принадлежности.':'Нажмите на время, чтобы увидеть состав и цену комплекта. Более короткая полоска означает более быструю жарку.')+'</p>'+
    table(1)+more+budgetLine+(result.switched?'<p class="planNotice">Выбранный вариант не проходит по бюджету или наличию. Показываем доступную замену.</p>':'')+advise+(c.pick?button('planAuto','Вернуть автоматический подбор','','plainAction'):'');
}
function pickPlan(x){
  if(!x)return;
  if(!x.inBudget){
    show('Комплект дороже вашего бюджета','<p class="summary">'+Cooking.units(x.count)+' «'+x.model.name+'» · '+fmt(x.total)+' · ≈ '+Cooking.time(x.timing.minutes)+'</p><p>Разница составляет '+fmt(x.total-state.money)+'.</p><div class="actions">'+button('close','Назад')+button('planRaise','Поднять бюджет до '+fmt(x.total),x.key,'go')+'</div>');
    return;
  }
  setCook({...state.cook,pick:x.key});
  $('#results').scrollIntoView({block:'start'});
}
function detail(x){
  const m=x.model;
  if(x.timing)return (x.own?'Для модели «'+m.name+'» покупаем только аксессуары. ':'')+
    'Жаровня '+m.len+' × 30 см вмещает до '+m.cap+' шампуров.'+(x.own?'':' Вес одного мангала '+m.w+' кг.');
  if(x.own)return 'Мангал «'+m.name+'» у вас уже есть. В сумму входят только аксессуары.'+
    (x.parts.some(z=>z.item.id===m.grid)?' Решётка под размер жаровни '+m.len+' × 30 см.':'')+
    (x.batches>1&&!state.onlyExtras&&['mix','meat'].includes(state.food)?' За раз помещается до '+m.cap+' шампуров. На всю компанию придётся жарить в несколько заходов.':'');
  if(m.steel)return 'Модель из нержавеющей стали. Жаровня '+m.len+' × 30 см вмещает до '+m.cap+' шампуров. Сам мангал весит '+m.w+' кг.';
  return [
    'Самый лёгкий из трёх мангалов, весит '+m.w+' кг. В сложенном виде его толщина всего 4 см.',
    'Съёмный колосник упрощает уборку золы после готовки. Мангал весит '+m.w+' кг.',
    'На жаровне длиной 70 см помещается до 13 шампуров за один раз. Вес мангала '+m.w+' кг.'
  ][x.index];
}
function parts(x){
  if(x.own||x.timing)return x.lines.map(({item,q})=>button('product','<span>'+item.name+(q>1?'<small>'+q+' × '+fmt(item.price)+'</small>':'')+'</span><b>'+fmt(item.price*q)+'</b>'+icon('link','link'),item.id,'row receipt')).join('');
  return x.parts.map(({item,q,included})=>button('product',icon('check','check')+(q>1?q+' уп. × ':'')+item.name+icon('link','link'),item.stock?item.id:(included??item.id),'row')).join('')
}
function card(x,j){
  const m=x.model, on=has(x.index);
  let badge=result.sets.length===1?'Подходит вам':!j?'Выгоднее':x.index===1?'Проще чистить':'Вместительнее';
  if(x.own)badge='Только аксессуары';
  else if(x.timing)badge=Cooking.units(x.count);
  return '<article class="card"><div class="stage"><div class="badge">'+icon(j?'star':'leaf')+badge+'</div><button class="fav '+(on?'on':'')+'" aria-pressed="'+on+'" aria-label="'+(on?'Убрать из избранного':'В избранное')+' '+m.name+'" data-act="fav" data-val="'+x.index+'">'+icon('heart')+'</button>'+visuals(x)+'</div><div class="inner">'+(x.own?'<h3>Что докупить</h3>':'<div class="meta"><h3>«'+m.name+'»</h3><span class="cost">'+fmt(x.total)+'</span></div>')+'<p>'+detail(x)+'</p>'+cookingSummary(x)+'<div class="contents">'+parts(x)+'</div>'+(x.own?'<div class="sum"><span>За аксессуары</span><strong>'+fmt(x.total)+'</strong></div>':'')+(x.saved?'<div class="fine">'+icon('check')+'Набором на '+fmt(x.saved)+' дешевле, чем по отдельности</div>':'')+'<div class="actions">'+button('details','Подробнее',j)+button('select','Выбрать',j,'go')+'</div></div></article>'
}
function examples(){
  if(state.own!=='new'||state.cook)return '';
  return '<div class="helpbox"><h3>Другие примеры подбора</h3><div class="scenarios">'+['Вдвоём до 15 000 ₽','На дачу вдесятером','Бюджет 10 000 ₽','Нержавейка с крышкой'].map((l,i)=>button('preset',l,i)).join('')+button('clear','Новый подбор')+'</div></div>';
}
function render(){
  result=Cooking.match(state);
  paintCook();
  const {need,sets,reason,next,min}=result;
  waiting=!!need;mark();
  query.placeholder=need?questions[need]:first?'Например, нас шестеро, едем на дачу…':'Что изменить? Например, «теперь нас шестеро»';
  fitQuery();
  $('#mode').innerHTML=mode();
  $('#chips').innerHTML=['n','trip','food','money'].map(chip).join('')+'<button type="button" class="chip add" aria-label="Дополнительные условия" title="Дополнительные условия" data-act="more">'+icon('plus')+'</button>';
  let html=status?'<div class="notice">'+status+'</div>':'';
  if(state.cook&&result.complete&&sets[0]){
    html+='<div class="ask"><h2>Всё нужное уже есть</h2><p>Для модели «'+sets[0].model.name+'» ничего докупать не нужно.</p>'+cookingSummary(sets[0])+button('share','Скопировать ссылку')+'</div>';
  }else if(need){
    html+='<div class="ask">'+icon('spark')+'<h2>'+questions[need]+'</h2><p>'+tips[need]+'</p>'+options(need)+custom(need)+'</div>';
  }else if(!sets.length){
    const cold=state.food==='cold',done=result.complete||cold;
    const heading=state.cook&&!Cooking.menu(state.cook)?'Пока нечего жарить':result.complete&&state.onlyExtras?'Что докупить?':cold?'Можно обойтись без мангала':result.complete?'Всё нужное уже есть':state.own==='other'?'Уточните размер жаровни':min?'Не хватает '+fmt(min-state.money):'Пока нет подходящего комплекта';
    const adjust=min?button('raise','Поднять бюджет до '+fmt(min),min):'';
    const choose=state.own==='new'?button('mode','У меня есть мангал',1):button('edit','Уточнить модель','own');
    html+='<div class="ask">'+icon('spark')+'<h2>'+heading+'</h2><p>'+reason+'</p><div class="options">'+(state.cook?button('toPlans','К расчёту времени'):!cold&&state.n>13?button('startPlan','Подобрать по весу продуктов'):'')+adjust+(done?button('calc','Рассчитать продукты'):choose)+button('edit','Изменить условия','all')+(done?'':button('manager','Спросить менеджера'))+'</div></div>';
  }else{
    html+='<div class="title"><h2>'+(sets[0].own?'Аксессуары для вашего мангала':state.cook?'Выбранный комплект':sets.length===1?'Подходящий комплект':'Комплекты для вас')+'</h2><div class="tools">'+'<button data-act="share" aria-label="Скопировать ссылку" class="outline share">'+icon('share')+'Ссылка</button>'+(sets.length===2?button('compare',icon('compare')+'Сравнить'):'')+'</div></div>';
    if(sets.length===1&&next)html+='<div class="notice">Другой подходящий комплект стоит '+fmt(next)+'. '+button('raise','Поднять бюджет до '+fmt(next),next,'')+'</div>';
    if(state.food==='pot'&&!state.onlyExtras)html+='<div class="notice">В комплект входит плита с отверстием 29 см. Казан вы привозите с собой.</div>';
    html+='<div class="cards">'+sets.map(card).join('')+'</div>';

  }
  $('#results').innerHTML=(need?'':refinements())+html+examples();
}

function edit(k){
  if(k==='all'){
    show('Условия поездки','<div class="options">'+['n','trip','food','money','own','table'].map(key=>button('edit',label(key,state[key])+icon('down'),key)).join('')+'</div>'+button('clear','Начать заново','','go'));
  }else show(questions[k],'<p class="hint">'+tips[k]+'</p>'+options(k)+custom(k));
}
function external(p){return '<a href="'+p.url+'" target="_blank" rel="noopener noreferrer">Открыть на сайте KOLUNDROV</a>'}
function line({item:p,q=1}){
  return button('product',itemPhoto(p,true)+'<span>'+p.name+'<small>'+(p.stock?(q>1?q+' × '+fmt(p.price):'Есть в наличии'):'Нет в наличии')+'</small></span><b>'+fmt(p.price*q)+'</b>',p.id,'line')
}

let filters={word:'',group:'all',stock:false,sort:'default'};
function fillCatalog(){
  const {word,group,stock,sort}=filters;
  const rows=lookup(word,group,stock,sort);
  $('#found').textContent='Найдено '+rows.length+' из '+items.length;
  $('#catList').innerHTML=rows.length?rows.map(item=>line({item})).join(''):'<div class="blank">По этим условиям ничего нет. '+button('resetCat','Сбросить фильтры')+'</div>';
  $('#catList').scrollTop=0;
}
function openCatalog(reset=true){
  if(reset)filters={word:'',group:'all',stock:false,sort:'default'};
  const select=(key,choices,aria)=>'<select class="filterInput" id="'+key+'" aria-label="'+aria+'">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'" '+(filters[key]===v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  show('Каталог для пикника','<div class="catTools"><label class="findWrap"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><input id="catQuery" type="search" maxlength="100" placeholder="Складень или решётка 30 × 44" aria-label="Поиск по каталогу" autocomplete="off"></label>'+select('group',groups,'Группа товаров')+select('sort',{default:'По умолчанию',low:'Сначала дешевле',high:'Сначала дороже'},'Сортировка')+'</div><div class="catInfo"><span id="found" role="status"></span><label><input id="inStock" type="checkbox" '+(filters.stock?'checked':'')+'>В наличии</label></div><div class="catalog" id="catList"></div><div class="catFoot small">Цены из каталога KOLUNDROV. Количество на складе условное.</div>',true);
  $('#catQuery').value=filters.word;
  fillCatalog();
}
dialog.addEventListener('input',e=>{
  if(!$('#catList'))return;
  filters={word:$('#catQuery').value,group:$('#group').value,sort:$('#sort').value,stock:$('#inStock').checked};
  fillCatalog();
});
function product(id){
  const item=get(id), pkg=packMap.get(id), model=pkg?.model;
  const uses=fitMap.get(id);
  const fixed=(state.pins||[]).includes(id);
  const blocked=Picker.blocked(state,id);
  const canPick=!blocked&&item.stock&&(!uses||uses.length);
  let help='';
  if(model){
    help='Жаровня '+model.len+' × 30 см, до '+model.cap+' шампуров. '+(model.steel?'Мангал из нержавеющей стали. ':'')+
      (pkg.contents.length?'В наборе '+pkg.contents.map(i=>get(i).name).join(', ')+'.':'Чехол и кочерга входят в комплект.');
  }else if(uses?.length){
    help='Совместимость по каталогу<br>'+uses.map(i=>'«'+models[i].name+'»').join(', ')+'.';
    if([21,37].includes(id))help+=' Казан приобретается отдельно.';
  }else if(uses)help='Для стационарного мангала «Ферзь». Модель доступна только под заказ.';
  else if(item.stock)help='Дополнительный товар. Добавьте его к поездке, чтобы учесть стоимость в каждом варианте.';
  else help='Этот товар пока недоступен. В комплекты он не попадёт.';
  if(blocked)help=blocked;
  const action=fixed?button('unpin','Убрать из подбора',id,'go'):canPick?button('pin',pkg?'Собрать с этой моделью':'Добавить в подбор',id,'go'):'';
  show(item.name,'<div class="product">'+itemPhoto(item)+'<div><span class="small">'+(item.stock?'В наличии в демо · '+item.stock+' шт.':'Нет в наличии')+'</span><h3>'+fmt(item.price)+'</h3><p>'+help+'</p>'+external(item)+'</div></div><div class="actions">'+(back?button('back','Назад'):'')+action+'</div>');
}
function refinements(){
  const additions=[];
  if(state.onlyExtras)additions.push(button('allGear','Только дополнения'+icon('x'),'','picked'));
  if(state.series&&state.own==='new')additions.push(button('seriesOff','«'+models[['s','d','p'].indexOf(state.series)].name+'»'+icon('x'),'','picked'));
  for(const id of state.pins||[])additions.push(button('unpin',get(id).name+icon('x'),id,'picked'));
  const dish=state.cook?Cooking.menu(state.cook):state.food;
  const keys=state.food==='cold'||state.own==='other'?[]:[
    ...(!state.onlyExtras&&(['mix','meat'].includes(dish)||state.haveSk)?['haveSk']:[]),
    ...(!state.onlyExtras&&(['mix','grill'].includes(dish)||state.haveGrid)?['haveGrid']:[]),
    ...(state.own==='new'||state.lid||state.table||state.food==='pot'||state.steel?['steel']:[]),'lid','table'];
  return '<div class="refine"><div class="refButtons">'+keys.map(key=>{
    const text={steel:'Нержавейка',lid:'Крышка',table:'Столики',haveSk:'Свои шампуры',haveGrid:'Своя решётка'}[key];
    return '<button class="toggle" type="button" aria-pressed="'+!!state[key]+'" data-act="toggle" data-val="'+key+'">'+icon(state[key]?'check':key.startsWith('have')?'own':'plus')+text+'</button>'
  }).join('')+button('catalog',icon('grid')+'Каталог · '+items.length,'','catalogLink')+'</div>'+(additions.length?'<div class="pinned">'+additions.join('')+button('clearPins','Снять выбор','','removeAll')+'</div>':'')+'</div>';
}
function comparison(){
  const [a,b]=result.sets;
  const row=(name,fn)=>'<div class="compare"><span>'+name+'</span>'+[a,b].map(x=>'<span>'+fn(x)+'</span>').join('')+'</div>';
  show('Чем отличаются комплекты','<p class="summary">С мангалом «'+a.model.name+'» вы сэкономите '+fmt(b.total-a.total)+'. '+(b.index===1?'У «Дипломата» есть съёмный колосник. Его удобно вынимать вместе с золой.':'У второй модели жаровня длиннее на 26 см.')+'</p>'+
    row('Мангал',x=>'<strong>'+x.model.name+'</strong>')+row('Размер жаровни',x=>x.model.len+' × 30 см')+row('Вес мангала',x=>x.model.w+' кг')+row('Материал',x=>x.model.steel?'Нержавейка':'Сталь с эмалью')+row('Шампуров за раз',x=>'До '+x.model.cap)+row('Колосник',x=>x.index?'Съёмный':'Нет')+
    (!state.haveSk&&['meat','mix'].includes(state.food)?row('Шампуры',x=>Math.ceil(state.n/6)*6+' шт. по '+(x.parts.some(z=>z.item.id===34)?60:45)+' см'):'')+
    (!state.haveGrid&&['grill','mix'].includes(state.food)?row('Решётка',x=>'30 × '+x.model.len+' см'):'')+
    (state.food==='pot'?row('Плита',()=> 'Под казан 29 см'):'')+
    (state.lid?row('Крышка',()=> 'В комплекте'):'')+(state.table?row('Столики',()=> '2 шт.'):'')+
    row('Итого',x=>fmt(x.total))+
    '<div class="actions">'+[a,b].map((x,i)=>button('select','Выбрать «'+x.model.name+'»',i,'go')).join('')+'</div>',true)
}
function bill(x){
  if(!x)return '<p class="summary">'+desc(state,true)+'</p><p>'+result.reason+'</p>';
  return '<p class="summary">'+desc(state,true)+'</p>'+(x.timing?cookingSummary(x):'')+x.lines.map(line).join('')+'<div class="sum"><span>Итого</span><strong>'+fmt(x.total)+'</strong></div>'+(x.saved?'<div class="fine">Экономия с готовым набором '+fmt(x.saved)+'</div>':'');
}
function details(j){
  const x=result.sets[j];selected=x;
  show(x.own?'Только аксессуары':'Комплект «'+x.model.name+'»',bill(x)+'<p class="small">'+(x.own?'Мангал у вас уже есть. ':'Чехол и кочерга идут с мангалом. ')+(x.ready?'В цене уже учтена комплектация заводского набора. ':'')+(state.food==='pot'?'Понадобится свой казан. ':'')+'Продукты, уголь и доставку в сумму не включали.</p><div class="actions">'+button('edit',state.table?'Убрать столики':'Добавить столики','table')+button('select','Выбрать',j,'go')+'</div>');
}
function requestManager(x){
  selected=x;
  show(x?'Ваш выбор':'Вопрос менеджеру',bill(x)+'<p class="small">Можно подготовить сообщение менеджеру. Это демо, отправки в магазин нет.</p><label class="consent"><input type="checkbox" id="agree">Разрешаю передать менеджеру условия поездки'+(x?' и состав комплекта':'')+'.</label><div class="actions">'+button('close','Вернуться')+'<button class="go" data-act="prepare" id="prepare" disabled>Подготовить сообщение</button></div>')
}
function prepare(){
  if(!$('#agree')?.checked)return;
  const x=selected;
  const message='Здравствуйте! '+(state.own!=='new'?'Мангал у меня уже есть. '+(x?'Хочу уточнить наличие и цену аксессуаров.':'Помогите подобрать аксессуары.'):x?'Хочу уточнить наличие и цену комплекта.':'Помогите подобрать комплект для выезда.')+'\n\n'+desc(state,true)+'\n\n'+(x?x.lines.map(({item,q})=>item.name+(q>1?' × '+q:'')+' · '+fmt(item.price*q)+'\n'+item.url).join('\n')+'\n\nИтого '+fmt(x.total):result.reason);
  show('Сообщение для менеджера','<p class="hint">Проверьте текст. Вы можете скопировать его и отправить самостоятельно.</p><textarea id="message" rows="9" aria-label="Сообщение"></textarea><div class="actions">'+button('close','К подбору')+button('copy','Скопировать','','go')+'</div>');
  $('#message').value=message;
}
async function copy(txt,btn,notice='Ссылка на подбор скопирована'){
  try{
    await navigator.clipboard.writeText(txt);
    if(dialog.open)btn.textContent='Скопировано';else toast(notice);
  }catch{
    if(!dialog.open||!$('#message'))show(btn.id==='copyFood'?'Список покупок':'Ссылка на подбор','<textarea id="message" rows="7" readonly aria-label="Текст для копирования"></textarea>');
    const ta=$('#message');ta.value=txt;ta.focus();ta.select();
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    if(!copied)ta.insertAdjacentHTML('beforebegin','<p>Скопируйте выделенный текст.</p>');
    else if(btn.isConnected)btn.textContent='Скопировано';
  }
}
function saved(){
  const list=favs.map((r,j)=>{
    const s=decode(r.s),x=Cooking.match(s).sets.find(x=>x.index===r.i);
    if(!x)return '';
    return '<div class="line"><div>'+(x.own?'Аксессуары для модели ':'')+(x.timing?Cooking.units(x.count)+' · ':'')+'«'+x.model.name+'» · '+fmt(x.total)+'<small>'+desc(s,true)+'</small></div>'+button('load','Открыть',j,'go')+'<button data-act="remove" data-val="'+j+'" aria-label="Удалить из избранного">'+icon('x')+'</button></div>';
  }).join('');
  show('Избранное',list?'<p class="hint">Комплекты хранятся в этом браузере.</p>'+list:'<p>Здесь появятся комплекты, которые вы отметите сердечком.</p>'+button('close','К подбору','','go'));
}
function saveFav(){
  try{localStorage.setItem('picnic-favs',JSON.stringify(favs))}catch{toast('Избранное доступно до закрытия страницы')}
  mark()
}
function about(){
  show('Как работает подбор','<p>Напишите, сколько вас, куда поедете, что будете готовить и сколько готовы потратить. Можно менять по одному условию. Попробуйте написать «А если нас десять?» или «У нас уже есть Складень».</p><p>Если мангал есть, выберите свою модель и отметьте, какие принадлежности уже куплены. Для шашлыка считаем по шампуру на человека в пределах вместимости мангала. Для овощей и рыбы подбираем решётку по размеру жаровни. Сравниваем цены готового набора и отдельных товаров. Из подходящих вариантов показываем два самых доступных с разными мангалами.</p><p>В каталоге '+items.length+' товаров. Чтобы взять конкретный набор или добавить аксессуар, откройте его карточку. Товары под заказ в подбор не попадут.</p><p>Калькулятор продуктов включается отдельно. Меняйте порции, укажите свои цены и скопируйте список покупок. Включите подбор по весу, чтобы сравнить время готовки. Ссылка и избранное сохраняют выбранное снаряжение и параметры жарки. Список покупок и настройки алкоголя остаются у вас.</p><p>В этом демо текст разбирается по ключевым словам. Условия можно уточнить кнопками. Подбор работает в браузере без подключения к ИИ и CRM.</p><p class="small">Независимая демонстрация для KOLUNDROV. Это не магазин. Названия, цены и фото в карточках взяты из <a href="https://kolundrov.ru/catalog/" target="_blank" rel="noopener noreferrer">открытого каталога производителя</a>. Иллюстрации комплектов примерные. Остатки тестовые. Перед покупкой проверьте цены и наличие в магазине.</p>'+button('close','Понятно','','go'));
}
function act(b){
  const a=b.dataset.act,v=b.dataset.val,i=Number(v);
  if(a==='close')dialog.close();
  if(a==='startPlan'){dialog.close();pantry.start(i||0)}
  if(a==='toPlans'){dialog.close();($('.cookPane')||$('#pantry')).scrollIntoView({block:'start'})}
  if(a==='planPick')pickPlan(result.offers.find(x=>x.key===i));
  if(a==='planRaise'){
    const x=result.offers.find(x=>x.key===i);
    if(x){change({...state,money:x.total,cook:{...state.cook,pick:x.key}});$('#results').scrollIntoView({block:'start'})}
  }
  if(a==='planAuto')setCook({...state.cook,pick:0});
  if(a==='seePlan')$('#results').scrollIntoView({block:'start'});
  if(a==='home'){change(initial,'',true);window.scrollTo(0,0)}
  if(a==='pick'){query.focus();query.select()}
  if(a==='about')about();
  if(a==='catalog'||a==='resetCat')openCatalog();
  if(a==='pin'||a==='unpin'){
    change(pin(state,i,a==='unpin'));
    $('#results').scrollIntoView({block:'start',behavior:'smooth'});
  }
  if(a==='allGear')change({...state,onlyExtras:false});
  if(a==='seriesOff')change({...state,series:null});
  if(a==='clearPins')change({...state,pins:[],series:null});
  if(a==='toggle'){
    const s={...draft(),[v]:!state[v]};
    if(v==='steel')s.pins=(s.pins||[]).filter(n=>!packMap.has(n));
    if(v==='table'&&!s.table)s.pins=(s.pins||[]).filter(n=>slot(n)!==slot(31));
    if(v==='lid'&&!s.lid)s.pins=(s.pins||[]).filter(n=>slot(n)!==slot(46));
    change(s)
  }
  if(a==='saved')saved();
  if(a==='compare')comparison();
  if(a==='more')edit('all');
  if(a==='calc'){if($('#pantry').hidden)$('#calcSwitch').click();else $('#pantry').scrollIntoView()}
  if(a==='mode'){
    let s=draft();
    if(i===1){
      change({...s,own:s.own==='new'?'unknown':s.own});
      edit('own');
    }else change({...s,own:'new'});
  }
  if(a==='edit')edit(v);
  if(a==='clear'){
    if(b.classList.contains('clear')&&query.value){query.value='';fitQuery()}
    else change(empty(),'',true);
    query.focus();
  }
  if(a==='preset'){change({...presets[i],own:state.own,haveSk:state.haveSk,haveGrid:state.haveGrid});$('#request').scrollIntoView({block:'start',behavior:'smooth'})}
  if(a==='raise')change({...state,money:i});
  if(a==='set'){
    const [key,j]=v.split('-');
    const s={...draft(),[key]:choices[key][+j]};
    if(key==='food'){
      delete s.onlyExtras;
      if(s.cook)s.cook={...s.cook,fixed:false,pick:0};
    }
    if(key==='table'&&!s.table)s.pins=(s.pins||[]).filter(n=>slot(n)!==slot(31));
    change(s);
  }
  if(a==='details')details(i);
  if(a==='manager')requestManager(null);
  if(a==='select')requestManager(result.sets[i]);
  if(a==='prepare')prepare();
  if(a==='product'){
    const old=modal.innerHTML,wide=dialog.classList.contains('wide'),top=dialog.scrollTop,checked=$('#agree')?.checked;
    back=$('#catList')?((y)=>()=>{openCatalog(false);$('#catList').scrollTop=y})($('#catList').scrollTop):dialog.open?()=>{modal.innerHTML=old;dialog.classList.toggle('wide',wide);dialog.scrollTop=top;if($('#agree'))$('#agree').checked=!!checked;}:null;
    product(i)
  }
  if(a==='back'&&back)back();
  if(a==='share'){
    const url=new URL(location.href);
    url.hash='trip='+encode(state);copy(url.href,b);
  }
  if(a==='copy')copy($('#message').value,b);
  if(a==='fav'){
    const was=has(i),s=encode(state);
    favs=was?favs.filter(x=>x.s!==s||x.i!==i):[{s,i},...favs].slice(0,40);
    saveFav();render();toast(was?'Убрали из избранного':'Комплект в избранном')
  }
  if(a==='remove'){favs.splice(i,1);saveFav();saved()}
  if(a==='load'){const r=favs[i];change(decode(r.s),'',true);const j=result.sets.findIndex(x=>x.index===r.i);if(j>=0)details(j)}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(b)act(b);
  if(e.target===dialog)dialog.close();
});
dialog.addEventListener('change',e=>{if(e.target.id==='agree')$('#prepare').disabled=!e.target.checked});
function parseQuery(){
  const input=query.value.trim();
  const weighted=Cooking.parseWeight(input);
  if(weighted){
    const next=parse(weighted.remaining,state);
    const s=next.state;
    if(s.food!=='cold'&&s.food!=='pot'&&!s.onlyExtras){
      s.cook=weighted.cook;
      s.food=Cooking.menu(s.cook)||s.food||'mix';
      s.n=s.n||initial.n;
      s.trip=s.trip||initial.trip;
      if(s.money==null)s.money=Infinity;
      next.understood=true;
    }
    return next;
  }
  const follow=/^(а |теперь|добав|убери|увелич|сделай|поменяй|давай|без |есть |у нас |у меня |бюджет|мангал|не нужен|нам не нужен|свой |свои |своя )/i.test(input);
  const next=parse(input,first&&!follow?empty():state);
  if(next.state.cook&&next.state.food!==state.food)next.state.cook={...next.state.cook,fixed:false,pick:0};
  return next;
}
function draft(){
  if(!query.value.trim())return state;
  const next=parseQuery();
  if(next.children!=null)pantry.refresh(false,next.children);
  return next.understood?next.state:state;
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.classList.contains('custom')){
    const k=e.target.dataset.key;
    change({...draft(),[k]:+e.target.querySelector('input').value});return;
  }
  const input=query.value.trim();
  if(input){
    const next=parseQuery();
    if(next.understood)change(next.state,'',/^(заново|новый подбор|сброс)/i.test(input),next.children);
    else change(state,'Не удалось разобрать запрос. Выберите условия кнопками или напишите, например, «нас будет шестеро».');
  }
  first=false;
  (state.cook&&$('.cookPane')||$('#results')).scrollIntoView({behavior:'smooth',block:'start'});
});
function fitQuery(){
  const clear=$('.clear');
  clear.title=query.value?'Очистить текст':'Начать новый подбор';
  clear.setAttribute('aria-label',clear.title);
  query.style.height='auto';
  query.style.height=Math.min(query.scrollHeight,88)+'px';
}
query.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#request').requestSubmit()}});
query.addEventListener('input',fitQuery);
window.addEventListener('resize',fitQuery);
query.addEventListener('focus',()=>query.select());
function fromLink(){
  const s=decode(location.hash.split('#trip=')[1]);
  state=s||{...initial};first=!s;status='';query.value='';dialog.close();
  render();pantry.refresh(true);
}
window.addEventListener('hashchange',fromLink);
fromLink();
