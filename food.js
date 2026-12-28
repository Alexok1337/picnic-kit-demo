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
      const value=Math.round(each*hundredths/100)/1000;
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

  function attach({getTrip,changeGuests,copy}){
    const box=document.querySelector('#pantry'),toggle=document.querySelector('#calcSwitch');
    let prefs={};
    const field=(key,label,value,max,min=0)=>'<input type="number" step="1" inputmode="numeric" id="f_'+key+'" data-field="'+key+'" min="'+min+'" max="'+max+'" aria-label="'+label+'" value="'+value+'" placeholder="0">';
    const find=key=>box.querySelector('#f_'+key);
    const row=r=>{
      const unit=r.liquid?'мл':'г';
      return '<div class="foodRow"><strong>'+r.name+'</strong><label>'+field(r.key,r.name+' на человека, '+unit,r.each,10000)+'<span>'+unit+'</span></label><label>'+field('price_'+r.key,r.name+', цена за '+r.unit,r.price||'',1000000)+'<span>₽/'+r.unit+'</span></label><div class="qty" id="qty_'+r.key+'"></div></div>';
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
        '<p class="small">Порции указаны для примера на один пикник. Меняйте их на свой вкус. Поставьте 0, чтобы убрать продукт из списка. Воду и напитки считаем поровну для всех.</p>'+
        '<div class="foodRow colNames"><span>Что взять</span><span>На взрослого</span><span>Цена, если знаете</span><span>На всех</span></div>'+
        p.lines.slice(0,5).map(row).join('')+
        '<label class="alcToggle"><input type="checkbox" id="includeAlcohol" '+(prefs.enabled?'checked':'')+'>Учесть алкоголь для взрослых</label>'+
        '<div id="adultOnly"><label class="alcCount">Сколько взрослых будут пить '+field('drinkers','Сколько взрослых будут пить',p.drinkers,p.adults)+'</label>'+row(p.lines[5])+'<p class="small" id="alcHint">Укажите число взрослых и объём на каждого в миллилитрах.</p></div>'+
        '<div class="panBottom"><div aria-live="polite"><strong id="foodSum"></strong><p class="small">Продукты считаются отдельно. В бюджет на снаряжение и в сообщение магазину они не входят.</p></div><button class="go" type="button" id="copyFood">Скопировать список</button></div></div>';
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
      if(k==='n'){el.value=getTrip().n;el.setCustomValidity('');update()}
      else if(k&&!el.value&&!k.startsWith('price_'))el.value=0;
    });
    toggle.onclick=()=>{
      box.hidden=!box.hidden;
      toggle.setAttribute('aria-checked',String(!box.hidden));
      sync();
      (box.hidden?toggle:box).scrollIntoView({block:box.hidden?'nearest':'start'});
    };
    return {
      refresh(reset,children){
        if(reset){prefs={};box.hidden=true;toggle.setAttribute('aria-checked','false')}
        if(children!=null)prefs.kids=children;
        sync();
      }
    };
  }
  return {plan,attach};
})();
if(typeof module!=='undefined')module.exports=Groceries;
