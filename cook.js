'use strict';
const Cooking=(()=>{
  const P=typeof module==='undefined'?Picker:require('./engine.js');
  const defaults={meat:0,veg:0,goal:0,load:300,cycle:20,grate:1000,vegCycle:15,pick:0,fixed:false};
  const ranges={meat:[0,9990000],veg:[0,9990000],goal:[0,1440],load:[1,2000],cycle:[1,240],grate:[1,10000],vegCycle:[1,240],pick:[0,12]};
  const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:3});
  const kg=g=>num(g/1000)+' кг';
  const time=min=>[min>=60?Math.floor(min/60)+' ч':'',min%60?min%60+' мин':''].filter(Boolean).join(' ')||'0 мин';
  const units=n=>n+(n===1?' мангал':' мангала');
  const menu=c=>c.meat&&c.veg?'mix':c.meat?'meat':c.veg?'grill':null;
  const keys=Object.keys(ranges);
  const encode=c=>keys.map(k=>c[k]).join('.');
  function decode(str){
    const a=str.split('.');
    if(a.length!==keys.length)return;
    const c={fixed:true};
    for(const [i,k] of keys.entries()){
      const [min,max]=ranges[k];
      if(!/^\d{1,7}$/.test(a[i])||+a[i]<min||+a[i]>max)return;
      c[k]=+a[i];
    }
    return c;
  }
  function parseWeight(raw){
    const t=raw.toLowerCase().replace(/ё/g,'е');
    const food='(?:мяс[оа]|шашлык[а-я]*|овощ[а-я]*)';
    const weight='(\\d{1,4}(?:[.,]\\d{1,3})?)\\s*(?:кг|килограмм[а-я]*)';
    const data={...defaults,fixed:true};
    let found=false;
    const re=new RegExp('(?:^|[^\\d.,])(?:'+weight+'\\s+('+food+')|('+food+')\\s*[:=]?\\s*'+weight+')','g');
    const rest=t.replace(re,(_,a,b,c,d)=>{
      const grams=Math.round(Number((a||d).replace(',','.'))*1000);
      if(grams>ranges.meat[1])return _;
      found=true;data[/овощ/.test(b||c)?'veg':'meat']=grams;
      return ' ';
    });
    if(!found)return;
    const remaining=rest.replace(/(?:за|в течение|уложиться в)\s*(\d+(?:[.,]\d+)?)\s*(час[а-я]*|ч(?![а-я])|мин[а-я]*)/,(_,n,u)=>{
      data.goal=Math.min(1440,Math.round(Number(n.replace(',','.'))*(u[0]==='ч'?60:1)));
      return ' ';
    });
    return {cook:data,remaining};
  }

  // Считаем в граммах. Сначала распределяем мясо по жаровням.
  // Освободившиеся жаровни сразу можно занять решётками с овощами.
  function timing(m,count,c,skewers,grids){
    const slots=Math.min(m.cap*count,skewers),racks=Math.min(count,grids);
    const meatLoad=slots*c.load,vegLoad=racks*Math.round(c.grate*m.len/44);
    const meatRounds=c.meat?Math.ceil(c.meat/meatLoad):0;
    const vegRounds=c.veg?Math.ceil(c.veg/vegLoad):0;
    const serial=meatRounds*c.cycle+vegRounds*c.vegCycle;
    let minutes=serial;
    if(count>1&&meatRounds&&vegRounds&&Number.isFinite(serial)){
      // Когда шампуров меньше, чем мест, на последнем заходе собираем
      // остаток на минимальном числе жаровен.
      const last=c.meat-(meatRounds-1)*meatLoad;
      const meatJobs=(meatRounds-1)*count+Math.ceil(last/(m.cap*c.load));
      const vegJobs=Math.ceil(c.veg/Math.round(c.grate*m.len/44));
      // Первые свободные места получают решётки. Ищем первую минуту, к которой
      // на них поместятся все партии, включая последнюю неполную.
      const free=Array.from({length:racks},(_,i)=>Math.floor((meatJobs+i)/count)*c.cycle);
      let lo=meatRounds*c.cycle,hi=serial;
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2);
        const done=free.reduce((n,start)=>n+Math.max(0,Math.floor((mid-start)/c.vegCycle)),0);
        if(done>=vegJobs)hi=mid;else lo=mid+1;
      }
      minutes=lo;
    }
    return {slots,racks,meatLoad,vegLoad,meatRounds,vegRounds,minutes,overlap:serial-minutes,
      meatRate:meatLoad*60/c.cycle,vegRate:vegLoad*60/c.vegCycle,
      average:minutes?(c.meat+c.veg)*60/minutes:0};
  }

  // Перебираем заводские наборы одной модели вместе с недостающими товарами.
  // Один товар оплачивается только один раз, даже если он уже внутри набора.
  function quote(s,m,count,c,stock){
    const own=s.own!=='new',pins=s.pins||[];
    const fixed=pins.find(id=>P.packMap.has(id));
    const extra=pins.filter(id=>!P.packMap.has(id));
    const part=id=>extra.find(x=>P.slot(x)===P.slot(id))??id;
    const required=new Map();
    const sk=part(m.sk);
    let packs=Math.ceil(Math.min(count*m.cap,Math.ceil(c.meat/c.load))/6);
    const grids=Math.min(count,Math.ceil(c.veg/Math.round(c.grate*m.len/44)));
    // Убираем лишнюю упаковку, если она не экономит ни минуты.
    if(!s.haveSk&&packs>1){
      const full=timing(m,count,c,packs*6,grids);
      while(packs>1&&(packs-1)*6>=(count-1)*m.cap+1){
        const less=timing(m,count,c,(packs-1)*6,grids);
        if(less.minutes>full.minutes)break;
        packs--;
      }
    }
    if(packs&&!s.haveSk)required.set(sk,packs);
    if(grids&&!s.haveGrid)required.set(m.grid,grids);
    if(s.lid)required.set(part(m.lid),count);
    if(s.table)required.set(part(m.table),count);
    for(const id of extra)if(!required.has(id))required.set(id,1);
    const onHand=(id,q)=>stock.get(id)?.stock>=q&&stock.get(id)?.price>0;
    const choices=m.packs.filter(([id,contents])=>onHand(id,1)&&(fixed==null||fixed===id)&&
      contents.every(p=>!(s.haveSk&&P.slot(p)===P.slot(15)||s.haveGrid&&P.slot(p)===P.slot(26))&&
        (fixed!=null||required.has(p))&&![...required.keys()].some(q=>P.slot(q)===P.slot(p)&&q!==p)));
    let best=null,loose=Infinity;
    const amounts=new Map(),included=new Map();
    const add=(map,id,q)=>{const n=(map.get(id)||0)+q;if(n)map.set(id,n);else map.delete(id)};
    function finish(){
      const bill=new Map(amounts);
      const parts=new Map(required);
      for(const [id,q] of included)parts.set(id,Math.max(q,parts.get(id)||0));
      for(const [id,q] of parts){
        const missing=q-(included.get(id)||0);
        if(missing>0)add(bill,id,missing);
      }
      const lines=[];
      let total=0;
      for(const [id,q] of bill){
        if(!onHand(id,q))return;
        const item=stock.get(id);total+=item.price*q;
        lines.push({item,q});
      }
      if(!included.size)loose=total;
      if(best&&(total>best.total||total===best.total&&lines.length>=best.lines.length))return;
      const rows=own?[]:[{item:stock.get(m.id)||P.get(m.id),q:count}];
      for(const [id,q] of parts)rows.push({item:stock.get(id)||P.get(id),q});
      const skewers=s.haveSk?m.cap*count:(parts.get(sk)||0)*6;
      const racks=s.haveGrid?count:parts.get(m.grid)||0;
      best={index:m.index,model:m,count,own,lines,total,parts:rows,ready:!!included.size,
        key:m.index*4+count,timing:timing(m,count,c,skewers,racks)};
    }
    function fill(left,start){
      if(!left){finish();return}
      for(let j=start;j<choices.length;j++){
        const [id,contents]=choices[j];
        if(!onHand(id,(amounts.get(id)||0)+1))continue;
        if(fixed==null&&contents.some(p=>(included.get(p)||0)>=required.get(p)))continue;
        add(amounts,id,1);contents.forEach(p=>add(included,p,1));
        fill(left-1,j);
        add(amounts,id,-1);contents.forEach(p=>add(included,p,-1));
      }
    }
    if(own)finish();else fill(count,0);
    if(best)best.saved=Number.isFinite(loose)?loose-best.total:0;
    return best;
  }
  function match(s,inventory=P.items){
    if(!s.cook)return P.match(s,inventory);
    s=P.normalize(s);
    const c=s.cook,own=s.own!=='new';
    const res={sets:[],offers:[],need:P.missing(s),reason:'',min:null};
    const fail=reason=>({...res,reason});
    if(res.need)return res;
    if(s.food==='cold'||s.food==='pot'||s.onlyExtras||s.own==='other'||!own&&s.trip==='walk')
      return P.match(s,inventory);
    if(!menu(c))return fail('Укажите вес мяса или овощей для жарки.');
    const stock=new Map(inventory.map(p=>[p.id,p]));
    const pinned=s.pins||[],fixed=pinned.find(id=>P.packMap.has(id));
    const extra=pinned.filter(id=>!P.packMap.has(id));
    if(pinned.some(id=>!stock.get(id)?.stock))return fail('Выбранного товара нет в наличии. Уберите его из подбора.');
    for(const m of P.families){
      if(m.steel!==!!s.steel||(own?s.own!==m.code:s.series&&s.series!==m.code))continue;
      if(fixed!=null&&P.packMap.get(fixed).model!==m)continue;
      if(extra.some(id=>P.fitMap.has(id)&&!P.fitMap.get(id).includes(m.index)))continue;
      if(!own&&fixed==null&&(extra.includes(62)&&!s.table&&!extra.some(id=>P.slot(id)===P.slot(m.table))||
          extra.some(id=>[60,66].includes(id))&&!s.lid&&!extra.some(id=>P.slot(id)===P.slot(m.lid))))continue;
      for(let count=1;count<=4;count++){
        const x=quote(s,m,count,c,stock);
        if(!x)continue;
        x.inBudget=x.total<=s.money;
        x.inTime=!c.goal||x.timing.minutes<=c.goal;
        res.offers.push(x);
      }
    }
    if(!res.offers.length)return fail('Нет совместимого комплекта в наличии. Проверьте выбранные товары и размеры.');
    // Если мангал свой, другие количества доступны только по явному выбору владельца.
    const options=res.offers.filter(x=>!own||x.count===(c.pick?(c.pick-1)%4+1:1));
    const viable=options.filter(x=>x.inBudget);
    const byCost=(a,b)=>a.total-b.total||a.count-b.count||a.timing.minutes-b.timing.minutes;
    const timely=viable.filter(x=>x.inTime).sort(byCost);
    const fastest=viable.slice().sort((a,b)=>a.timing.minutes-b.timing.minutes||byCost(a,b));
    const selected=viable.find(x=>x.key===c.pick)||timely[0]||fastest[0];
    res.recommended=timely[0]||fastest[0];
    if(!selected){
      if(!options.length)return fail('Для выбранного количества мангалов не хватает аксессуаров в наличии. Выберите другой вариант.');
      res.min=Math.min(...options.map(x=>x.total));
      res.reason='Для комплекта нужно минимум '+P.fmt(res.min)+'. Можно изменить бюджет или состав.';
      return res;
    }
    res.switched=c.pick!==0&&c.pick!==selected.key;
    res.sets=[selected];
    res.min=selected.total;
    if(!selected.lines.length){res.complete=true;res.reason='Снаряжение уже есть.'}
    return res;
  }
  return {defaults,ranges,num,kg,time,units,menu,encode,decode,parseWeight,timing,match};
})();
if(typeof module!=='undefined')module.exports=Cooking;
