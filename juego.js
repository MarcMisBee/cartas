// Scoring rules of the game, the same as in the printed rules. No page code here, so it can be tested alone.
var MODOS={normal:{n:'Normal',meta:10},rapida:{n:'Ronda rápida',meta:7},experto:{n:'Experto',meta:5}};
var SIN_APUESTA=['Apuesta','Robo','Doble o nada'];
// Marc, 29 Dec: to win you need the target or more, and 2 points over the second team.
function ganador(E,meta){
  var g=E.findIndex(function(e,i){return e.p>=meta&&E.every(function(o,k){return k===i||e.p-o.p>=2})});
  return g<0?null:g;
}
// Marc, 29 Dec: a card in the right place is 1 point, with no extras. ano only counts in expert mode.
function valor(c){return c.hueco?1:0}
// j: {equipo, especial, hueco, ano, rival, rivalAcierta, ladron, fichas, segunda:{hueco}}
function jugada(s,j){
  var E=s.equipos.map(function(e){return{n:e.n,p:e.p,f:e.f}}),t=E[j.equipo],m=[];
  function pts(e,d){var a=e.p;e.p=Math.max(0,e.p+d);if(e.p!==a)m.push(e.n+(e.p>a?' suma ':' pierde ')+Math.abs(e.p-a))}
  if(s.modo==='experto'){if(j.ano)pts(t,1);else m.push(t.n+' no suma')}
  else{
    var v=valor(j);
    if(j.especial==='Doble o nada'&&j.hueco&&j.segunda)v=j.segunda.hueco?v+valor(j.segunda):0;
    if(v)pts(t,v);
    if(j.especial==='Robo'&&!j.hueco&&j.ladron!=null)pts(E[j.ladron],1);
    if(j.especial==='Apuesta'&&j.fichas){
      var f=Math.min(j.fichas,3,t.f);t.f+=j.hueco?f:-f;if(f)m.push(t.n+(j.hueco?' gana ':' pierde ')+f+(f>1?' fichas':' ficha'));
    }
    // Marc, 31 Dec: any team may bet against, also one at 0. Nobody goes below 0, so that one has nothing to lose.
    if(j.rival!=null&&j.rival!==j.equipo&&SIN_APUESTA.indexOf(j.especial)<0){
      var r=E[j.rival],nada=r.n+' apostó sin puntos y no pierde nada';
      if(j.hueco){if(r.p>0){pts(r,-1);pts(t,1)}else m.push(nada)}
      else if(j.rivalAcierta){if(t.p>0){pts(t,-1);pts(r,1)}else m.push(r.n+' roba la carta')}
      else if(r.p>0)pts(r,-1);
      else m.push(nada);
    }
    if(!m.length)m.push(t.n+' no suma');
  }
  return{modo:s.modo,meta:s.meta,equipos:E,turno:(s.turno+1)%E.length,gana:ganador(E,s.meta),texto:m.join('. ')+'.'};
}
if(typeof module!=='undefined')module.exports={jugada:jugada,ganador:ganador,valor:valor,MODOS:MODOS};
