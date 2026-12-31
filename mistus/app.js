// Mistu's quizz: runs a whole game from one phone. The clue plays in ../index.html (the page the printed QRs open),
// and the points come from ../juego.js, so both stay the same as with the normal camera.
const NOMBRE='Mistu’s quizz',KEY='mistus-partida',CFG='mistus-equipos';
const CATS={MI:['Música internacional','#2f6fed','#fff'],ME:['Música en español','#d62f2f','#fff'],MC:['Música en catalán','#8b5a2b','#fff'],BS:['Bandas sonoras','#ffd23f','#1b1722'],PE:['Películas','#1b8a4b','#fff'],HH:['Hechos históricos','#6b7280','#fff'],IN:['Inventos y cultura pop','#ff8a1f','#1b1722'],DE:['Deportes','#14b8b8','#1b1722'],SE:['Series de televisión','#7b3fb5','#fff'],AN:['Anuncios de televisión','#f06ba8','#1b1722'],VI:['Virales de internet','#a6d62b','#1b1722'],TE:['Tecnología','#1b1722','#fff']};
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
const num0=n=>String(n).replace('-','−');
const conFichas=()=>S.modo!=='experto'&&(!digital()||!!S.esp);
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
  const on=S&&S.gana==null;$('resume').hidden=!on;$('new').className=on?'two':'main two';
  if(on)$('resume').textContent='Seguir la partida';
}
{const y=[1933,1955,1969,1977,1984,1992,1999,2008,2016,2026];y.forEach((n,i)=>{const c=Object.values(CATS)[i],e=el('i',n);e.style.background=c[1];e.style.color=c[2];document.querySelector('.squares').append(e)})}
$('resume').onclick=()=>S.card?openCard(S.card,true):show('turn');
$('new').onclick=()=>{cfg.deck='app';show('setup')};
$('newQr').onclick=()=>{cfg.deck='qr';show('setup')};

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
  $('deckInfo').textContent=cfg.deck==='qr'?'Con las cartas impresas: escaneáis el QR de cada una.':'Solo con el móvil: las cartas salen al azar y suenan solas, sin escanear nada.';
  const esp=cfg.deck==='app'&&cfg.modo!=='experto';$('espBox').hidden=!esp;
  seg($('esps'),[[true,'Con especiales'],[false,'Sin especiales']],cfg.esp!==false,k=>{cfg.esp=k;setup()});
  // Marc, 30 Dec: each game is played with the categories the group chooses. The phone remembers them.
  $('catBox').hidden=cfg.deck!=='app';$('cats').textContent='';const on=elegidas(),total=Object.keys(CATS).length;
  Object.keys(CATS).forEach(k=>{const b=press(el('button',CATS[k][0],'',()=>{cfg.cats=on.includes(k)?on.filter(x=>x!==k):on.concat(k);cfg.known=Object.keys(CATS);setup()}),on.includes(k));if(on.includes(k)){b.style.background=b.style.borderColor=CATS[k][1];b.style.color=CATS[k][2]}$('cats').append(b)});
  const n=Object.keys(CARTAS).filter(c=>on.includes(CARTAS[c].c)).length;
  $('catInfo').textContent=!on.length?'Elige al menos una categoría.':on.length===total?`Todas: ${n} cartas. Toca las que no queráis para quitarlas.`:`${on.length} de ${total} categorías, ${n} cartas.`;
  $('allCats').hidden=on.length===total;
  seg($('modes'),Object.keys(MODOS).map(k=>[k,MODOS[k].n]),cfg.modo,k=>{cfg.modo=k;setup()});
  const m=MODOS[cfg.modo].meta;
  $('modeInfo').textContent=cfg.modo==='experto'?`Solo cuenta clavar el año exacto. Gana quien llega a ${m} con 2 de ventaja.`:`Cada carta bien colocada vale 1 punto. Gana quien llega a ${m} con 2 de ventaja.`;
  $('setupErr').textContent='';
}
// A category added after the group made its choice starts switched on.
const elegidas=()=>{if(!cfg.cats)return Object.keys(CATS);const known=cfg.known||Object.keys(CATS).filter(k=>k!=='MC');return cfg.cats.concat(Object.keys(CATS).filter(k=>!known.includes(k)&&!cfg.cats.includes(k)))};
$('allCats').onclick=()=>{cfg.cats=null;setup()};
$('add').onclick=()=>{cfg.names.push(['','']);setup();const L=$('names').querySelectorAll('.team');L[L.length-1].querySelector('input').focus()};
$('go').onclick=()=>{
  const N=cfg.names.map(nombre),dup=N.find((n,i)=>N.findIndex(x=>x.toLowerCase()===n.toLowerCase())!==i);
  if(dup){$('setupErr').textContent='Hay dos equipos que se llaman '+dup+'. Cambia uno para no confundirlos.';return}
  if(cfg.deck==='app'&&!elegidas().length){$('setupErr').textContent='Elige al menos una categoría para jugar.';return}
  put(CFG,cfg);show('first');
};
function first(){
  const N=cfg.names.map(nombre);
  $('firstInfo').textContent=cfg.deck==='qr'&&cfg.modo!=='experto'?'Dad una carta normal a cada equipo. Empieza quien tenga la más antigua.':'Elegid quién va primero.';
  $('lose').hidden=!(S&&S.gana==null);
  $('firstList').textContent='';N.forEach((n,i)=>$('firstList').append(el('button',n,'',()=>begin(i))));
}
$('random').onclick=()=>begin(Math.floor(Math.random()*cfg.names.length));
async function begin(t){
  const ex=cfg.modo==='experto',E=cfg.names.map((n,i)=>({n:nombre(n,i),p:0,f:ex||(cfg.deck==='app'&&cfg.esp===false)?0:2,line:[]})),used=[];
  if(cfg.deck==='app'&&!ex){
    document.querySelectorAll('#first button').forEach(b=>b.disabled=true);
    try{for(const e of E){const c=draw(used,'',elegidas());used.push(c);const a=await answer(c);e.line.push({y:+a.y,c:CARTAS[c].c,i:1})}}
    catch{toast('No hay conexión para sacar las cartas. Prueba otra vez.');show('first');document.querySelectorAll('#first button').forEach(b=>b.disabled=false);return}
    document.querySelectorAll('#first button').forEach(b=>b.disabled=false);
  }
  S={modo:cfg.modo,meta:MODOS[cfg.modo].meta,deck:cfg.deck,esp:cfg.esp!==false,cats:elegidas(),equipos:E,turno:t,gana:null,texto:'',used,log:[],card:null,doble:null};H=[];P=null;save();if(digital())await next();else show('turn');
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}

/* ---------- Turn ---------- */
function rows(box,E,active){
  box.textContent='';E.forEach(e=>{const i=S.equipos.indexOf(e),r=el('div',null,'row'),d=el('i',null,'dot'),b=el('b',e.n);d.style.background=TEAMC[i];
    const extra=[];if(i===active)extra.push('Juega ahora');if(conFichas())extra.push(e.f+(e.f===1?' ficha':' fichas'));if(extra.length)b.append(el('small',extra.join(', ')));
    r.append(d,b,el('strong',num0(e.p)));box.append(r)});
}
function years(line,gap,pick){
  const b=el('div',null,'years'+(line.length>4?' many':''));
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
  $('scan').disabled=true;await next();$('scan').disabled=false;
};
// Playing with the phone only: deals the next card and starts it.
async function next(){
  const n=S.used.length-S.equipos.length,esp=S.esp&&S.modo!=='experto'&&!S.doble&&!S.ultEsp&&n>=1&&Math.random()<.25;
  try{await openCard(draw(S.used,esp?tipo():'',S.cats))}catch{show('turn');toast('No hay conexión para sacar la carta. Prueba otra vez.')}
}

/* ---------- Cards ---------- */
// Same scramble as in ../index.html: each answer is hidden with its own code.
async function answer(c){
  const r=await fetch('../r/'+c+'.txt');if(!r.ok)throw 0;
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob((await r.text()).trim()),(x,i)=>x.charCodeAt(0)^c.charCodeAt(i%4))));
}
const TIPO={};Object.keys(ESPECIALES).forEach(t=>ESPECIALES[t].split(' ').forEach(c=>TIPO[c]=t));
// How many of each special go in a deck of 100 cards, as in the rules.
const PESO={'Rivalidad':3,'El más rápido':3,'Todos juegan':3,'Contrarreloj':2,'A ciegas':2,'Apuesta':2,'Regalo envenenado':2,'Doble o nada':1,'Robo':1,'Intercambio':1};
const azar=L=>L[Math.floor(Math.random()*L.length)];
const mazo=(t,cats)=>Object.keys(CARTAS).filter(c=>CARTAS[c].r&&(TIPO[c]||'')===t&&(!cats||cats.includes(CARTAS[c].c)));
// Only kinds that still have cards in the chosen categories. With none left, a normal card comes out.
const tipo=()=>azar(Object.keys(PESO).filter(t=>mazo(t,S.cats).some(c=>!S.used.includes(c))).flatMap(t=>Array(PESO[t]).fill(t)))||'';
// Cards from earlier games wait until the rest have come out.
const VISTAS='mistus-vistas';let vistas=S?[...S.used]:[];try{vistas=JSON.parse(localStorage.getItem(VISTAS))||vistas}catch{}
function draw(used,t,cats){
  const all=mazo(t,cats),left=all.filter(c=>!used.includes(c)),fresh=left.filter(c=>!vistas.includes(c));
  if(!fresh.length)vistas=vistas.filter(c=>!all.includes(c));
  const L=fresh.length?fresh:left.length?left:all;
  // Every chosen category has the same chance, so music does not fill half of the game.
  const k=azar([...new Set(L.map(c=>CARTAS[c].c))]),card=azar(L.filter(c=>CARTAS[c].c===k));
  vistas.push(card);put(VISTAS,vistas);return card;
}
async function openCard(code,again){
  if(!again&&!digital()&&S.used.includes(code))toast('Ojo, esta carta ya ha salido en esta partida.');
  P={code,cat:CARTAS[code].c,ans:null,esp:'',stage:'listen',equipo:S.turno,ano:false,rival:null,fichas:1,gf:[],gap:null,seen:false,rgap:null,ys:{},robos:{},swap:[null,null],auto:digital()&&!again};
  try{P.ans=await answer(code)}catch{if(digital())throw 0}
  if(P.ans&&P.ans.e&&!S.doble&&S.modo!=='experto'&&(!digital()||S.esp))P.esp=P.ans.e;
  S.card=code;save();show('card');
  const f=$('player');f.onload=hook;f.src='../?'+code;f.style.background=CATS[P.cat][1];panel();
}
// Listens to the clue page, so the point buttons appear when the clue ends. If that page changes, "Apuntar ya" still works.
function hook(){
  try{
    const w=$('player').contentWindow;if(!w.audio||!w.btn)return;  // the frame is still empty; onload comes again
    const d=w.document,s=d.createElement('style');
    s.textContent='#ask,#rev{display:none!important}main{padding-top:14px!important;padding-bottom:10px!important}h1{font-size:26px!important}#play{width:min(38vw,34vh,170px)!important}#msg{min-height:0!important;margin:2px 0!important}#time{font-size:28px!important}@media(max-height:245px){main>small{display:none}}';
    d.head.append(s);
    const done=()=>{if(P&&P.stage==='listen'){P.stage='choose';panel()}};
    if(P&&P.auto){const me=P;let n=0;const t=setInterval(()=>{if(P!==me||me.seen||++n>80||!w.audio.paused)return clearInterval(t);if(!w.btn.disabled&&w.audio.getAttribute('src')){clearInterval(t);w.start()}},100)}
    w.audio.addEventListener('ended',()=>{done();countdown()});w.audio.addEventListener('pause',done);
  }catch{}
}
// "Contrarreloj" cards: 10 seconds to place the card once the clue ends.
function countdown(){
  if(!P||P.esp!=='Contrarreloj'||P.left!=null||P.stage!=='choose'||P.seen)return;
  const me=P;me.left=10;panel();
  const t=setInterval(()=>{if(P!==me||me.seen||me.stage!=='choose')return clearInterval(t);me.left--;$('left').textContent=leftText();if(!me.left){clearInterval(t);if(digital()){me.late=true;panel()}if(navigator.vibrate)navigator.vibrate([200,80,200])}},1000);
}
const leftText=()=>P.left?`Quedan ${P.left} segundos`:'¡Tiempo!';
$('cardBack').onclick=()=>{if(digital()){P=null;return show('turn')}S.card=null;save();P=null;camOn()};
// Marc, 31 Dec: everybody can always bet, also with 0 points. A lost bet always costs 1 point, so points can go below 0.
const others=()=>S.equipos.map((e,i)=>[e,i]).filter(([e,i])=>i!==P.equipo);
function chips(title,list,val,pick){const w=el('div'),b=el('div',null,'chips');w.append(el('p',title));w.style.cssText='display:grid;gap:8px';list.forEach(([k,t])=>b.append(press(el('button',t,'',()=>pick(k)),Array.isArray(val)?val.includes(k):val===k)));w.append(b);return w}
const canBet=()=>SIN_APUESTA.indexOf(P.esp)<0&&!S.doble&&S.modo!=='experto';

function panel(){
  const b=$('panel'),ex=S.modo==='experto',E=S.equipos,name=E[P.equipo].n;b.textContent='';$('cardWho').textContent=name;$('cardBack').textContent=digital()?'Marcador':'Otra carta';
  $('score').textContent='';E.forEach((e,i)=>{const s=el('span',e.n+' ',i===P.equipo?'on':'');s.append(el('b',num0(e.p)));$('score').append(s)});
  const listen=P.stage==='listen',again=()=>panel();
  if(P.esp&&!(P.seen&&digital())&&(listen||P.stage==='choose')){
    const d=el('div',null,'esp');d.append(el('b',P.esp),el('br'),REGLA[P.esp]||'Leed su regla en la carta.');if(P.left!=null&&!P.seen){const c=el('p',leftText(),'left');c.id='left';d.append(c)}b.append(d);
    if(P.esp==='Regalo envenenado')b.append(chips('¿Quién la juega?',E.map((e,i)=>[i,e.n]),P.equipo,i=>{P.equipo=i;P.rival=P.gap=P.rgap=null;again()}));
    if(P.esp==='Apuesta'){const mx=Math.min(3,E[P.equipo].f);P.fichas=Math.min(P.fichas,mx);b.append(mx?chips('Fichas que apuesta '+name,[1,2,3].slice(0,mx).map(n=>[n,n]),P.fichas,n=>{P.fichas=n;again()}):el('p',name+' no tiene fichas: se juega como una carta normal.'))}
  }
  if(digital()&&!ex)return movil(b);
  if(P.seen)b.append(solution());
  if(listen){b.append(el('p','Escuchad la pista. Al acabar, apuntáis aquí.'),el('button','Apuntar ya','',()=>{P.stage='choose';again()}));return}
  if(P.stage==='choose'){
    if(!P.seen&&P.ans)b.append(el('button',P.sure?'¿Todo colocado y apostado? Toca otra vez':'Ver la respuesta','',()=>{if(!P.sure&&!digital()){P.sure=1;again();const me=P;setTimeout(()=>{if(P===me&&P.sure&&!P.seen){P.sure=0;if(P.stage==='choose')panel()}},4000)}else reveal()}));
    const g=el('div',null,'three');
    if(ex){g.append(el('button','Año exacto','main',()=>{P.ano=true;finish(true)}),el('button','No punto','nop',()=>finish(false)))}
    else{
      const ok=el('button','Punto','main',()=>go('si')),no=el('button','No punto','nop',()=>go('no')),rob=el('button','Te han robado','rob wide',()=>go('robo'));
      const can=!S.doble&&P.esp!=='Apuesta'&&P.esp!=='Doble o nada';
      g.append(ok,no);if(can)g.append(rob);
      b.append(g);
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
  if(robo)b.append(chips(P.esp==='Robo'?'Suma 1 punto y se queda la carta.':'Se queda la carta y le quita 1 punto.',others().map(([e,i])=>[i,e.n]),P.rival,i=>{P.rival=i;again()}));
  else if(canBet())b.append(chips(si?'¿Alguien apostó en contra? Pierde 1 punto, que pasa a '+name+'.':'¿Alguien apostó y también falló? Pierde 1 punto.',[[null,'Nadie']].concat(others().map(([e,i])=>[i,e.n])),P.rival,i=>{P.rival=i;again()}));
  if(FICHAS.includes(P.esp))b.append(chips('¿Quién gana 1 ficha?'+(P.esp==='El más rápido'?'':' Si hay empate, marcad a todos.'),E.map((e,i)=>[i,e.n]),P.gf,i=>{P.gf=P.gf.includes(i)?P.gf.filter(x=>x!==i):P.esp==='El más rápido'?[i]:P.gf.concat(i);again()}));
  const row=el('div',null,'three'),back=el('button','Atrás','',()=>{P.stage='choose';P.rival=null;P.gf=[];again()});
  if(P.esp==='Doble o nada'&&si&&!S.doble){
    row.append(el('button','Se planta','main',()=>finish(true)),el('button','Arriesga con otra','nop',risk));back.className='wide';row.append(back);b.append(row);return;
  }
  const ok=el('button','Apuntar','main',()=>finish(si));ok.disabled=robo&&P.rival==null;row.append(back,ok);b.append(row);
}
/* ---------- Without printed cards: the phone knows the year, so it checks everything and only asks what it cannot know ---------- */
const fits=(L,i,y)=>i!=null&&(i===0||L[i-1].y<=y)&&(i===L.length||y<=L[i].y);
const izquierda=()=>S.equipos.map((e,k)=>(P.equipo+k)%S.equipos.length).slice(1);
function movil(b){
  const E=S.equipos,me=E[P.equipo],again=()=>panel(),y=+P.ans.y;
  if(P.seen)return resultado(b);
  if(P.esp==='Rivalidad')b.append(chips('¿Contra quién?',others().map(([e,i])=>[i,e.n]),P.duelo,i=>{P.duelo=i;P.ys={[P.equipo]:P.ys[P.equipo]};again()}));
  if(P.esp==='Todos juegan'||P.esp==='Rivalidad'&&P.duelo!=null){
    const g=el('div',null,'ys');(P.esp==='Rivalidad'?[P.equipo,P.duelo]:E.map((e,i)=>i)).forEach(i=>{const l=el('label',E[i].n),x=el('input');x.inputMode='numeric';x.maxLength=4;x.placeholder='Año';x.value=P.ys[i]||'';x.oninput=()=>P.ys[i]=x.value.replace(/\D/g,'');l.append(x);g.append(l)});b.append(g);
  }
  b.append(el('p',me.n+', ¿dónde va en tu línea?'));
  b.append(P.late?years(me.line):years(me.line,P.gap,i=>{P.gap=i;if(P.rgap===i)P.rgap=null;again()}));
  if(P.late&&P.gap==null)b.append(el('p','Se ha acabado el tiempo sin colocarla: cuenta como fallo.','note'));
  if(P.esp==='Robo'&&P.gap!=null)izquierda().forEach(i=>b.append(el('p',E[i].n+', ¿dónde la pondrías en la tuya?'),years(E[i].line,P.robos[i],k=>{P.robos[i]=P.robos[i]===k?null:k;again()})));
  if(canBet()&&P.gap!=null){
    b.append(chips('¿Alguien apuesta 1 punto en contra?',[[null,'Nadie']].concat(others().map(([e,i])=>[i,e.n])),P.rival,i=>{P.rival=i;P.rgap=null;again()}));
    if(P.rival!=null){const w=years(me.line,P.rgap,i=>{P.rgap=i;again()});w.querySelectorAll('button')[P.gap].disabled=true;b.append(el('p',E[P.rival].n+', ¿en qué hueco va?'),w)}
  }
  const r=el('button','Revelar','main',reveal);r.disabled=P.gap==null&&!P.late||P.rival!=null&&P.rgap==null;
  b.append(r,el('button','Cambiar esta carta por otra','back',async()=>{if(!P)return;quiet();S.used.push(P.code);S.card=null;P=null;await next()}));
}
function resultado(b){
  const E=S.equipos,me=E[P.equipo],again=()=>panel(),robo=P.stage==='robo';
  b.append(solution(),el('h2',P.hit?'Punto para '+me.n:robo?E[P.rival].n+' roba la carta a '+me.n:me.n+' no suma'));
  if(P.rival!=null){const n=E[P.rival].n;b.append(el('p',
    robo?(P.esp==='Robo'?`${n} suma 1 punto.`:`${n} acertó la apuesta: le quita 1 punto a ${me.n}.`):
    P.hit?`${n} apostó en contra: pierde 1 punto, que pasa a ${me.n}.${P.empate?' Su hueco también valía, por ser del mismo año, pero gana quien tiene el turno.':''}`:`${n} apostó y también falló: pierde 1 punto.`))}
  if(P.gf.length&&P.esp!=='El más rápido')b.append(el('p','El año más cercano: '+P.gf.map(i=>E[i].n).join(' y ')+'. Gana 1 ficha.'));
  if(P.esp==='El más rápido')b.append(chips('¿Quién dijo primero qué es? Gana 1 ficha.',[[-1,'Nadie']].concat(E.map((e,i)=>[i,e.n])),P.gf.length?P.gf[0]:-1,i=>{P.gf=i<0?[]:[i];again()}));
  if(P.esp==='Intercambio'&&P.hit){
    const mine=me.line.map((c,k)=>[k,c]).filter(([k,c])=>!c.i).map(([k,c])=>[k,c.y]).concat([['x',P.ans.y+' (la nueva)']]);
    const his=others().flatMap(([e,i])=>e.line.map((c,k)=>[i+'-'+k,c]).filter(([k,c])=>!c.i).map(([k,c])=>[k,e.n+': '+c.y]));
    if(his.length){b.append(chips('Cambia una carta tuya…',mine,P.swap[0],k=>{P.swap[0]=P.swap[0]===k?null:k;again()}),chips('…por una de otro equipo',his,P.swap[1],k=>{P.swap[1]=P.swap[1]===k?null:k;again()}))}
    else b.append(el('p','Nadie más tiene cartas ganadas: no hay cambio.'));
  }
  if(P.esp==='Doble o nada'&&P.hit&&!S.doble){const g=el('div',null,'three');g.append(el('button','Se planta','main',()=>finish(true)),el('button','Arriesga con otra','nop',risk));b.append(g);return}
  const n=el('button',P.esp==='Intercambio'&&P.hit&&P.swap[0]!=null&&P.swap[1]!=null?'Cambiar y siguiente':'Siguiente','main',()=>finish(P.hit));
  n.disabled=P.esp==='Intercambio'&&P.hit&&(P.swap[0]==null)!==(P.swap[1]==null);b.append(n);
}
// Marc, 29 Dec: a card in its place is 1 point, with nothing extra for the title or the year.
// When there is nothing more to ask (no bets allowed, no tokens), one tap is enough.
function go(k){if(!P)return;P.stage=k;P.rival=null;P.gf=[];sound(k==='si');quiet();
  const ask=k==='robo'||canBet()||FICHAS.includes(P.esp)||(k==='si'&&(P.esp==='Intercambio'||P.esp==='Doble o nada'&&!S.doble));
  if(!ask)return finish(k==='si');
  panel();$('panel').scrollTop=0}
function quiet(){try{$('player').contentWindow.audio.pause()}catch{}}
function reveal(){
  if(!P||P.seen)return;
  P.seen=true;P.stage='choose';quiet();
  if(digital()&&S.modo!=='experto'){
    const y=+P.ans.y,L=S.equipos[P.equipo].line;P.hit=fits(L,P.gap,y);
    if(!P.hit&&P.esp==='Robo'){const q=izquierda().find(i=>fits(S.equipos[i].line,P.robos[i],y));if(q!=null){P.rival=q;P.stage='robo'}}
    else if(P.rival!=null&&fits(L,P.rgap,y)){if(P.hit)P.empate=true;else P.stage='robo'}
    const D=Object.keys(P.ys).filter(i=>P.ys[i]).map(i=>[Math.abs(P.ys[i]-y),+i]),m=Math.min(...D.map(d=>d[0]));P.gf=D.filter(d=>d[0]===m).map(d=>d[1]);
    sound(P.hit);
  }
  panel();$('panel').scrollTop=0;
}
function solution(){
  const a=P.ans,d=el('div',null,'ans'),t=el('div');let im=a.m;try{im=im||$('player').contentWindow.cover}catch{}
  t.append(el('strong',a.y),el('b',a.s),a.x||'');
  if(im){const g=el('img');g.alt='';g.referrerPolicy='no-referrer';g.onerror=()=>{g.remove();d.className='ans'};g.src=im;d.className='ans pic';d.append(g)}
  d.append(t);
  // Marc, 31 Dec: adverts link to the real one.
  if(P.cat==='AN'){const l=el('a','Ver el anuncio en YouTube','yt');l.href='https://www.youtube.com/results?search_query='+encodeURIComponent('anuncio '+a.s+' '+a.x+' '+a.y);l.target='_blank';l.rel='noopener noreferrer';d.append(l)}
  if(digital()&&P.hit!=null)d.append(el('p',P.hit?'Hueco correcto.':'Hueco equivocado.'));return d;
}
// "Doble o nada": the first card waits, and both are scored together after the second.
function risk(){if(!P)return;snap();S.doble=1;if(digital())put1(S.equipos[P.equipo].line,{y:+P.ans.y,c:P.cat,d:1});S.used.push(P.code);S.card=null;S.texto='Primera carta acertada. Si aciertas la segunda, te llevas las dos.';save();P=null;if(digital())next();else show('turn')}
function put1(L,c){L.push(c);L.sort((a,b)=>a.y-b.y)}
function finish(hueco){
  if(!P||digital()&&!P.ans)return;  // a quick second tap must not count twice
  $('panel').textContent='';
  snap();
  const robo=P.stage==='robo',D=S.doble,j={equipo:P.equipo,especial:D?'Doble o nada':P.esp,hueco,que:false,ano:P.ano,rival:null,rivalAcierta:false,ladron:null,fichas:P.esp==='Apuesta'?P.fichas:0,segunda:null};
  if(D){j.hueco=true;j.segunda={hueco}}
  else if(robo&&P.esp==='Robo')j.ladron=P.rival;
  // With cards of the same year two places can be right: the team in turn wins the card and the bet, as in the rules.
  else{j.rival=P.rival;j.rivalAcierta=robo}
  const r=jugada(S,j);
  S.equipos=r.equipos.map((e,i)=>({n:e.n,p:e.p,f:e.f+(P.gf.includes(i)?1:0),line:S.equipos[i].line}));
  let text=r.texto;P.gf.forEach(i=>text+=' '+S.equipos[i].n+' gana 1 ficha.');
  if(S.modo==='experto')sound(hueco);
  if(digital()&&S.modo!=='experto'){
    const me=S.equipos[P.equipo],nueva={y:+P.ans.y,c:P.cat};
    if(D){me.line=me.line.filter(c=>hueco||!c.d);me.line.forEach(c=>delete c.d)}
    const [m,h]=P.swap;
    if(hueco&&m!=null&&h!=null){
      const [i,k]=h.split('-').map(Number),suya=S.equipos[i].line.splice(k,1)[0],mia=m==='x'?nueva:me.line.splice(m,1)[0];
      put1(S.equipos[i].line,mia);put1(me.line,suya);if(m!=='x')put1(me.line,nueva);text+=` ${me.n} cambia ${mia.y} por ${suya.y} de ${S.equipos[i].n}.`;
    }else if(hueco)put1(me.line,nueva);
    else if(robo)put1(S.equipos[P.rival].line,nueva);
  }
  S.log.push((P.ans?P.ans.s+' ('+P.ans.y+'). ':'')+text);
  S.texto=text;S.used.push(P.code);S.card=null;S.doble=null;S.turno=r.turno;S.gana=ganador(S.equipos,S.meta);S.ultEsp=!!P.esp;P=null;save();
  if(S.gana!=null)show('end');else if(digital())next();else show('turn');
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
      const b=d=>{const q=el('button',d<0?'−':'+','',()=>{if(k==='f'&&e.f+d<0)return;snap();S.equipos[i][k]+=d;S.texto='Puntos corregidos a mano.';S.gana=ganador(S.equipos,S.meta);save();num.textContent=num0(S.equipos[i][k])});q.setAttribute('aria-label',(d<0?'Quitar 1 de ':'Dar 1 de ')+t.toLowerCase()+' a '+e.n);return q},num=el('b',num0(e[k]));
      num.setAttribute('aria-live','polite');r.append(b(-1),num,b(1));w.append(r)});
    L.append(w)});
  $('log').textContent='';S.log.forEach(t=>$('log').append(el('li',t)));$('log').parentNode.hidden=!S.log.length;
}
const rank=()=>[...S.equipos].sort((a,b)=>b.p-a.p);
function end(){$('winner').textContent=S.equipos[S.gana].n;rows($('rank'),rank(),-1);$('undoEnd').hidden=!H.length}
$('again').onclick=()=>show('first');
$('shareEnd').onclick=()=>share('Gana '+S.equipos[S.gana].n+'. '+rank().map(e=>e.n+' '+num0(e.p)).join(', ')+'.');

if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
show('home');
