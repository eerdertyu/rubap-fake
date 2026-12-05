const tg=window.Telegram?.WebApp;
tg?.ready(); tg?.expand(); tg?.setHeaderColor?.('#191e33'); tg?.setBackgroundColor?.('#191e33');
let verifiedUser=null;
if(tg?.initData){fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({init_data:tg.initData})}).then(r=>r.ok?r.json():null).then(d=>{if(d?.ok){verifiedUser=d.user;const h=document.querySelector('#app-header');if(h)h.innerHTML=top();}}).catch(()=>{});}

const state={page:'home',filter:'Все',search:false,balance:7479,gram:0,inventory:[],modalTab:'Stars',amount:1000,caseQty:1};
const $=s=>document.querySelector(s);
const root=$('#view'); $('#app-header').innerHTML=top();
const fmt=n=>n.toLocaleString('ru-RU');
const games=[
 {name:'Апгрейд',icon:'🛡️',tone:'gold',players:'1 478 играют',desc:'Улучши предмет и забери приз'},
 {name:'Коровка',icon:'🐮',tone:'road',players:'621 играет',desc:'Собирай множители'},
 {name:'Коровка 2',icon:'🐄',tone:'purple',players:'360 играют',desc:'Новая версия игры'},
 {name:'Адvent',icon:'🎁',tone:'violet',players:'4 284 играют',desc:'Новогодний адвент'}
];
const cases=[
 {name:'Кейс за друзей',icon:'🎧',price:'Бесплатно',tone:'green',desc:'Приглашай друзей и забирай кейс'},
 {name:'CS-кейс',icon:'🎽',price:'Скин ждёт',tone:'gold',desc:'Скины и редкие предметы'},
 {name:'Фарм кейс',icon:'🐓',price:'от 9 ⭐',tone:'farm'},
 {name:'Свин',icon:'🐷',price:'72 ⭐',tone:'steel'},
 {name:'Снеговики',icon:'⛄',price:'0,9 💎',tone:'ice'},
 {name:'Мороз',icon:'🧤',price:'1,15 💎',tone:'frost'},
 {name:'Рубап кейс',icon:'🎁',price:'от 25 ⭐',tone:'violet'},
 {name:'Кейс-батл',icon:'⚔️',price:'от 50 ⭐',tone:'gold'}
];
const gifts=[
 ['Snow Globe · Winter','🔮','29,5 💎','winter'],['Bunny Muffin · Snowman','🧁','27,71 💎','winter'],
 ['Jelly Bunny · Snowman','🐰','25,21 💎','winter'],['Hanging Star · Snowman','⭐','18,4 💎','winter'],
 ['Snow Mittens · Frost Fingers','🧤','16,8 💎','winter'],['Spring Basket · Penguin','🐧','14,2 💎','winter'],
 ['Eternal Rose','🌹','85 ⭐','popular'],['Алмаз','💎','1,9 ⭐','popular'],
 ['Сюрприз','🎁','Бесплатно','free'],['NFT-кейс','🦩','Подарок ждёт','free']
];
const drops=[
 ['Snow Globe · Winter','🔮','29,5 💎'],['Bunny Muffin · Snowman','🧁','27,71 💎'],
 ['Jelly Bunny · Snowman','🐰','25,21 💎'],['Hanging Star · Snowman','⭐','18,4 💎'],
 ['Snow Mittens · Frost Fingers','🧤','16,8 💎'],['Spring Basket · Penguin','🐧','14,2 💎']
];
function btn(label,action,cls='pill'){return '<button class="'+cls+'" data-action="'+action+'">'+label+'</button>'}
function section(title,more=''){return '<div class="section-title"><h2>'+title+'</h2>'+(more?'<button data-action="'+more+'">Все ›</button>':'')+'</div>'}
function top(){const u=verifiedUser||tg?.initDataUnsafe?.user||{};const photo=u.photo_url?'<img src="'+u.photo_url+'" alt="">':'<span>◉</span>';return '<header class="topbar"><button class="logo" data-action="home" aria-label="RubUP"><svg viewBox="0 0 124 44"><text x="1" y="33" font-size="32" font-weight="1000" fill="#fff" font-family="Arial" letter-spacing="-2">Rub</text><text x="54" y="33" font-size="32" font-weight="1000" fill="#ffd33f" font-family="Arial" letter-spacing="-2">UP</text><path d="M58 37 Q82 43 103 34" stroke="#ffd33f" stroke-width="3" fill="none" stroke-linecap="round"/></svg></button><div class="online"><i></i>7 479</div><div class="balance"><button class="gram" data-action="gram"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#269de8"/><path d="M16 5 27 16 16 27 5 16Z" fill="#fff"/><path d="m16 10 6 6-6 6-6-6Z" fill="#269de8"/></svg><b>'+state.gram+'</b><span>⌄</span></button></div>'+btn('Пополнить','topup','topup')+'<button class="avatar" data-action="profile">'+photo+'</button></header>'}
function live(){return '<div class="live"><b>LIVE</b><div class="live-track">'+[['🎁','Z1rexx','0,66'],['💝','H','0,39'],['🍾','Øsif','1,32'],['🔫','Yura','23,4']].map(x=>'<div class="live-item"><span>'+x[0]+'</span><div><b>'+x[1]+'</b><strong>'+x[2]+' 💎</strong></div></div>').join('')+'</div></div>'}
function gameGrid(){return '<div class="game-grid">'+games.map((g,i)=>'<button class="game-tile '+g.tone+'" data-action="game:'+i+'"><span class="players">🟢 '+g.players+'</span><span class="game-art">'+g.icon+'</span><b>'+g.name+'</b></button>').join('')+'</div>'}
function home(){return '<div class="hero"><div class="hero-copy"><h1>Подарок</h1><h3>за пополнение</h3>'+btn('Пополнить　›','topup','hero-btn')+'</div><div class="hero-art"><span class="hero-gift">🎁</span><span class="hero-crystal">💎</span><span class="hero-frog">🐸</span></div><div class="dots">●　●　●　○　○</div></div>'+live()+section('Игры')+gameGrid()+'<div class="battle-banner"><div class="battle-chest">🗃️</div><div><h2>Кейс-батл</h2>'+btn('Играть','game:0','battle-play')+'</div><div class="battle-helmet">🛡️</div></div><div class="feature-tabs"><button class="active" data-action="gifts"><span>🎁</span>Подарки</button><button data-action="cases"><span>🗡️</span>CS-скины</button></div>'+section('Задания','tasks')+'<div class="task-preview" data-action="tasks">🎯　Выполняй задания и получай награды <b>›</b></div>'+section('Бонусы','bonuses')+'<div class="feature-row"><button class="feature" data-action="bonuses"><span>🎄</span><b>Новогодний адвент</b><small>Забери ежедневный приз</small></button><button class="feature" data-action="bonuses"><span>🎡</span><b>Колесо удачи</b><small>Бесплатные вращения</small></button></div>'}
function chips(arr){return '<div class="chips">'+arr.map(x=>'<button class="chip '+(state.filter===x?'selected':'')+'" data-filter="'+x+'">'+x+'</button>').join('')+'</div>'}
function caseTile(c,i){return '<button class="case-tile '+c.tone+'" data-action="case:'+i+'"><div class="case-art">'+c.icon+'</div><b>'+c.name+'</b><span>'+c.price+'</span></button>'}
function casesPage(){const groups={'Популярные':cases.slice(2,4).map((c,i)=>caseTile(c,i+2)).join(''),'Спецсерии RubUP':cases.slice(4,6).map((c,i)=>caseTile(c,i+4)).join(''),'Скины':cases.slice(1,4).map((c,i)=>caseTile(c,i+1)).join(''),'Новый год':cases.slice(4,6).map((c,i)=>caseTile(c,i+4)).join('')};return chips(['Все','Популярные','Спецсерии RubUP','Скины','Новый год'])+(state.filter==='Все'?'<h2 class="page-title">Бесплатные</h2><div class="free-cases">'+caseTile(cases[0],0)+caseTile(cases[1],1)+'</div>'+section('Популярные')+'<div class="case-grid">'+groups['Популярные']+'</div>'+section('Спецсерии RubUP')+'<div class="case-grid">'+groups['Спецсерии RubUP']+'</div>'+section('Кейсы из CS2')+'<div class="case-grid">'+cases.slice(6).map((c,i)=>caseTile(c,i+6)).join('')+'</div>':'<div class="case-grid">'+(groups[state.filter]||'')+'</div>')}
function giftsPage(){const filtered=state.filter==='Все'?gifts:state.filter==='Новый год'?gifts.filter(g=>g[3]==='winter'):state.filter==='Популярные'?gifts.filter(g=>g[3]==='popular'):state.filter==='На складе'?gifts.slice(0,8):gifts.filter(g=>g[3]==='free');return '<div class="searchbar"><span>⌕</span><input id="giftSearch" placeholder="Поиск подарков"><button data-action="sort">↕</button></div>'+chips(['Все','Новый год','GTA VI','На складе','Популярные'])+'<h2 class="page-title">Бесплатные</h2><div class="free-banner"><div class="flamingo">🦩</div><div><h2>NFT-кейс</h2>'+btn('Подарок ждёт','gift:nft','blue-pill')+'</div></div>'+section(state.filter==='Все'?'Новый год':state.filter)+'<div class="gift-grid">'+filtered.map(g=>giftTile(g,gifts.indexOf(g))).join('')+'</div>'}
function giftTile(g,i){return '<button class="gift-tile" data-gift-index="'+i+'" data-action="gift:'+i+'"><div class="gift-art">'+g[1]+'</div><b>'+g[0]+'</b><span>'+g[2]+'</span></button>'}
function tasks(){const partners=[['BETBOOM','5 этапов · на баланс','279','🟨','#e7b51a'],['WINLINE','4 этапа · на баланс','205','W','#ff782f'],['TonPlay','', '101','Ton','#2897ff'],['JetTon','','151','JetTon','#72b92e'],['WinGram','','101','◆','#2797ef']];return '<div class="partner-list">'+partners.map((x,i)=>'<div class="partner-card partner-'+i+'"><div class="partner-logo" style="--brand:'+x[4]+'">'+x[3]+'</div><div class="partner-info"><h2>'+x[0]+'</h2><small>'+x[1]+'</small></div><b>до '+x[2]+' 💎</b></div>').join('')+'</div><h2 class="section-title task-heading">Как получить еще</h2><div class="panel task-list">'+[['Пригласить друга','Друг пройдёт 2 этапа','+24 💎','👥'],['Друг получил подарок','За покупку друга','+16 ⭐','🎁'],['Друг пополнил баланс','Бонус за пополнение','+1,6 💎','💎'],['За регистрацию друга','Одноразовая награда','+0,08 💎','✨']].map(x=>'<div class="task-row"><span>'+x[3]+'</span><div><b>'+x[0]+'</b><small>'+x[1]+'</small></div><strong>'+x[2]+'</strong></div>').join('')+'</div>'+btn('Пригласить друзей','friends','wide-primary')}
function bonuses(){return '<div class="advent"><div class="advent-title"><div><h1>Новогодний<br>адвент</h1><p>Новое окно через</p><b>11:50:59</b></div><div class="advent-bear">🧸</div></div><button class="my-gift" data-action="day:4">Мой подарок</button><div class="calendar-heading">Календарь</div><div class="calendar">'+Array.from({length:31},(_,i)=>'<button class="day '+(i<4?'claimed':'')+'" data-action="day:'+i+'"><b>'+(i+5)+'</b><span>'+(['🧸','🎟️','⭐','⛄','🎂','🍪','⛸️','🎀','🔔','🎅','💎','🧋'][i%12])+'</span></button>').join('')+'</div></div>'+section('Бонусы за пополнение')+'<div class="gift-grid">'+[['Алмаз','💎','95 ⭐'],['Новогодний кейс','🎁','190 ⭐']].map((g,i)=>giftTile(g,i)).join('')+'</div>'+section('Розыгрыши','raffles')+'<div class="raffle" data-action="raffles"><span>🎁</span><div><b>Розыгрыш 500 NFT</b><small>Призовой фонд 32 000 ⭐</small></div>'+btn('Участвовать','raffles','blue-pill')+'</div>'}
function raffles(){return '<h1 class="page-title">Розыгрыши</h1>'+['Каждую неделю','Каждый день'].map((x,i)=>'<div class="raffle-card"><span class="raffle-art">'+(i?'🌹':'🪖')+'</span><div><small>'+x+'</small><h2>'+(i?'Eternal Rose Winter':'Heroic Helmet')+'</h2><b>'+(i?'85 ⭐':'500 ⭐')+'</b><p>Призовой фонд · Участников 1 371</p>'+btn('Участвовать','raffle-join','blue-pill')+'</div></div>').join('')}
function profile(){const u=verifiedUser||tg?.initDataUnsafe?.user||{};const displayName=[u.first_name,u.last_name].filter(Boolean).join(' ')||u.username||'Пользователь';const photo=u.photo_url?'<img src="'+u.photo_url+'" alt="">':'🧑🏻‍🚀';return '<div class="profile-card"><div class="profile-avatar">'+photo+'</div><div><h2>'+displayName+'</h2><small>'+(u.username?'@'+u.username:'Telegram аккаунт')+'</small><b>⭐ 0</b></div>'+btn('Пополнить','topup','blue-pill')+'</div><div class="panel promo"><div class="promo-title">🎁　Промокод</div><div class="input-row"><input id="promoCode" placeholder="Ваш код">'+btn('Активировать','promo','blue-pill')+'</div></div><div class="panel friends-row"><span>🧲</span><div><h2>Друзья</h2><small>Получайте доход с их игр</small></div>'+btn('Пригласить','friends','blue-pill')+'</div><div class="panel inventory-preview"><div class="section-title"><h2>🎁 Инвентарь</h2><button data-action="inventory">Все ›</button></div><p>3 подарка · 772 ⭐</p><div class="inventory-items">'+[['🔫','394'],['🎁','364'],['🧸','15']].map(x=>'<button data-action="inventory"><span>'+x[0]+'</span><b>'+x[1]+' ⭐</b></button>').join('')+'</div></div>'+section('Моя статистика')+'<div class="panel stats"><h2>🏆　Лучший выигрыш</h2><strong>ПОКА НЕТ</strong><p>Выигрыши за 30 дней появятся здесь</p></div>'+['Мои достижения','Честная игра','Поддержка','Правила','Конфиденциальность','Документы'].map((x,i)=>'<button class="menu-row" data-action="menu:'+x+'"><span>'+['🏆','🛡️','💬','📜','🔒','📄'][i]+'</span>'+x+' <b>›</b></button>').join('')}
function inventory(){return '<h1 class="page-title">Инвентарь</h1><div class="chips">'+chips(['Все','Подарки','Скины','Бонусы'])+'</div><div class="inventory-grid">'+(state.inventory.length?state.inventory.map((x,i)=>'<div class="inventory-card"><span>'+x.icon+'</span><b>'+x.name+'</b><small>'+x.price+'</small></div>').join(''):'<div class="empty">🎒<h2>Инвентарь пуст</h2><p>Открывай кейсы, чтобы получить предметы</p>'+btn('К кейсам','cases','blue-pill')+'</div>')+'</div>'}
function caseDetail(i){const c=cases[i]||cases[4];return '<div class="case-detail"><div class="case-heading"><span>'+c.icon+'</span><h1>'+c.name+'</h1></div><div class="roulette"><span>🎁</span><span>⛄</span><span>🔮</span><span>🎀</span><span>🐧</span></div><div class="case-actions">'+btn('Открыть за '+(c.price||'0,9 💎'),'open-case','open-btn')+btn('⚔️ В баттл','battle','battle-btn')+'</div><div class="qty">'+[1,2,3,4,5].map(n=>'<button class="'+(state.caseQty===n?'selected':'')+'" data-qty="'+n+'">x'+n+'</button>').join('')+'<button data-action="fast">ϟ</button><button data-action="sound">◖</button></div></div>'+section('Что может выпасть')+'<div class="gift-grid">'+drops.map((g,i)=>giftTile(g,i)).join('')+'</div>'}
function topupModal(){return '<div class="modal-head"><button data-action="close">‹</button><h2>Пополнить баланс</h2><button data-action="close">×</button></div><div class="modal-tabs">'+['GRAM','Stars','Подарком'].map(x=>'<button class="'+(state.modalTab===x?'selected':'')+'" data-modaltab="'+x+'">'+(x==='GRAM'?'💎':x==='Stars'?'⭐':'🎁')+' '+x+'</button>').join('')+'</div><label>Сумма пополнения</label><div class="amount">'+state.amount.toLocaleString('ru-RU')+' '+(state.modalTab==='GRAM'?'💎':state.modalTab==='Stars'?'⭐':'🎁')+'</div><div class="bonus">+50 ⭐ бонус</div><div class="presets">'+[50,100,500,1000].map(n=>'<button data-amount="'+n+'">+'+fmt(n)+' ⭐</button>').join('')+'</div>'+btn('Оплатить '+(state.modalTab==='Stars'?'звёздами':'') ,'pay','wide-primary')+section('Бонусы за пополнение')+'<div class="gift-grid">'+[['Алмаз','💎','95 ⭐'],['Новогодний кейс','🎁','190 ⭐']].map((g,i)=>giftTile(g,i)).join('')+'</div>'}
function showModal(html){$('#modal-content').innerHTML=html;$('#modal').classList.add('open')}
function render(){const pages={home,cases:casesPage,gifts:giftsPage,tasks,bonuses,profile,inventory,raffles};root.innerHTML=(pages[state.page]||home)();$('.balance').innerHTML='<i></i>'+fmt(state.balance);document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.tab===state.page));}
function go(p){state.page=p;state.filter='Все';render();window.scrollTo(0,0)}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2100)}
function action(a){if(a==='close'){$('#modal').classList.remove('open');return}
 if(a==='topup'){state.modalTab='Stars';state.amount=1000;showModal(topupModal());return}
 if(['home','cases','gifts','tasks','bonuses','profile','inventory','raffles'].includes(a)){go(a);return}
 if(a==='gram'){showModal('<h2>Баланс GRAM</h2><p>На балансе: '+state.gram+' 💎</p>'+btn('Пополнить','topup','wide-primary'));return}
 if(a.startsWith('case:')){showModal(caseDetail(+a.split(':')[1]));return}
 if(a.startsWith('gift:')){const g=gifts[+a.split(':')[1]]||gifts[9];showModal('<div class="detail-art">'+g[1]+'</div><h2>'+g[0]+'</h2><p>Стоимость: '+g[2]+'</p>'+btn('Пополнить баланс','topup','wide-primary'));return}
 if(a.startsWith('game:')){const g=games[+a.split(':')[1]];showModal('<div class="detail-art">'+g.icon+'</div><h2>'+g.name+'</h2><p>'+g.desc+'</p>'+btn('Играть','game-start','wide-primary'));return}
 if(a==='open-case'){const g=drops[Math.floor(Math.random()*drops.length)];state.inventory.push({name:g[0],icon:g[1],price:g[2]});showModal('<div class="detail-art">'+g[1]+'</div><h2>Тебе выпало!</h2><p>'+g[0]+'</p>'+btn('Забрать','close','wide-primary'));return}
 if(a==='promo'){const v=$('#promoCode')?.value?.trim();toast(v?'Проверка промокода будет подключена к серверу':'Введи промокод');return}
 if(a==='friends'){showModal('<div class="detail-art">🧲</div><h2>Приглашай друзей</h2><p>Получай доход с их игр. Реферальная ссылка будет доступна после подключения backend.</p>'+btn('Скопировать ссылку','copy','wide-primary'));return}
 if(a==='pay'){toast('Платёжный провайдер ещё не подключён');return}
 if(a.startsWith('day:')){toast('Награда дня будет доступна по календарю');return}
 if(a==='allcases'){go('cases');return}
 if(a==='raffle-join'||a==='battle'||a==='game-start'){toast('Игровая логика подключается отдельно от интерфейса');return}
 if(a==='copy'){const s='https://t.me/';navigator.clipboard?.writeText(s).then(()=>toast('Скопировано')).catch(()=>toast('Ссылка появится после настройки бота'));return}
 if(a==='sort'){toast('Сортировка: по популярности');return}
 if(a==='fast'||a==='sound'){toast('Настройка сохранена');return}
 if(a.startsWith('menu:')){showModal('<h2>'+a.slice(5)+'</h2><p>Раздел RubUP</p>'+btn('Закрыть','close','wide-primary'));return}
 if(a==='profile'){go('profile');return}
 toast('Раздел скоро будет доступен');
}
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-tab]');if(tab){go(tab.dataset.tab);return}
 const filter=e.target.closest('[data-filter]');if(filter){state.filter=filter.dataset.filter;render();return}
 const mt=e.target.closest('[data-modaltab]');if(mt){state.modalTab=mt.dataset.modaltab;showModal(topupModal());return}
 const am=e.target.closest('[data-amount]');if(am){state.amount=+am.dataset.amount;showModal(topupModal());return}
 const qty=e.target.closest('[data-qty]');if(qty){state.caseQty=+qty.dataset.qty;showModal(caseDetail(4));return}
 const b=e.target.closest('[data-action]');if(b){action(b.dataset.action);return}
});
document.addEventListener('input',e=>{if(e.target.id==='giftSearch'){const q=e.target.value.toLowerCase();document.querySelectorAll('.gift-tile').forEach(el=>{const g=gifts[Number(el.dataset.giftIndex)];el.style.display=(g?.[0].toLowerCase().includes(q)||!q)?'':'none'})}})
document.addEventListener('click',e=>{if(e.target.id==='modal')$('#modal').classList.remove('open')});
render();