const Picker=(()=>{
  const items=typeof module==='undefined'?catalog:require('./catalog.js');
  const models=[
    {name:'Складень',id:4,cap:8,w:'8,5',grid:26,sk:15,table:31,kit:24,grill:48,len:44},
    {name:'Дипломат',id:0,cap:8,w:'11,5',grid:26,sk:15,table:31,kit:17,grill:11,len:44},
    {name:'Дипломат Профи',id:5,cap:13,w:'15,2',grid:44,sk:34,table:70,kit:28,grill:36,len:70}
  ];

  // При подборе сравниваем отдельные позиции и заводские наборы той же модели.
  // В каждой строке после мангала указаны наборы с шампурами, решёткой,
  // обоими аксессуарами, столиками, крышкой и полным набором принадлежностей.
  const editions=[
    [4,20,48,24,42,18,12],[0,9,11,17,53,16,14],[5,54,36,28,59,33,10],
    [6,47,23,19,41,27,13],[1,45,61,55,58,49,8],[2,43,35,40,38,29,3]
  ];
  const byId=new Map(items.map(p=>[p.id,p]));
  const get=id=>byId.get(id);
  const family=['s','d','p'];
  const groups={all:'Все товары',grills:'Мангалы',packs:'Готовые наборы',gear:'Аксессуары',trip:'Для пикника',wood:'Для дров'};
  const fitMap=new Map();
  for(const [ids,forModels] of [
    [[26,31,56,66,79],[0,1]],[[51,69,71],[0]],[[32,39,46,64,68],[1]],
    [[22,44,57,60,63,65,70,72,73,74,80],[2]],[[25,75,77],[]],
    [[15,21,30,34,37,50,52,62,67],[0,1,2]]
  ])for(const id of ids)fitMap.set(id,forModels);
  const families=editions.map(([id,meat,grill,kit,tables,cover,complete],i)=>{
    const index=i%3, steel=i>2,m=models[index], table=steel?(index===2?73:56):m.table;
    const lid=[69,46,72,71,68,74][i],plate=steel?37:21,divider=steel?57:22;
    const packs=[
      [id,[]],[meat,[m.sk]],[grill,[m.grid]],[kit,[m.sk,m.grid]],
      [tables,[table]],[cover,[lid]],
      [complete,[m.sk,m.grid,table,lid,plate,67,...(index===2?[divider]:[])]]
    ];
    return {...m,id,index,steel,table,lid,plate,divider,kit,grill,packs,
      w:steel?['8,2','10,5','14,8'][index]:m.w,code:family[index]};
  });
  const packMap=new Map();
  for(const model of families)for(const [id,contents] of model.packs){
    packMap.set(id,{model,contents});
    fitMap.set(id,[model.index]);
  }
  function groupOf(id){
    if(id===75)return 'grills';
    if(packMap.has(id))return packMap.get(id).contents.length?'packs':'grills';
    if(id>=92)return 'wood';
    if(id===7||id>=84)return 'trip';
    return 'gear';
  }
  const slots=[
    [15,34],[26,44,77,79],[31,56,70,73,25],[46,68,69,71,72,74],
    [21,37],[22,57],[39,63,64,80],[32,51,65],[60,66],[50,52],
    [84,85,90,91],[92,93,94,95,96,97,99,101,102,104,105,106,107,109,110,111,112,113,117,118],
    [114,115,116]
  ];
  function slot(id){
    if(packMap.has(id))return 'base';
    const j=slots.findIndex(a=>a.includes(id));
    return j===-1?'extra'+id:'part'+j;
  }
  function blocked(s,id){
    if(s.own==='new')return '';
    if(packMap.has(id)||id===75)return 'У вас уже есть мангал. В подбор можно добавить только принадлежности.';
    const uses=fitMap.get(id);
    if(uses&&uses.length&&s.own!=='unknown'&&!uses.includes(family.indexOf(s.own)))
      return s.own==='other'?'Для вашей модели совместимость не подтверждена.':'Этот товар не подходит к вашей модели.';
    return '';
  }
  // Менять режим покупки можно только по прямому выбору пользователя.
  function normalize(s){
    const copy={...s};
    if(copy.own!=='new')delete copy.series;
    if(copy.own==='new')delete copy.onlyExtras;
    if(copy.pins)copy.pins=copy.pins.filter(id=>copy.own==='new'||(!packMap.has(id)&&id!==75));
    for(const [key,id] of [['haveSk',15],['haveGrid',26]]){
      if(copy[key]&&copy.pins)copy.pins=copy.pins.filter(i=>slot(i)!==slot(id));
    }
    return copy;
  }
  function pin(s,id,remove=false){
    if(!remove&&blocked(s,id))return normalize(s);
    const pins=(s.pins||[]).filter(n=>n!==id&&(remove||slot(id)!==slot(n)));
    const copy={...s,pins};
    if(remove)return copy;
    pins.push(id);
    const pack=packMap.get(id);
    if(pack){copy.steel=pack.model.steel;delete copy.series}
    if([slot(15),slot(26)].includes(slot(id)))delete copy.onlyExtras;
    if(slot(id)===slot(15))delete copy.haveSk;
    if(slot(id)===slot(26))delete copy.haveGrid;
    if([26,44].includes(id)&&s.food==='meat')copy.food='mix';
    if([15,34].includes(id)&&s.food==='grill')copy.food='mix';
    return copy;
  }
  function lookup(term='',group='all',available=false,sort='default'){
    const clean=t=>t.toLowerCase().replace(/ё/g,'е').replace(/([0-9])\s*[xх×]\s*(?=[0-9])/g,'$1 ').replace(/[^a-zа-я0-9]+/g,' ').trim();
    const words=clean(term).split(' ');
    const rows=items.filter(p=>{
      if(available&&!p.stock||group!=='all'&&groupOf(p.id)!==group)return false;
      const model=packMap.get(p.id)?.model;
      const normalized=clean(p.name+' '+groups[groupOf(p.id)]+' '+(model?'мангал '+model.len+' 30 '+(model.steel?'нержавеющая сталь':'эмаль'):''));
      return words.every(w=>normalized.includes(w));
    });
    if(sort==='low')rows.sort((a,b)=>a.price-b.price);
    if(sort==='high')rows.sort((a,b)=>b.price-a.price);
    return rows;
  }

  const meals={mix:'Шашлык и овощи',meat:'Шашлык',grill:'На решётке',pot:'Свой казан',cold:'Без огня'};
  const travel={car:'На машине',country:'На даче',walk:'Пешком'};
  const owners={new:'Нужен мангал',s:'Есть «Складень»',d:'Есть «Дипломат»',p:'Есть «Дипломат Профи»',unknown:'Выбрать модель',other:'Другая модель или не знаю'};
  const initial={n:4,money:25000,trip:'car',food:'mix',own:'new',table:false};
  const empty=()=>({n:null,money:null,trip:null,food:null,own:'new',table:false});
  const fmt=v=>v.toLocaleString("ru-RU")+' ₽';
  const ppl=n=>n+' '+(n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'человека':'человек');
  const price=n=>n===Infinity?'Без лимита':'До '+fmt(n);
  const numberWords=['','один|одного|одна','двое|два|двух|двумя|двои[хм]|вдвоем|пара|две','трое|трои[хм]|три|трех|втроем','четверо|четыре|четверых|четырех|вчетвером','пятеро|пятерых|пять|пяти|впятером','шестеро|шестерых|шесть|шести|вшестером','семеро|семерых|семь|семи|всемером','восемь|восьмеро|восьмерых|восьми|ввосьмером','девять|девяти|девятеро|девятерых','десять|десятерых|десятеро|десяти|вдесятером','одиннадцать','двенадцать|двенадцати|вдвенадцатером','тринадцать','четырнадцать','пятнадцать','шестнадцать','семнадцать','восемнадцать','девятнадцать','двадцать','тридцать','сорок','пятьдесят'];
  function ownership(text,base,modelName){
    // Проверяем фразы целиком до удаления упоминаний своих принадлежностей.
    if(/мангала (?:у нас |у меня )?нет|нет (?:своего )?мангала/.test(text))return 'new';
    const stated=[
      /(?:мангал[а-я]*|гриль|складень|дипломат(?: профи)?) (?:у (?:нас|меня) )?(?:(?:уже|на месте|там|тут|на даче|в беседке|на базе) )*(?:есть|стоит|стоят|имеется|куплен|купил[аи]?|свой|на месте|не (?:нужен|надо|покупа|требуется|брать))/,
      /(?:есть|имеется|купил[аи]?|имеем|взяли|стоит|берем свой) (?:и |уже |свой |собственный |наш |складной |старый |на месте |готовый |стационарный )*(?:мангал|гриль|дипломат|складе?н)/,
      /(?:свой|мой|наш|собственный|со своим|с нашим|у нас|у меня|готовый) (?:уже )?(?:мангал|гриль|дипломат|складе?н)/,
      /без (?:покупки )?мангала|не (?:нужен|надо|хочу покупать|предлагай|добавляй|покупаем|нужно покупать|покупать|понадобится) (?:новый )?мангал/,
      /(?:только|нужны|докупить) (?:аксессуар|принадлежност)|(?:едем|приедем|будем) с мангалом|мангал и (?:шампуры|решетка) (?:уже )?есть/,
      /(?:для мангала|для|к мангалу|на мангале) (?:дипломат|складе?н)/
    ].some(re=>re.test(text));
    const buying=/нужен (?:новый )?мангал|мангал (?:все же |теперь )?нужен|мангала (?:у нас |у меня )?нет|нет (?:своего )?мангала|(?:купить|купим|ищу|куплю|подбери) (?:новый )?мангал|(?:набор|комплект) с мангалом/.test(text);
    const onlyGear=/(?:только (?:докупить )?|докупить )(?:шампур|решетк|крышк|столик|плиту)/.test(text);
    if(!stated&&buying)return 'new';
    if(stated||onlyGear||base.own!=='new'&&modelName){
      return modelName||(base.own==='new'?'unknown':base.own);
    }
    return undefined;
  }
  function parse(raw,base=empty()){
    let t=raw.toLowerCase().replace(/ё/g,'е').replace(/[«»„“”"]/g,'').replace(/\s+/g,' ').replace(/(\d)[ .](?=\d\d\d(?!\d))/g,'$1').trim();
    const reset=/^(заново|новый подбор|сброс)(\s|$)/.test(t);
    if(reset)base=empty();
    const changes={};
    const spoken=/(?:вдвоем|втроем|вчетвером|впятером|вшестером|всемером|ввосьмером|вдесятером|вдвенадцатером|двое|трое|четверо|пятеро|шестеро|семеро|восьмеро|в одиночку|один еду)/.test(t);
    numberWords.forEach((v,i)=>{if(i)t=t.replace(new RegExp('(^|[^а-я])(?:'+v+')(?![а-я])','g'),'$1'+(i<=20?i:(i-18)*10))});
    t=t.replace(/(\d0)\s+([1-9])(?=\s*тыс)/g,(_,a,b)=>+a + +b);
    t=t.replace(/(\d+)\s*[-–]\s*(\d+)(?=\s*(?:чел|ч\b|гост|персон|друз|нас))/g,'$2').replace(/в одиночку/g,'1');
    const money=t.match(/(\d+(?:[,.]\d+)?)\s*(тыс[а-я.]*|т\.?(?=\s*₽)|[кk](?![а-яa-z])|тр(?![а-я])|т\.р\.?|₽|руб[а-я]*|р\.?(?![а-я]))/)||t.match(/(?:бюджет[а-я]*|лимит|до|за|не дороже|уложиться в|максимум)\s*[:=]?\s*(\d{3,8})/)||t.match(/(?:^|\D)(\d{4,8})(?!\d)/);
    if(/без (?:лимита|бюджета|ограничений)|бюджет не огранич|цена не важна/.test(t))changes.money=Infinity;
    else if(money){
      const amount=Number(money[1].replace(',','.'))*(/^(т|к|k)/.test(money[2]||'')?1000:1);
      if(Number.isSafeInteger(amount))changes.money=amount;
      t=t.replace(money[0],' ');
    }
    t=t.replace(/(\d+) из них (дет|ребен)/g,'из них $1 $2');
    const group=[...t.matchAll(/(\d{1,2})\s*(?:взросл|ребен|дет|ребят|малыш|подрост)/g)];
    const count=t.match(/(?:^|\D)(\d{1,3})\s*(?:чел|ч\b|гост|персон|друз|участ|люд|мест|едок|нас|душ)/)||t.match(/(?:нас|будет|будем|компани[а-я]* из|едем|на|для|теперь|собираемся|стало)\s+(\d{1,2})(?!\d|\s*см)/)||t.match(/^\s*(\d{1,2})(?:\s|[,.;!?]|$)/)||(spoken?t.match(/(\d{1,2})/):null);
    if(count&&/из них|в том числе/.test(t))changes.n=+count[1];
    else if(group.length)changes.n=group.reduce((n,x)=>n+Number(x[1]),0);
    else if(count)changes.n=+count[1];
    if(/пеш|рюкзак|поход|без машин|на велосипед|пешая/.test(t))changes.trip='walk';
    else if(/дач|загородн|двор|у дома|на участке/.test(t))changes.trip='country';
    else if(/машин|авто|багажник|тачке|на такси|за рулем/.test(t))changes.trip='car';
    const modelName=/профи(?![а-я])/.test(t)?'p':/дипломат/.test(t)?'d':/складе?н/.test(t)?'s':null;
    const owner=ownership(t,base,modelName);
    if(owner)changes.own=owner;
    t=t.replace(/мангал и (шампуры|решетка) (?:уже )?есть/g,'мангал есть, $1 есть')
      .replace(/есть и мангал и (шампуры|решетка)/g,'мангал есть, $1 есть')
      .replace(/(шампуры|решетка) (?:и |, )?(шампуры|решетка) (?:уже )?есть/g,'$1 есть, $2 есть')
      .replace(/(шампуры|решетка) тоже(?: есть)?/g,'$1 есть');
    for(const [key,term] of [['haveSk','шампур[а-я]*'],['haveGrid','решетк[а-я]*']]){
      const mine=new RegExp('(?:свои|своя|есть|свои есть|уже купили|не нужны|не нужна) '+term+'|'+term+' (?:у (?:нас|меня) )?(?:уже )?(?:есть|свои|своя|не нужн[аы]|куплены|куплена)','g');
      if(mine.test(t)){changes[key]=true;t=t.replace(mine,' ')}
      else if(new RegExp('(?:нужн[аы]|только|докупить) '+term+'|'+term+' (?:нет|нужн[аы])|добавь '+term).test(t))changes[key]=false;
    }
    let meat=/шашлык|шампур|люля|мясо/.test(t)&&!/(без|не хотим|убери)\s+(шашлык|шампур)/.test(t);
    let grill=/грил|решет|рыб|овощ|стейк|гриб|барбекю|бургер|bbq/.test(t)&&!/(?:без|убери|убрать|не нужны|не нужна)\s+(овощ|решет|грил|рыб)/.test(t);
    if(/без огня|без костра|огонь нельзя|нельзя (?:разве|жарить)|запрет на огонь|без розжига|огонь запрещ|нельзя разводить огонь|без открытого огня|бутерброд|только холодн/.test(t))changes.food='cold';
    else if(/казан|плов|уха(?![а-я])/.test(t))changes.food='pot';
    else if(meat||grill){
      if(/добав|еще и|и еще|также|плюс|^и /.test(t)){
        meat ||= ['mix','meat'].includes(base.food);grill ||= ['mix','grill'].includes(base.food);
      }
      changes.food=meat&&grill?'mix':meat?'meat':'grill';
    }else if(/(?:без|убери|убрать)\s+(овощ|решет|грил|рыб)/.test(t))changes.food='meat';
    else if(/(?:без|убери|убрать)\s+(шашлык|шампур)/.test(t))changes.food='grill';
    if(/столик|полк[аиу]/.test(t))changes.table=!/без стол|убери|не нуж|не надо/.test(t);
    if(/только (?:докупить )?(?:крышк|столик)/.test(t)){
      changes.onlyExtras=true;
      if(!base.food)changes.food='mix';
    }else if(changes.food&&base.onlyExtras)changes.onlyExtras=false;
    if(/друг(?:ая модель|ой мангал)|не знаю модел|модель не знаю/.test(t)&&(changes.own??base.own)!=='new')changes.own='other';
    if(/крышк/.test(t))changes.lid=!/(?:без|убери|убрать|не нужна)\s+крыш/.test(t);
    if(/нержав|нерж\.?|обычн[а-я]* стал|эмал/.test(t))changes.steel=!/без нерж|не из нерж|обычн[а-я]* стал|эмал/.test(t);
    if(modelName&&(changes.own??base.own)==='new')changes.series=modelName;
    if(/любая модель|любой мангал|все модели/.test(t))changes.series=null;
    const addCodes=[];
    if(/огнив|вечн[а-я]* спичк/.test(t))addCodes.push(7);
    if(/мультитул|лопатк/.test(t))addCodes.push(67);
    if(/сумк[а-я]* (?:для дров|переноск)|переноск[а-я]* для дров/.test(t))addCodes.push(108);
    if(/деревянн[а-я]* ручк/.test(t))addCodes.push(34);
    if(/делитель|разделитель/.test(t))addCodes.push((changes.steel??base.steel)?57:22);
    const keys=Object.keys(changes);
    const state=normalize({...base,...changes});
    if(state.n<1||state.n>999)state.n=null;
    for(const id of addCodes)state.pins=pin(state,id,/убери|убрать|без огнива|без лопатки|без сумки/.test(t)).pins;
    if(changes.series&&state.pins)state.pins=state.pins.filter(id=>!packMap.has(id));
    for(const [key,id] of [['table',31],['lid',46]])if(changes[key]===false&&state.pins)state.pins=state.pins.filter(i=>slot(i)!==slot(id));
    const children=group.filter(x=>/ребен|дет|малыш|подрост/.test(x[0])).reduce((sum,x)=>sum+Number(x[1]),0);
    return {state,understood:reset||!!keys.length||!!addCodes.length,children:group.length?children:undefined};
  }
  function missing(s){
    if(s.food==='cold'||s.own==='other')return null;
    if(s.own==='unknown')return 'own';
    if(!s.n)return 'n';
    if(s.money==null)return 'money';
    if(!s.trip)return 'trip';
    if(!s.food&&!s.onlyExtras)return 'food';
    return null;
  }

  function match(s,inventory=items){
    s=normalize(s);
    const need=missing(s);
    const result={need,sets:[],min:null,next:null,reason:''};
    const fail=reason=>({...result,reason});
    if(need)return result;
    if(s.food==='cold')return fail('Без огня набор для мангала не понадобится. В каталоге можно посмотреть другие принадлежности для пикника.');
    if(s.own==='other')return fail('Для точного подбора нужны длина и ширина жаровни. Сверьте их с размерами аксессуаров в каталоге или уточните у менеджера, что подойдёт. Мангал в покупку не добавляем.');
    const own=s.own!=='new', withSk=!s.onlyExtras&&!s.haveSk&&['meat','mix'].includes(s.food),withGrid=!s.onlyExtras&&!s.haveGrid&&['grill','mix'].includes(s.food);
    if(s.trip==='walk'&&!own)return fail('Походного гриля сейчас нет в наличии. Самый лёгкий из доступных мангалов весит 8,2 кг. Если на месте уже есть мангал, подберу только принадлежности.');
    if(!own&&s.n>13)return fail('Самая большая складная модель вмещает 13 шампуров. Для такой компании стоит обсудить с менеджером несколько мангалов или готовку в несколько заходов.');
    const stock=inventory===items?byId:new Map(inventory.map(p=>[p.id,p]));
    const pinned=[...new Set(s.pins||[])];
    if(pinned.some(id=>!(stock.get(id)?.stock>0)))return fail('Выбранного товара нет в наличии. Уберите его из условий, чтобы посмотреть другие варианты.');
    const mismatch=own&&pinned.find(id=>blocked(s,id));
    if(mismatch!==false&&mismatch!==undefined)return fail('Товар «'+get(mismatch).name+'» не подходит к вашей модели. Уберите его из выбранных товаров.');
    const fixed=pinned.find(id=>packMap.has(id));
    const extra=pinned.filter(id=>!packMap.has(id));
    if(own&&!withSk&&!withGrid&&(s.onlyExtras||s.food!=='pot')&&!s.table&&!s.lid&&!extra.length)
      return {...fail(s.onlyExtras?'Выберите дополнения к своему мангалу.':'Мангал и все нужные принадлежности у вас уже есть. Можно рассчитать продукты для поездки.'),complete:true};
    const part=(id)=>extra.find(x=>slot(x)===slot(id))??id;
    const variants=[];
    let suitable=false;
    for(const m of families){
      const index=m.index;
      if((!own&&s.n>m.cap)||!!s.steel!==m.steel)continue;
      if(own&&(fixed!==undefined||s.own!==m.code)||!own&&s.series&&m.code!==s.series)continue;
      if(fixed!==undefined&&packMap.get(fixed).model!==m)continue;
      if(extra.some(id=>fitMap.has(id)&&!fitMap.get(id).includes(index)))continue;
      if(extra.includes(62)&&!s.table&&!extra.some(id=>slot(id)===slot(m.table))&&fixed==null&&!own)continue;
      if(extra.some(id=>[60,66].includes(id))&&!s.lid&&!extra.some(id=>slot(id)===slot(m.lid))&&fixed==null&&!own)continue;
      suitable=true;
      const required=new Map();
      if(withSk)required.set(part(m.sk),Math.ceil(Math.min(s.n,m.cap)/6));
      if(withGrid)required.set(m.grid,1);
      if(s.food==='pot'&&!s.onlyExtras)required.set(part(m.plate),1);
      if(s.table)required.set(part(m.table),1);
      if(s.lid)required.set(part(m.lid),1);
      for(const id of extra)if(!required.has(id))required.set(id,1);
      const options=[];
      for(const [base,inc] of own?[[null,[]]]:m.packs){
        if(fixed!=null&&fixed!==base)continue;
        if(inc.some(id=>(s.haveSk&&slot(id)===slot(15))||(s.haveGrid&&slot(id)===slot(26))))continue;
        if(fixed==null&&inc.some(id=>!required.has(id)))continue;
        if(inc.some(id=>[...required.keys()].some(x=>slot(x)===slot(id)&&x!==id)))continue;
        const remaining=new Map(required);
        for(const id of inc)remaining.set(id,Math.max(0,(remaining.get(id)||0)-1));
        const lines=[];
        if(base!=null)lines.push({item:stock.get(base),q:1});
        for(const [id,q] of remaining)if(q)lines.push({item:stock.get(id),q});
        if(!lines.every(({item,q})=>item&&item.stock>=q&&item.price>0))continue;
        const total=lines.reduce((v,r)=>v+r.item.price*r.q,0);
        const components=new Map(required);
        for(const id of inc)if(!components.has(id))components.set(id,1);
        const parts=[];
        if(!own)parts.push({item:stock.get(m.id)||get(m.id),q:1,included:inc.length?base:null});
        for(const [id,q] of components){
          parts.push({item:stock.get(id)||get(id),q,included:inc.includes(id)?base:null});
        }
        options.push({base,inc,lines,total,parts,ready:!!inc.length});
      }
      if(!options.length)continue;
      options.sort((a,b)=>a.total-b.total||a.lines.length-b.lines.length);
      const best=options[0],loose=options.find(x=>!x.ready);
      variants.push({...best,model:m,index,own,batches:Math.ceil(s.n/m.cap),saved:loose?loose.total-best.total:0});
    }
    variants.sort((a,b)=>a.total-b.total);
    if(!variants.length)return fail(!suitable
      ? 'Под эти условия не подходит ни одна модель. Проверьте размер жаровни, совместимость выбранных товаров и число гостей.'
      : 'На складе не хватает совместимых товаров. Можно изменить условия или спросить менеджера о заменах.');
    result.min=variants[0].total;
    result.sets=variants.filter(x=>x.total<=s.money).slice(0,2);
    result.next=variants.find(x=>x.total>s.money)?.total;
    if(!result.sets.length)result.reason='Самый доступный вариант стоит '+fmt(result.min)+'. До него не хватает '+fmt(result.min-s.money)+'.';
    return result;
  }
  return {parse,match,missing,items,models,initial,empty,meals,travel,owners,fmt,ppl,price,
    normalize,blocked,groups,lookup,groupOf,fitMap,packMap,slot,get,pin,families};
})();
if(typeof module!=='undefined')module.exports=Picker;
