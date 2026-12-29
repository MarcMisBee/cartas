// Mistu's quizz: runs a whole game from one phone. The clue plays in ../index.html (the page the printed QRs open),
// and the points come from ../juego.js, so both stay the same as with the normal camera.
const NOMBRE='Mistu’s quizz',KEY='mistus-partida',CFG='mistus-equipos';
const CATS={MI:['Música internacional','#2f6fed','#fff'],ME:['Música en español','#d62f2f','#fff'],BS:['Bandas sonoras','#ffd23f','#1b1722'],PE:['Películas','#1b8a4b','#fff'],HH:['Hechos históricos','#6b7280','#fff'],IN:['Inventos y cultura pop','#ff8a1f','#1b1722'],DE:['Deportes','#14b8b8','#1b1722'],SE:['Series de televisión','#7b3fb5','#fff'],AN:['Anuncios de televisión','#f06ba8','#1b1722'],VI:['Virales de internet','#a6d62b','#1b1722'],TE:['Tecnología','#1b1722','#fff']};
const TEAMC=['#ffd23f','#14b8b8','#f06ba8','#a6d62b','#ff8a1f','#6f9cff','#ff6b6b','#c79bf2'];
const REGLA={
  'Rivalidad':'Elige un rival. Los dos escribís un año antes de colocarla, y el más cercano gana 1 ficha.',
  'Todos juegan':'Todos escriben un año antes de colocarla. El más cercano gana 1 ficha.',
  'El más rápido':'El primer equipo que diga bien qué es gana 1 ficha.',
  'Apuesta':'Apuesta fichas antes de escuchar. Si aciertas el hueco, ganas otras tantas. Si fallas, las pierdes.',
  'Regalo envenenado':'Elige qué equipo la juega en su propia línea. La carta y los puntos son para él.',
  'Robo':'Si fallas, se la queda el primer equipo que la haya colocado bien en su línea, y suma 1 punto.',
  'Doble o nada':'Si aciertas el hueco, puedes plantarte o jugar otra carta. Si fallas la segunda, pierdes las dos.',
  'Intercambio':'Si aciertas el hueco, cambia una carta de tu línea por una de otro equipo, menos las iniciales.',
  'Contrarreloj':'Al acabar el audio tienes 10 segundos para colocarla. Si no llegas, cuenta como fallo.',
  'A ciegas':'Solo se escuchan los 10 primeros segundos.'};
const FICHAS=['Rivalidad','Todos juegan','El más rápido'];

const $=i=>document.getElementById(i);
let S=null,H=[],P=null,cfg={kind:'solo',deck:'qr',modo:'normal',names:[['',''],['',''],['',''],['','']]};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o){S=o.S;H=o.H||[]}}catch{}
try{const c=JSON.parse(localStorage.getItem(CFG));if(c&&c.names)cfg=c}catch{}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const save=()=>put(KEY,{S,H:H.slice(-40)});
function el(tag,text,cls,on){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(tag==='button')e.type='button';if(on)e.onclick=on;return e}
const press=(b,on)=>{b.setAttribute('aria-pressed',!!on);return b};
let tt;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3500)}
const fx=new Audio();function sound(ok){fx.src=ok?'../acierto.mp3':'../fallo.mp3';fx.play().catch(()=>{})}

// The phone must not go dark while people think.
let lock=null;async function awake(){try{if(S&&!lock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.onrelease=()=>lock=null}}catch{}}

/* ---------- Rules on top of juego.js ---------- */
// ganador() in ../juego.js: the target is not enough, the winner needs 2 points more than anyone else.
const alargue=()=>S.gana==null&&Math.max(...S.equipos.map(e=>e.p))>=S.meta;
const digital=()=>S.deck==='app';
const conFichas=()=>!digital()&&S.modo!=='experto';
const snap=()=>{H.push(JSON.parse(JSON.stringify(S)))};
function undo(){if(!H.length)return;S=H.pop();save();P=null;show('turn');toast('Jugada deshecha.')}

/* ---------- Screens ---------- */
const SCR=['home','setup','first','turn','cam','card','end'];
function show(id){
  if(id!=='cam')camOff();if(id!=='card')$('player').removeAttribute('src');
  SCR.forEach(s=>$(s).hidden=s!==id);({home,setup,first,turn,end}[id]||(()=>{}))();scrollTo(0,0);awake();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-open],[data-close]');if(!b)return;
  if(b.dataset.go)show(b.dataset.go);else if(b.dataset.open){edit();$('edit').showModal()}else b.closest('dialog').close();
});
// One rulebook for everything: reglas.html is the same text as the printed rules.
async function rules(){
  if(!$('ruleText').textContent)try{const r=await fetch('reglas.html');if(!r.ok)throw 0;$('ruleText').innerHTML=await r.text()}catch{$('ruleText').textContent=''}
}
document.querySelectorAll('[data-rules]').forEach(b=>b.onclick=async()=>{await rules();if(!$('ruleText').textContent)return toast('No se han podido abrir las normativas. Comprueba la conexión.');$('help').showModal();$('help').scrollTop=0});
rules();
$('edit').addEventListener('close',()=>{if(S)show(S.gana!=null?'end':'turn')});

function home(){
  $('brand').textContent=NOMBRE;
  const on=S&&S.gana==null;$('resume').hidden=!on;$('new').className=on?'':'main';
  $('new').textContent=on?'Empezar otra partida':'Empezar partida';
  if(on)$('resume').textContent='Seguir la partida';
}
{const y=[1933,1955,1969,1977,1984,1992,1999,2008,2016,2026];y.forEach((n,i)=>{const c=Object.values(CATS)[i],e=el('i',n);e.style.background=c[1];e.style.color=c[2];document.querySelector('.squares').append(e)})}
$('resume').onclick=()=>S.card?openCard(S.card,true):show('turn');
$('new').onclick=()=>show('setup');

async function share(text){
  const url=location.origin+location.pathname;
  try{if(navigator.share)return await navigator.share({title:NOMBRE,text,url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+' '+url);toast('Enlace copiado. Pégalo donde quieras.')}catch{toast(url)}
}
$('share').onclick=()=>share('¿Jugamos a '+NOMBRE+'?');

/* ---------- Setup ---------- */
function seg(box,opts,val,pick){box.textContent='';opts.forEach(([k,t])=>box.append(press(el('button',t,'',()=>pick(k)),k===val)))}
const nombre=(t,i)=>cfg.kind==='pair'?(t.map(x=>x.trim()).filter(Boolean).join(' y ')||'Pareja '+(i+1)):(t[0].trim()||'Jugador '+(i+1));
function setup(){
  const pair=cfg.kind==='pair';
  seg($('kind'),[['solo','Jugadores'],['pair','Parejas']],cfg.kind,k=>{
    if(k===cfg.kind)return;
    // Names already typed are kept: single players become pairs in order, and the other way round.
    const flat=(pair?cfg.names.flat():cfg.names.map(n=>n[0])).filter(x=>x.trim());cfg.kind=k;
    cfg.names=k==='pair'?Array.from({length:Math.max(2,Math.ceil(flat.length/2))},(_,i)=>[flat[2*i]||'',flat[2*i+1]||'']):Array.from({length:Math.min(8,Math.max(2,flat.length))},(_,i)=>[flat[i]||'','']);
    setup()});
  $('names').textContent='';
  cfg.names.forEach((n,i)=>{
    const r=el('div',null,'team'+(pair?' pair':'')),d=el('i',null,'dot'),box=el('div',null,'in');d.style.background=TEAMC[i];
    for(let k=0;k<(pair?2:1);k++){const x=el('input');x.maxLength=18;x.value=n[k];x.autocomplete='off';x.enterKeyHint='next';x.placeholder=pair?(k?'y…':'Pareja '+(i+1)):'Jugador '+(i+1);x.setAttribute('aria-label',(pair?'Pareja '+(i+1)+', persona '+(k+1):'Jugador '+(i+1)));x.oninput=()=>n[k]=x.value;
      x.onkeydown=e=>{if(e.key==='Enter'){const L=[...$('names').querySelectorAll('input')],q=L[L.indexOf(x)+1];q?q.focus():x.blur()}};box.append(x)}
    const q=el('button','×','x',()=>{cfg.names.splice(i,1);setup()});q.setAttribute('aria-label','Quitar '+nombre(n,i));q.disabled=cfg.names.length<=2;
    r.append(d,box,q);$('names').append(r)});
  $('add').textContent=pair?'Añadir pareja':'Añadir jugador';$('add').disabled=cfg.names.length>=8;
  seg($('deck'),[['qr','Impresas, con QR'],['app','Sin cartas']],cfg.deck,k=>{cfg.deck=k;setup()});
  $('deckInfo').textContent=cfg.deck==='qr'?'Escaneáis el QR de cada carta con la cámara.':'El móvil saca las cartas y lleva la línea de años de cada equipo. No hay cartas especiales.';
  seg($('modes'),Object.keys(MODOS).map(k=>[k,MODOS[k].n]),cfg.modo,k=>{cfg.modo=k;setup()});
  const m=MODOS[cfg.modo].meta;
  $('modeInfo').textContent=cfg.modo==='experto'?`Solo cuenta clavar el año exacto. Gana quien llega a ${m} con 2 de ventaja.`:`Cada carta bien colocada vale 1 punto. Gana quien llega a ${m} con 2 de ventaja.`;
  $('setupErr').textContent='';
}
$('add').onclick=()=>{cfg.names.push(['','']);setup();const L=$('names').querySelectorAll('.team');L[L.length-1].querySelector('input').focus()};
$('go').onclick=()=>{
  const N=cfg.names.map(nombre),dup=N.find((n,i)=>N.findIndex(x=>x.toLowerCase()===n.toLowerCase())!==i);
  if(dup){$('setupErr').textContent='Hay dos equipos que se llaman '+dup+'. Cambia uno para no confundirlos.';return}
  put(CFG,cfg);show('first');
};
function first(){
  const N=cfg.names.map(nombre);
  $('firstInfo').textContent=cfg.deck==='qr'&&cfg.modo!=='experto'?'Dad una carta normal a cada equipo. Empieza quien tenga la más antigua.':'Elegid quién va primero.';
  $('firstList').textContent='';N.forEach((n,i)=>$('firstList').append(el('button',n,'',()=>begin(i))));
}
$('random').onclick=()=>begin(Math.floor(Math.random()*cfg.names.length));
async function begin(t){
  const ex=cfg.modo==='experto',E=cfg.names.map((n,i)=>({n:nombre(n,i),p:0,f:cfg.deck==='app'||ex?0:2,line:[]})),used=[];
  if(cfg.deck==='app'&&!ex){
    document.querySelectorAll('#first button').forEach(b=>b.disabled=true);
    try{for(const e of E){const c=await draw(used);used.push(c);const a=await answer(c);e.line.push({y:+a.y,c:CARTAS[c].c})}}
    catch{toast('No hay conexión para sacar las cartas. Prueba otra vez.');show('first');document.querySelectorAll('#first button').forEach(b=>b.disabled=false);return}
    document.querySelectorAll('#first button').forEach(b=>b.disabled=false);
  }
  S={modo:cfg.modo,meta:MODOS[cfg.modo].meta,deck:cfg.deck,equipos:E,turno:t,gana:null,texto:'',used,log:[],card:null,doble:null};H=[];P=null;save();show('turn');
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}

/* ---------- Turn ---------- */
function rows(box,E,active){
  box.textContent='';E.forEach(e=>{const i=S.equipos.indexOf(e),r=el('div',null,'row'),d=el('i',null,'dot'),b=el('b',e.n);d.style.background=TEAMC[i];
    const extra=[];if(i===active)extra.push('Juega ahora');if(conFichas())extra.push(e.f+(e.f===1?' ficha':' fichas'));if(extra.length)b.append(el('small',extra.join(', ')));
    r.append(d,b,el('strong',e.p));box.append(r)});
}
function years(line,gap,pick){
  const b=el('div',null,'years');
  const hole=i=>{const h=press(el('button','+','',()=>pick(i)),gap===i);h.setAttribute('aria-label',i===0?'Antes de '+line[0].y:i===line.length?'Después de '+line[i-1].y:'Entre '+line[i-1].y+' y '+line[i].y);return h};
  if(pick)b.append(hole(0));
  line.forEach((c,i)=>{const s=el('span',c.y),k=CATS[c.c];s.style.background=k[1];s.style.color=k[2];b.append(s);if(pick)b.append(hole(i+1))});return b;
}
function turn(){
  const t=S.equipos[S.turno];
  $('last').textContent=S.texto;$('who').textContent=t.n;$('turnKick').textContent=S.doble?'Doble o nada, segunda carta de':'Turno de';
  $('lead2').hidden=!alargue();$('lead2').textContent=`Ya se ha llegado a ${S.meta}. Gana quien saque 2 puntos de ventaja.`;
  $('line').textContent='';if(digital()&&t.line.length)$('line').append(years(t.line));
  $('scan').textContent=S.card?'Volver a la carta':digital()?'Sacar carta':S.doble?'Escanear la segunda carta':'Escanear carta';
  $('undo').hidden=!H.length;$('goal').textContent=`A ${S.meta} puntos, con 2 de ventaja`;rows($('teams'),S.equipos,S.turno);
}
$('undo').onclick=$('undoEnd').onclick=undo;
$('scan').onclick=async()=>{
  if(S.card)return openCard(S.card,true);
  if(!digital())return camOn();
  $('scan').disabled=true;
  try{await openCard(await draw(S.used))}catch{toast('No hay conexión para sacar la carta. Prueba otra vez.')}
  $('scan').disabled=false;
};

/* ---------- Cards ---------- */
// Same scramble as in ../index.html: each answer is hidden with its own code.
async function answer(c){
  const r=await fetch('../r/'+c+'.txt');if(!r.ok)throw 0;
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob((await r.text()).trim()),(x,i)=>x.charCodeAt(0)^c.charCodeAt(i%4))));
}
async function draw(used){
  let L=Object.keys(CARTAS).filter(c=>CARTAS[c].r&&!used.includes(c));if(L.length<20)L=Object.keys(CARTAS).filter(c=>CARTAS[c].r);
  // Categories take turns by chance, so music does not fill half of the game.
  for(let n=0;n<40;n++){const ks=[...new Set(L.map(c=>CARTAS[c].c))],k=ks[Math.floor(Math.random()*ks.length)],M=L.filter(c=>CARTAS[c].c===k),c=M[Math.floor(Math.random()*M.length)];
    if(!(await answer(c)).e)return c;L=L.filter(x=>x!==c)}
  throw 0;
}
async function openCard(code,again){
  if(!again&&!digital()&&S.used.includes(code))toast('Ojo, esta carta ya ha salido en esta partida.');
  P={code,cat:CARTAS[code].c,ans:null,esp:'',stage:'listen',equipo:S.turno,ano:false,rival:null,fichas:1,gf:[],gap:null,seen:false};
  try{P.ans=await answer(code)}catch{if(digital())throw 0}
  if(P.ans&&P.ans.e&&!S.doble&&S.modo!=='experto'&&!digital())P.esp=P.ans.e;
  S.card=code;save();show('card');
  const f=$('player');f.onload=hook;f.src='../?'+code;f.style.background=CATS[P.cat][1];panel();
}
// Listens to the clue page, so the point buttons appear when the clue ends. If that page changes, "Apuntar ya" still works.
function hook(){
  try{
    const w=$('player').contentWindow,d=w.document,s=d.createElement('style');
    s.textContent='#ask,#rev{display:none!important}main{padding-top:14px!important;padding-bottom:10px!important}h1{font-size:26px!important}#play{width:min(38vw,34vh,170px)!important}#msg{min-height:0!important;margin:2px 0!important}#time{font-size:28px!important}';
    d.head.append(s);
    const done=()=>{if(P&&P.stage==='listen'){P.stage='choose';panel()}};
    w.audio.addEventListener('ended',()=>{done();countdown()});w.audio.addEventListener('pause',done);
  }catch{}
}
// "Contrarreloj" cards: 10 seconds to place the card once the clue ends.
function countdown(){
  if(!P||P.esp!=='Contrarreloj'||P.left!=null||P.stage!=='choose'||P.seen)return;
  const me=P;me.left=10;panel();
  const t=setInterval(()=>{if(P!==me||me.seen||me.stage!=='choose')return clearInterval(t);me.left--;$('left').textContent=leftText();if(!me.left){clearInterval(t);if(navigator.vibrate)navigator.vibrate([200,80,200])}},1000);
}
const leftText=()=>P.left?`Quedan ${P.left} segundos`:'¡Tiempo!';
$('cardBack').onclick=()=>{S.card=null;save();P=null;if(digital())show('turn');else camOn()};
const others=(points)=>S.equipos.map((e,i)=>[e,i]).filter(([e,i])=>i!==P.equipo&&(!points||e.p>0));
function chips(title,list,val,pick){const w=el('div'),b=el('div',null,'chips');w.append(el('p',title));w.style.cssText='display:grid;gap:8px';list.forEach(([k,t])=>b.append(press(el('button',t,'',()=>pick(k)),Array.isArray(val)?val.includes(k):val===k)));w.append(b);return w}
const canBet=()=>SIN_APUESTA.indexOf(P.esp)<0&&!S.doble&&S.modo!=='experto';

function panel(){
  const b=$('panel'),ex=S.modo==='experto',E=S.equipos,name=E[P.equipo].n;b.textContent='';$('cardWho').textContent=name;
  const listen=P.stage==='listen',again=()=>panel();
  if(P.esp&&(listen||P.stage==='choose')){
    const d=el('div',null,'esp');d.append(el('b',P.esp),el('br'),REGLA[P.esp]||'Leed su regla en la carta.');if(P.left!=null&&!P.seen){const c=el('p',leftText(),'left');c.id='left';d.append(c)}b.append(d);
    if(P.esp==='Regalo envenenado')b.append(chips('¿Quién la juega?',E.map((e,i)=>[i,e.n]),P.equipo,i=>{P.equipo=i;P.rival=null;again()}));
    if(P.esp==='Apuesta'){const mx=Math.min(3,E[P.equipo].f);P.fichas=Math.min(P.fichas,mx);b.append(mx?chips('Fichas que apuesta '+name,[1,2,3].slice(0,mx).map(n=>[n,n]),P.fichas,n=>{P.fichas=n;again()}):el('p',name+' no tiene fichas: se juega como una carta normal.'))}
  }
  // Without printed cards the phone checks the place in the line.
  if(digital()&&!ex&&!P.seen){
    b.append(el('p','¿Dónde va en vuestra línea?'),years(E[P.equipo].line,P.gap,i=>{P.gap=i;again()}));
    if(P.gap!=null&&!listen)b.append(el('p','Si alguien quiere apostar en contra, que lo diga ahora.','note'));
    const r=el('button','Revelar','main',reveal);r.disabled=P.gap==null;b.append(r);return;
  }
  if(P.seen)b.append(solution());
  if(listen){b.append(el('p','Escuchad la pista. Al acabar, apuntáis aquí.'),el('button','Apuntar ya','',()=>{P.stage='choose';again()}));return}
  if(P.stage==='choose'){
    if(!P.seen&&P.ans)b.append(el('button',P.sure?'¿Todo colocado y apostado? Toca otra vez':'Ver la respuesta','',()=>{if(!P.sure){P.sure=1;again();const me=P;setTimeout(()=>{if(P===me&&P.sure&&!P.seen){P.sure=0;if(P.stage==='choose')panel()}},4000)}else reveal()}));
    const g=el('div',null,'three');
    if(ex){g.append(el('button','Año exacto','main',()=>{P.ano=true;finish(true)}),el('button','No punto','nop',()=>finish(false)))}
    else{
      const ok=el('button','Punto','main',()=>go('si')),no=el('button','No punto','nop',()=>go('no')),rob=el('button','Te han robado','rob wide',()=>go('robo'));
      if(digital())(P.hit?no:ok).disabled=true;
      const can=!S.doble&&P.esp!=='Apuesta'&&P.esp!=='Doble o nada'&&(P.esp==='Robo'||others(true).length)&&!(digital()&&P.hit);
      g.append(ok,no);if(can)g.append(rob);
      b.append(g);
      if(!can&&canBet()&&!digital()&&!others(true).length)b.append(el('p','Todavía no se puede apostar en contra: hace falta tener al menos 1 punto.','note'));
      return;
    }
    b.append(g);return;
  }
  // Details of the result
  const si=P.stage==='si',robo=P.stage==='robo';
  b.append(el('h2',si?'Punto para '+name:robo?'¿Quién ha robado la carta a '+name+'?':name+' no suma'));
  if(si){
    if(P.esp==='Intercambio')b.append(el('p','Ahora cambia una carta de tu línea por una de otro equipo.','note'));
  }
  if(robo)b.append(chips(P.esp==='Robo'?'Suma 1 punto y se queda la carta.':E[P.equipo].p?'Se queda la carta y le quita 1 punto.':'Se queda la carta. '+name+' está a 0 y no pierde nada.',others(P.esp!=='Robo').map(([e,i])=>[i,e.n]),P.rival,i=>{P.rival=i;again()}));
  else if(canBet()&&others(true).length)b.append(chips(si?'¿Alguien apostó en contra? Su punto pasa a '+name+'.':'¿Alguien apostó y también falló? Pierde 1 punto.',[[null,'Nadie']].concat(others(true).map(([e,i])=>[i,e.n])),P.rival,i=>{P.rival=i;again()}));
  if(FICHAS.includes(P.esp))b.append(chips('¿Quién gana 1 ficha?'+(P.esp==='El más rápido'?'':' Si hay empate, marcad a todos.'),E.map((e,i)=>[i,e.n]),P.gf,i=>{P.gf=P.gf.includes(i)?P.gf.filter(x=>x!==i):P.esp==='El más rápido'?[i]:P.gf.concat(i);again()}));
  const row=el('div',null,'three'),back=el('button','Atrás','',()=>{P.stage='choose';P.rival=null;P.gf=[];again()});
  if(P.esp==='Doble o nada'&&si&&!S.doble){
    row.append(el('button','Se planta','main',()=>finish(true)),el('button','Arriesga con otra','nop',risk));back.className='wide';row.append(back);b.append(row);return;
  }
  const ok=el('button','Apuntar','main',()=>finish(si));ok.disabled=robo&&P.rival==null;row.append(back,ok);b.append(row);
}
// Marc, 29 Dec: a card in its place is 1 point, with nothing extra for the title or the year.
// When there is nothing more to ask (no bets possible, no tokens), one tap is enough.
function go(k){P.stage=k;P.rival=null;P.gf=[];sound(k==='si');quiet();
  const ask=k==='robo'||(canBet()&&others(true).length)||FICHAS.includes(P.esp)||(k==='si'&&(P.esp==='Intercambio'||P.esp==='Doble o nada'&&!S.doble));
  if(!ask)return finish(k==='si');
  panel();$('panel').scrollTop=0}
function quiet(){try{$('player').contentWindow.audio.pause()}catch{}}
function reveal(){
  P.seen=true;P.stage='choose';quiet();
  if(digital()&&S.modo!=='experto'){const L=S.equipos[P.equipo].line,y=+P.ans.y,i=P.gap;P.hit=(i===0||L[i-1].y<=y)&&(i===L.length||y<=L[i].y)}
  panel();$('panel').scrollTop=0;
}
function solution(){
  const a=P.ans,d=el('div',null,'ans'),t=el('div');let im=a.m;try{im=im||$('player').contentWindow.cover}catch{}
  t.append(el('strong',a.y),el('b',a.s),a.x||'');
  if(im){const g=el('img');g.alt='';g.referrerPolicy='no-referrer';g.onerror=()=>{g.remove();d.className='ans'};g.src=im;d.className='ans pic';d.append(g)}
  d.append(t);if(digital()&&P.hit!=null)d.append(el('p',P.hit?'Hueco correcto.':'Hueco equivocado.'));return d;
}
// "Doble o nada": the first card waits, and both are scored together after the second.
function risk(){snap();S.doble=1;S.used.push(P.code);S.card=null;S.texto='Primera carta acertada. Si aciertas la segunda, te llevas las dos.';save();P=null;show('turn')}
function finish(hueco){
  snap();
  const robo=P.stage==='robo',D=S.doble,j={equipo:P.equipo,especial:D?'Doble o nada':P.esp,hueco,que:false,ano:P.ano,rival:null,rivalAcierta:false,ladron:null,fichas:P.esp==='Apuesta'?P.fichas:0,segunda:null};
  if(D){j.hueco=true;j.segunda={hueco}}
  else if(robo&&P.esp==='Robo')j.ladron=P.rival;
  else{j.rival=P.rival;j.rivalAcierta=robo}
  const r=jugada(S,j);
  S.equipos=r.equipos.map((e,i)=>({n:e.n,p:e.p,f:e.f+(P.gf.includes(i)?1:0),line:S.equipos[i].line}));
  let text=r.texto;P.gf.forEach(i=>text+=' '+S.equipos[i].n+' gana 1 ficha.');
  if(S.modo==='experto')sound(hueco);
  if(digital()&&S.modo!=='experto'&&(hueco||robo)){const L=S.equipos[robo?P.rival:P.equipo].line;L.push({y:+P.ans.y,c:P.cat});L.sort((a,b)=>a.y-b.y)}
  S.log.push((P.ans?P.ans.s+' ('+P.ans.y+'). ':'')+text);
  S.texto=text;S.used.push(P.code);S.card=null;S.doble=null;S.turno=r.turno;S.gana=ganador(S.equipos,S.meta);P=null;save();show(S.gana!=null?'end':'turn');
}

/* ---------- Camera ---------- */
let stream=null,loop=0,asking=0;const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
function camOff(){asking++;clearTimeout(loop);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null}
async function camOn(){
  show('cam');camOff();const me=asking;$('torch').hidden=$('photo').hidden=true;$('camMsg').textContent='Abriendo la cámara…';
  try{
    if(!navigator.mediaDevices)throw{name:'none'};
    const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    if(me!==asking){s.getTracks().forEach(t=>t.stop());return}
    stream=s;$('video').srcObject=s;await $('video').play();$('camMsg').textContent='Apunta al QR de la carta.';
    const tr=s.getVideoTracks()[0],cap=tr.getCapabilities?tr.getCapabilities():{};
    if(cap.torch){let on=false;$('torch').hidden=false;$('torch').onclick=()=>{on=!on;tr.applyConstraints({advanced:[{torch:on}]}).catch(()=>{})}}
    look();
  }catch(e){
    if(me!==asking)return;
    $('photo').hidden=false;$('camMsg').textContent=e.name==='NotAllowedError'?'No hay permiso para usar la cámara. Actívalo en los ajustes del navegador o haz una foto al QR.':'No se ha podido abrir la cámara. Haz una foto al QR.';
  }
}
function look(){
  if(!stream)return;const v=$('video'),n=Math.min(v.videoWidth,v.videoHeight);
  if(n){cv.width=cv.height=Math.min(n,640);cx.drawImage(v,(v.videoWidth-n)/2,(v.videoHeight-n)/2,n,n,0,0,cv.width,cv.height);
    const q=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'dontInvert'});if(q&&q.data&&found(q.data))return}
  loop=setTimeout(look,90);
}
function found(t){
  const m=/\/cartas\/(?:index\.html)?\?([a-z0-9]{4})(?![a-z0-9])/i.exec(t),c=m&&m[1].toLowerCase();
  if(!c||!CARTAS[c]){$('camMsg').textContent='Ese QR no es de una carta del juego.';return false}
  if(navigator.vibrate)navigator.vibrate(60);camOff();openCard(c);return true;
}
$('camBack').onclick=()=>show('turn');
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value='';if(!f)return;$('camMsg').textContent='Leyendo la foto…';
  try{const im=await createImageBitmap(f);
    for(const size of [900,1600,500]){const k=Math.min(1,size/Math.max(im.width,im.height));cv.width=im.width*k;cv.height=im.height*k;cx.drawImage(im,0,0,cv.width,cv.height);
      const q=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);if(q&&q.data){found(q.data);return}}
  }catch{}
  $('camMsg').textContent='No veo el QR en la foto. Acércate más, con una sola carta, y repite.';
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(stream)camOff()}else{awake();if(!$('cam').hidden&&!stream&&$('photo').hidden)camOn()}
});

/* ---------- Fix points, end ---------- */
function edit(){
  const L=$('editList');L.textContent='';
  S.equipos.forEach((e,i)=>{
    const w=el('div',null,'fix'),x=el('input');x.value=e.n;x.maxLength=40;x.setAttribute('aria-label','Nombre de '+e.n);x.onchange=()=>{const n=x.value.trim();if(n){e.n=n;save()}else x.value=e.n};w.append(x);
    [['p','Puntos']].concat(conFichas()?[['f','Fichas']]:[]).forEach(([k,t])=>{
      const r=el('div',null,'step');r.append(el('span',t));
      const b=d=>{const q=el('button',d<0?'−':'+','',()=>{if(e[k]+d<0)return;snap();S.equipos[i][k]+=d;S.texto='Puntos corregidos a mano.';S.gana=ganador(S.equipos,S.meta);save();num.textContent=S.equipos[i][k]});q.setAttribute('aria-label',(d<0?'Quitar 1 de ':'Dar 1 de ')+t.toLowerCase()+' a '+e.n);return q},num=el('b',e[k]);
      num.setAttribute('aria-live','polite');r.append(b(-1),num,b(1));w.append(r)});
    L.append(w)});
  $('log').textContent='';S.log.forEach(t=>$('log').append(el('li',t)));$('log').parentNode.hidden=!S.log.length;
}
const rank=()=>[...S.equipos].sort((a,b)=>b.p-a.p);
function end(){$('winner').textContent=S.equipos[S.gana].n;rows($('rank'),rank(),-1);$('undoEnd').hidden=!H.length}
$('again').onclick=()=>show('first');
$('shareEnd').onclick=()=>share('Gana '+S.equipos[S.gana].n+'. '+rank().map(e=>e.n+' '+e.p).join(', ')+'.');

if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
show('home');
