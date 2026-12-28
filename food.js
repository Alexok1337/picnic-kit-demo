'use strict';
const Groceries=(()=>{
  const people=n=>(typeof module==='undefined'?Picker:require('./engine.js')).ppl(n);
  const rows=[
    ['meat','Мясо до жарки',300],['snacks','Закуски',100],['veg','Овощи',200],
    ['cuts','Сырная и мясная нарезка',80],['soft','Вода и безалкогольные напитки',1000],['alcohol','Алкоголь',0]
  ];
  const clamp=(n,max)=>Math.min(max,Math.max(0,Math.floor(+n||0)));
  const number=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:4});
  const money=k=>number(k/100)+' ₽';
  function plan(trip,prefs={}){
    const n=clamp(trip.n,999), kids=clamp(prefs.kids,n), adults=n-kids;
    const drinkers=prefs.enabled?clamp(prefs.drinkers,adults):0;
    const pct=clamp(prefs.pct??50,100);
    const lines=rows.map(([key,name,portion],i)=>{
      const spirit=key==='alcohol',liquid=i>3,unit=liquid?'л':'кг';
      const defaultPortion=key==='meat'&&['grill','cold'].includes(trip.food)?0:portion;
      const each=clamp(prefs[key]??defaultPortion,10000);
      const hundredths=spirit?drinkers*100:liquid?n*100:adults*100+kids*pct;
      const fixed=trip.cook?.fixed&&(key==='meat'||key==='veg');
      const value=(fixed?trip.cook[key]:Math.round(each*hundredths/100))/1000;
      const price=clamp(prefs['price_'+key],1000000);
      const amount=number(value>=1||!value?value:Math.round(value*1000))+' '+(value>=1||!value?unit:liquid?'мл':'г');
      return {key,name,liquid,unit,each,value,price,amount,cost:Math.round(price*value*100)};
    });
    const shopping=lines.filter(x=>x.value>0),priced=shopping.filter(x=>x.price);
    const subtotal=priced.reduce((sum,row)=>sum+row.cost,0);
    const total=priced.length?(priced.length===shopping.length?'Всего за продукты и напитки':'По указанным ценам ('+priced.length+' из '+shopping.length+')')+' '+money(subtotal):'';
    const list=['Список на пикник · '+people(n),...shopping.map(x=>x.name+' · '+x.amount+(x.price?' · '+money(x.cost):'')),total].filter(Boolean).join('\n');
    return {n,kids,adults,pct,drinkers,lines,shopping,subtotal,total,list};
  }

  function attach({getTrip,changeGuests,copy,setCook,paintCook}){
    const box=document.querySelector('#pantry'),toggle=document.querySelector('#calcSwitch');
    let prefs={},suspended=null;
    const field=(key,label,value,max,min=0)=>'<input type="number" step="1" inputmode="numeric" id="f_'+key+'" data-field="'+key+'" min="'+min+'" max="'+max+'" aria-label="'+label+'" value="'+value+'" placeholder="0">';
    const find=key=>box.querySelector('#f_'+key);
    function controls(c,trip){
      const disabled=['cold','pot'].includes(trip.food)||trip.onlyExtras;
      if(disabled)return '<div class="cookHint">Подбор по весу доступен для шашлыка и овощей на решётке. '+button('edit','Изменить меню','food')+'</div>';
      if(!c)return '<button type="button" class="cookInvite" id="startCook">'+icon('own')+'<span><strong>Подобрать мангалы по продуктам</strong><small>Сравнить время и цену для одного или нескольких мангалов</small></span>'+icon('plus')+'</button>';
      const input=(key,title,max,min,dec=false)=>'<label>'+title+'<input '+(dec?'type="text" inputmode="decimal" maxlength="8"':'type="number" step="1" inputmode="numeric"')+' min="'+min+'" max="'+max+'" aria-label="'+title+'" data-cook="'+key+'" value="'+(dec?String(c[key]/1000).replace('.',','):c[key])+'"></label>';
      return '<section class="cookPane" aria-label="Подбор по весу"><div class="panTitle"><h3>Сколько времени займёт жарка?</h3><button type="button" id="stopCook" class="plainAction">Отключить подбор по весу</button></div>'+
        '<div class="cookTabs"><button type="button" id="autoWeight" aria-pressed="'+!c.fixed+'">По порциям</button><button type="button" id="manualWeight" aria-pressed="'+c.fixed+'">Ввести общий вес</button><button type="button" class="plainAction" id="tryCook">Пример на 20 кг мяса</button></div>'+
        '<div class="measure">'+input('meat','Мясо, кг',9990,0,true)+input('veg','Овощи на гриле, кг',9990,0,true)+input('goal','Время на жарку, мин',1440,0)+'</div>'+
        '<p class="small" id="weightNote"></p><p class="errorCook" id="cookError" role="alert" hidden></p>'+
        '<details class="assumptions"><summary>Как считаем время и загрузку</summary>'+
        '<div class="measure">'+input('load','На шампур, г',2000,1)+input('cycle','Заход мяса, мин',240,1)+input('grate','На решётку 44 × 30 см, г',10000,1)+input('vegCycle','Заход овощей, мин',240,1)+'</div>'+
        '<p class="small">Все мангалы работают одновременно. Сначала распределяем мясо, а как только освобождается жаровня, кладём на неё овощи. Для большой решётки увеличиваем загрузку пропорционально площади. Даже неполный заход занимает целый цикл. Скорость в кг/ч рассчитана при полной загрузке.</p>'+
        '<p class="small">Это примерные параметры для сравнения комплектов. Фактическое время зависит от жара, размера кусков и пауз между партиями. Измените значения под свои условия.</p></details>'+
        '<div id="cookBoard" aria-live="polite"></div></section>';
    }
    const hotWeights=()=>{
      const trip=getTrip(),p=plan({...trip,cook:null},prefs);
      return {meat:Math.round(p.lines[0].value*1000),veg:trip.food==='meat'?0:Math.round(p.lines[2].value*1000)};
    };
    function setupCook(){
      const on=(id,fn)=>{const b=box.querySelector('#'+id);if(b)b.onclick=fn};
      const apply=c=>{setCook(c);sync()};
      on('startCook',()=>apply({...Cooking.defaults,...hotWeights()}));
      on('stopCook',()=>apply(null));
      on('tryCook',()=>apply({...Cooking.defaults,meat:20000,fixed:true,goal:60}));
      on('autoWeight',()=>apply({...getTrip().cook,...hotWeights(),fixed:false}));
      on('manualWeight',()=>apply({...getTrip().cook,fixed:true}));
    }
    function editCook(el,finish){
      const c=getTrip().cook,k=el.dataset.cook;
      const weight=['meat','veg'].includes(k);
      const raw=el.value.trim().replace(',','.');
      const [min,max]=Cooking.ranges[k],value=weight?Math.round(Number(raw)*1000):Number(raw);
      const valid=(weight?/^(?:\d{1,4}(?:\.\d{0,3})?|\.\d{1,3})$/:/^\d+$/).test(raw)&&value>=min&&value<=max;
      const err=box.querySelector('#cookError');
      if(!valid&&!finish){
        err.hidden=false;err.textContent=weight?'Введите вес от 0 до 9 990 кг, до трёх знаков после запятой.':'Допустимы целые числа от '+min+' до '+max+'.';
        el.setAttribute('aria-invalid','true');box.querySelector('#cookBoard').hidden=true;return;
      }
      err.hidden=true;el.removeAttribute('aria-invalid');box.querySelector('#cookBoard').hidden=false;
      const next=valid?value:(!raw&&!min?0:c[k]);
      if(finish)el.value=weight?String(next/1000).replace('.',','):next;
      if(next!==c[k]||weight&&!c.fixed){
        setCook({...c,[k]:next,fixed:c.fixed||weight});
        update();
      }
    }
    function updateCook(){
      let c=getTrip().cook;
      if(!c||!box.querySelector('#cookBoard'))return;
      if(!c.fixed){
        const w=hotWeights();
        if(w.meat!==c.meat||w.veg!==c.veg){c={...c,...w};setCook(c)}
      }
      for(const k of ['meat','veg']){
        const el=box.querySelector('[data-cook="'+k+'"]');
        if(el!==document.activeElement)el.value=String(c[k]/1000).replace('.',',');
        const field=find(k);
        field.disabled=c.fixed;field.parentElement.hidden=c.fixed;
        field.parentElement.nextElementSibling.hidden=!c.fixed;
      }
      box.querySelector('#autoWeight').setAttribute('aria-pressed',String(!c.fixed));
      box.querySelector('#manualWeight').setAttribute('aria-pressed',String(c.fixed));
      const avg=Math.round((c.meat+c.veg)/getTrip().n);
      box.querySelector('#weightNote').textContent=(c.fixed?'На гостя в среднем '+(avg>=1000?Cooking.kg(avg):avg+' г')+' до жарки. Общий вес фиксирован. ':'Вес зависит от порций и числа гостей. ')+'Укажите 0, если время не ограничено. Розжиг и подготовка не входят в расчёт.';
      paintCook();
    }
    const row=r=>{
      const unit=r.liquid?'мл':'г';
      return '<div class="foodRow"><strong>'+r.name+'</strong><label>'+field(r.key,r.name+' на человека, '+unit,r.each,10000)+'<span>'+unit+'</span></label><span class="fixedNote" hidden>Общий вес</span><label>'+field('price_'+r.key,r.name+', цена за '+r.unit,r.price||'',1000000)+'<span>₽/'+r.unit+'</span></label><div class="qty" id="qty_'+r.key+'"></div></div>';
    };
    function sync(){
      const trip=getTrip();
      const p=plan(trip,prefs);
      prefs.kids=p.kids;
      prefs.drinkers=p.drinkers;
      if(box.hidden)return;
      if(!p.n){
        box.innerHTML='<div class="pan"><h2>Продукты и напитки</h2><p>Сначала укажите, сколько вас будет.</p><button class="go" data-act="edit" data-val="n">Указать число гостей</button></div>';
        return;
      }
      box.innerHTML='<div class="pan"><div class="panTitle"><h2>Продукты и напитки</h2><button class="outline" type="button" id="offCalc">Выключить</button></div>'+
        '<div class="people"><label>Всего гостей '+field('n','Всего гостей',p.n,999,1)+'</label><label>Из них детей '+field('kids','Из них детей',p.kids,p.n)+'</label><label id="kidPortion">Детская порция, % '+field('pct','Детская порция еды в процентах',p.pct,100)+'</label><span id="guests"></span></div>'+
        controls(trip.cook,trip)+'<details class="foodDetails" '+(!trip.cook?'open':'')+'><summary>Список покупок и порции</summary>'+
        '<p class="small">Порции указаны для примера на один пикник. Меняйте их на свой вкус. Поставьте 0, чтобы убрать продукт из списка. Воду и напитки считаем поровну для всех.</p>'+
        '<div class="foodRow colNames"><span>Что взять</span><span>На взрослого</span><span>Цена, если знаете</span><span>На всех</span></div>'+
        p.lines.slice(0,5).map(row).join('')+
        '<label class="alcToggle"><input type="checkbox" id="includeAlcohol" '+(prefs.enabled?'checked':'')+'>Учесть алкоголь для взрослых</label>'+
        '<div id="adultOnly"><label class="alcCount">Сколько взрослых будут пить '+field('drinkers','Сколько взрослых будут пить',p.drinkers,p.adults)+'</label>'+row(p.lines[5])+'<p class="small" id="alcHint">Укажите число взрослых и объём на каждого в миллилитрах.</p></div>'+
        '<div class="panBottom"><div aria-live="polite"><strong id="foodSum"></strong><p class="small">Продукты считаются отдельно. В бюджет на снаряжение и в сообщение магазину они не входят.</p></div><button class="go" type="button" id="copyFood">Скопировать список</button></div></details></div>';
      setupCook();
      box.querySelector('#offCalc').onclick=()=>toggle.click();
      box.querySelector('#copyFood').onclick=e=>copy(plan(getTrip(),prefs).list,e.currentTarget,'Список покупок скопирован');
      box.querySelector('#includeAlcohol').onchange=e=>{
        prefs.enabled=e.target.checked;
        if(!prefs.enabled){prefs.drinkers=0;prefs.alcohol=0}
        update();
      };
      update();
    }
    function update(){
      updateCook();
      const p=plan(getTrip(),prefs);
      const guests=box.querySelector('#guests');
      guests.textContent='Взрослых '+p.adults;
      box.querySelector('#kidPortion').hidden=!p.kids;
      const check=box.querySelector('#includeAlcohol');
      if(!p.adults){prefs.enabled=false;check.checked=false}
      check.disabled=!p.adults;
      box.querySelector('#adultOnly').hidden=!prefs.enabled;
      box.querySelector('#alcHint').hidden=!!(p.drinkers&&p.lines[5].value);
      for(const [key,max] of [['kids',p.n],['drinkers',p.adults]]){
        const el=find(key);el.max=max;prefs[key]=p[key];
        if(el!==document.activeElement||+el.value>max)el.value=p[key];
      }
      if(!prefs.enabled){find('alcohol').value=prefs.alcohol=0;find('price_alcohol').value='';delete prefs.price_alcohol}
      for(const r of p.lines){
        box.querySelector('#qty_'+r.key).innerHTML=r.amount+(r.price&&r.value?'<small>'+money(r.cost)+'</small>':'');
      }
      box.querySelector('#foodSum').textContent=p.total||(p.shopping.length?'Укажите цены, чтобы узнать сумму':'Список пока пуст');
      box.querySelector('#copyFood').disabled=!p.shopping.length;
    }
    box.addEventListener('input',e=>{
      const el=e.target,k=el.dataset.field;
      if(el.dataset.cook){editCook(el,false);return}
      if(!k)return;
      const value=clamp(el.value,Number(el.max));
      if(el.value!==''&&+el.value!==value)el.value=value;
      if(k==='n'){
        if(!value){el.setCustomValidity('Укажите число гостей от 1 до 999');box.querySelector('#copyFood').disabled=true;return}
        el.setCustomValidity('');
        changeGuests(value);
      }else prefs[k]=value;
      update();
    });
    box.addEventListener('change',e=>{
      const el=e.target,k=el.dataset.field;
      if(el.dataset.cook){editCook(el,true);return}
      if(k==='n'){el.value=getTrip().n;el.setCustomValidity('');update()}
      else if(k&&!el.value&&!k.startsWith('price_'))el.value=0;
    });
    toggle.onclick=()=>{
      box.hidden=!box.hidden;
      if(box.hidden&&getTrip().cook){
        const {food,own,cook}=getTrip();
        suspended={food,own,cook};setCook(null);
      }else if(!box.hidden&&suspended){
        const {food,own,onlyExtras}=getTrip();
        if(!onlyExtras&&food===suspended.food&&own===suspended.own)setCook(suspended.cook);
        suspended=null;
      }
      toggle.setAttribute('aria-checked',String(!box.hidden));
      sync();
      (box.hidden?toggle:box).scrollIntoView({block:box.hidden?'nearest':'start'});
    };
    return {
      start(pick=0){
        suspended=null;
        if(box.hidden)toggle.click();
        if(box.querySelector('#startCook')){
          setCook({...Cooking.defaults,...hotWeights(),pick});sync();
        }
        (box.querySelector('.cookPane')||box).scrollIntoView({block:'start'});
      },
      refresh(reset,children){
        if(reset){prefs={};suspended=null;box.hidden=true;toggle.setAttribute('aria-checked','false')}
        if(getTrip().cook){box.hidden=false;toggle.setAttribute('aria-checked','true')}
        if(children!=null)prefs.kids=children;
        sync();
      }
    };
  }
  return {plan,attach};
})();
if(typeof module!=='undefined')module.exports=Groceries;
