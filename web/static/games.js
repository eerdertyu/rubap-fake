(function(){
'use strict';
const names={
 'Коровка':'crash','Ракетка':'plinko','Шторм':'slots','Рейс':'aviator',
 'Особняк':'mansion','Мины':'mines','Блэкджек':'blackjack'
};
const titles={crash:'Коровка',plinko:'Ракетка',slots:'Шторм',aviator:'Рейс',mansion:'Особняк',mines:'Мины',blackjack:'Блэкджек'};
const icons={crash:'🐮🚀',plinko:'🚀',slots:'🎰',aviator:'✈️',mansion:'🏚️',mines:'💣',blackjack:'🂡'};
const tg=window.Telegram&&window.Telegram.WebApp;
const initData=tg&&tg.initData||'';
let current=null,session=null,socket=null,bet=100,mineCount=3,opened=[],busy=false;
const $=id=>document.getElementById(id);
function money(v){return (Number(v||0)/100).toFixed(2)}
async function api(path,body){
 const opts={method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Telegram-Init-Data':initData}};
 if(body)opts.body=JSON.stringify(body);
 const res=await fetch('/api'+path,opts);let data={};try{data=await res.json()}catch(e){}
 if(!res.ok)throw new Error(data.error||('HTTP '+res.status));return data;
}
function toast(msg){const el=$('arcadeToast');if(el){el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300)}}
function showShell(game){
 current=game;session=null;opened=[];busy=false;
 document.querySelectorAll('#gamesScreen,#casesScreen,#earnScreen,#bonusesScreen,#rocketGameScreen,#upgraderScreen,#caseDetailScreen,#caseDropPopup').forEach(el=>{if(el)el.hidden=true});
 let root=$('rubupArcadeScreen');
 if(!root){root=document.createElement('section');root.id='rubupArcadeScreen';root.className='rubup-arcade';root.hidden=true;document.body.insertBefore(root,document.querySelector('.bottom-nav'));}
 root.hidden=false;
 root.innerHTML='<header class="arcade-head"><button class="arcade-back" id="arcadeBack">‹ Назад</button><div class="arcade-brand">Rub<span>UP</span></div><div class="arcade-balance" id="arcadeBalance">⭐ Demo</div></header>'+
 '<div class="arcade-title"><div class="arcade-icon">'+icons[game]+'</div><div><h1>'+titles[game]+'</h1><p>Демо-раунд · виртуальные единицы</p></div></div>'+
 '<div class="arcade-stage" id="arcadeStage"></div><div class="arcade-controls" id="arcadeControls"></div>'+
 '<div class="arcade-result" id="arcadeResult" aria-live="polite">Готов к игре</div><div class="arcade-toast" id="arcadeToast"></div>'+
 '<div class="arcade-footnote">Только демонстрационный баланс. Пополнение и вывод денежных средств отключены.</div>';
 $('arcadeBack').onclick=back;
 const stage=$('arcadeStage'),controls=$('arcadeControls');
 if(game==='mines'){
  stage.innerHTML='<div class="arcade-mult" id="mineMult">1.00×</div><div class="arcade-grid" id="mineGrid">'+Array.from({length:25},(_,i)=>'<button class="mine-cell" data-cell="'+i+'" disabled>?</button>').join('')+'</div>';
  controls.innerHTML=betControls()+'<label class="arcade-label">Количество мин<select id="mineCount"><option>1</option><option selected>3</option><option>5</option><option>8</option><option>12</option><option>18</option><option>24</option></select></label><button class="arcade-primary" id="mineStart">Начать игру</button><button class="arcade-secondary" id="mineCash" disabled>Забрать выигрыш</button>';
  $('mineStart').onclick=startMines;$('mineCash').onclick=cashMines;
  $('mineGrid').onclick=e=>{const b=e.target.closest('[data-cell]');if(b&&!b.disabled)pickMine(Number(b.dataset.cell));};
 }else if(game==='crash'){
  stage.innerHTML='<div class="crash-stars">✦　·　✧　　✦</div><div class="crash-cow">🐮🚀</div><div class="arcade-mult" id="crashMult">1.00×</div><div class="crash-track"><span id="crashRocket">🚀</span></div><div id="crashState" class="arcade-muted">Ожидание запуска</div>';
  controls.innerHTML=betControls()+'<button class="arcade-primary" id="crashStart">Начать раунд</button><button class="arcade-secondary" id="crashCash" disabled>Забрать</button>';
  $('crashStart').onclick=startCrash;$('crashCash').onclick=cashCrash;connectSocket();
 }else{
  let stageContent='';
  if(game==='plinko')stageContent='<div class="plinko-board"><div class="plinko-ball" id="plinkoBall">🚀</div><div class="plinko-pegs">'+Array.from({length:35},(_,i)=>'<i></i>').join('')+'</div><div class="plinko-bins"><b>0.2×</b><b>0.5×</b><b>0.8×</b><b>1×</b><b>1.5×</b><b>2×</b><b>3×</b><b>5×</b></div></div>';
  if(game==='slots')stageContent='<div class="slot-grid" id="slotGrid">'+Array.from({length:30},()=>'<span>🎩</span>').join('')+'</div><div class="arcade-muted">Пять рядов · шесть барабанов</div>';
  if(game==='aviator')stageContent='<div class="aviator-scene"><div class="aviator-cloud">☁️　　　☁️</div><div class="aviator-plane">✈️</div><div class="arcade-mult" id="aviatorMult">Выбери коэффициент</div><div class="aviator-island">🌴　🌊　🏝️</div></div>';
  if(game==='mansion')stageContent='<div class="mansion-scene"><div class="mansion-art">🏚️</div><div class="arcade-mult" id="mansionResult">Три десятка шансов из ста — опасность</div><div class="mansion-doors">🚪　🚪　🚪</div></div>';
  if(game==='blackjack')stageContent='<div class="blackjack-table"><div>ДИЛЕР <strong id="dealerCards">🂠 🂠</strong><small id="dealerTotal">—</small></div><div class="blackjack-player">ТЫ <strong id="playerCards">🂠 🂠</strong><small id="playerTotal">—</small></div></div>';
  stage.innerHTML=stageContent;
  let extra=game==='aviator'?'<label class="arcade-label">Автовывод при коэффициенте<input id="aviatorTarget" type="number" min="1.01" max="10" step=".01" value="2.00"></label>':'';
  const action={plinko:'Запустить ракету',slots:'Крутить барабаны',aviator:'Взлететь',mansion:'Открыть дверь',blackjack:'Раздать карты'}[game];
  controls.innerHTML=betControls()+extra+'<button class="arcade-primary" id="arcadePlay">'+action+'</button>';
  $('arcadePlay').onclick=playArcade;
 }
 refreshBalance();
}
function betControls(){return '<label class="arcade-label">Ставка (демо)<input id="arcadeBet" type="number" min="1" max="100000" step="1" value="100"></label><div class="arcade-quick"><button data-bet="50">50</button><button data-bet="100">100</button><button data-bet="500">500</button><button data-bet="1000">1 000</button></div>'}
function readBet(){const v=Number($('arcadeBet').value);if(!Number.isInteger(v)||v<1||v>100000)throw Error('Ставка должна быть от 1 до 100 000');return v*100}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bet]');if(b&&current){$('arcadeBet').value=b.dataset.bet}});
function back(){if(socket){socket.disconnect();socket=null}current=null;const root=$('rubupArcadeScreen');if(root)root.hidden=true;$('gamesScreen').hidden=false;document.querySelectorAll('.bottom-nav .nav-item').forEach(b=>{const a=b.dataset.tab==='games';b.classList.toggle('active',a);if(a)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});}
function connectSocket(){
 if(!window.io||!initData)return;
 socket=window.io({auth:{init_data:initData},transports:['websocket','polling']});
 socket.on('crash:tick',d=>{if(!session||d.session_id!==session)return;$('crashMult').textContent=Number(d.multiplier).toFixed(2)+'×';$('crashRocket').style.transform='translate('+Math.min(70,d.multiplier*7)+'px,-'+Math.min(55,d.multiplier*5)+'px)';});
 socket.on('crash:ended',d=>{if(d.session_id!==session)return;$('crashState').textContent='КРАШ!';$('crashCash').disabled=true;$('crashStart').disabled=false;$('arcadeResult').textContent='Раунд завершён — ставка потеряна';session=null;refreshBalance()});
}
async function refreshBalance(){try{const d=await api('/wallet');const w=d.wallets.find(x=>x.id===1)||d.wallets[0];$('arcadeBalance').textContent=w?('Баланс '+money(w.balance_minor)+' '+w.symbol):'Demo';}catch(e){$('arcadeBalance').textContent='Демо-режим';}}
function setBusy(on){busy=on;const b=$('arcadePlay')||$('mineStart')||$('crashStart');if(b)b.disabled=on}
function showResult(text,good){$('arcadeResult').textContent=text;$('arcadeResult').classList.toggle('is-win',!!good)}
async function startMines(){
 try{setBusy(true);bet=readBet();mineCount=Number($('mineCount').value);const d=await api('/games/mines/start',{bet_minor:bet,mine_count:mineCount});session=d.session_id;opened=[];$('mineGrid').querySelectorAll('button').forEach(b=>{b.disabled=false;b.textContent='?';b.className='mine-cell'});$('mineCash').disabled=true;$('mineMult').textContent='1.00×';showResult('Выбирай безопасные клетки',false);$('mineStart').disabled=true;refreshBalance()}catch(e){toast(e.message);$('mineStart').disabled=false;}finally{busy=false;}}
async function pickMine(cell){
 if(!session||busy||opened.includes(cell))return;busy=true;
 try{const d=await api('/games/mines/pick',{session_id:session,cell});opened=d.opened||[];
 const b=$('mineGrid').querySelector('[data-cell="'+cell+'"]');b.disabled=true;
 if(d.result==='mine'){b.textContent='💣';b.classList.add('is-mine');(d.mines||[]).forEach(i=>{const x=$('mineGrid').querySelector('[data-cell="'+i+'"]');x.textContent='💣';x.classList.add('is-mine');x.disabled=true});showResult('Бомба! Раунд проигран',false);session=null;$('mineStart').disabled=false;$('mineCash').disabled=true;refreshBalance();}
 else{b.textContent='💎';b.classList.add('is-safe');$('mineMult').textContent=Number(d.multiplier).toFixed(2)+'×';$('mineCash').disabled=false;showResult('Безопасно! Можешь продолжить или забрать',true);}
 }catch(e){toast(e.message)}finally{busy=false}
}
async function cashMines(){if(!session)return;try{const d=await api('/games/mines/cashout',{session_id:session});session=null;$('mineCash').disabled=true;$('mineStart').disabled=false;showResult('Забрано '+money(d.payout_minor)+' демо-ед.',true);refreshBalance()}catch(e){toast(e.message)}}
async function startCrash(){
 try{setBusy(true);bet=readBet();const d=await api('/games/crash/start',{bet_minor:bet});session=d.session_id;$('crashMult').textContent='1.00×';$('crashState').textContent='РАУНД ИДЁТ';$('crashCash').disabled=false;$('crashStart').disabled=true;refreshBalance()}catch(e){toast(e.message);$('crashStart').disabled=false;}finally{busy=false}}
async function cashCrash(){if(!session)return;try{const d=await api('/games/crash/cashout',{session_id:session});session=null;$('crashCash').disabled=true;$('crashStart').disabled=false;showResult('Забрано '+money(d.payout_minor)+' · '+d.multiplier.toFixed(2)+'×',true);$('crashState').textContent='ВЫ ЗАБРАЛИ';refreshBalance()}catch(e){toast(e.message)}}
async function playArcade(){
 if(busy)return;try{setBusy(true);bet=readBet();const body={game:current,bet_minor:bet};if(current==='aviator')body.target=Number($('aviatorTarget').value||2);
 const d=await api('/games/arcade/round',body);const won=d.payout_minor>bet;
 if(current==='plinko'){$('plinkoBall').classList.remove('drop');void $('plinkoBall').offsetWidth;$('plinkoBall').classList.add('drop');}
 if(current==='slots'){$('slotGrid').innerHTML=d.grid.flat().map((x,i)=>'<span class="'+(d.wins.some(w=>w.row===Math.floor(i/6)&&i%6>=w.start&&i%6<w.start+w.count)?'win':'')+'">'+x+'</span>').join('');}
 if(current==='aviator'){$('aviatorMult').textContent=d.flight_limit.toFixed(2)+'× · '+(d.multiplier?'Успешная посадка':'Самолёт улетел');}
 if(current==='mansion'){$('mansionResult').textContent=d.room+' · '+(d.monster?'👹 МОНСТР!':'Комната чистая · 1.35×');}
 if(current==='blackjack'){$('playerCards').textContent=d.player.map(cardName).join(' ');$('dealerCards').textContent=d.dealer.map(cardName).join(' ');$('playerTotal').textContent='Итого '+d.player_total;$('dealerTotal').textContent='Итого '+d.dealer_total;}
 showResult((won?'Выигрыш: ':'Проигрыш: ')+money(d.payout_minor)+' · множитель '+Number(d.multiplier).toFixed(2)+'×',won);refreshBalance();
 }catch(e){toast(e.message)}finally{busy=false;const b=$('arcadePlay');if(b)b.disabled=false;}
}
function cardName(n){return n===11?'A':String(n)}
document.addEventListener('click',e=>{
 const tile=e.target.closest('[data-coming-game]');if(!tile)return;
 const name=tile.getAttribute('data-coming-game'),game=names[name];
 if(!game)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(!initData){alert('Открой игру внутри Telegram Mini App, чтобы использовать демо-баланс.');return}
 showShell(game);
},true);
if(!document.querySelector('script[data-socket-client]')){
 const sc=document.createElement('script');sc.src='https://cdn.socket.io/4.7.5/socket.io.min.js';sc.dataset.socketClient='1';document.head.appendChild(sc);
}
})();
