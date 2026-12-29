// Cards with little coverage. Pages and lists: network first, saved copy if it fails. Voices and answers: saved copy first.
// "Guardar" in sin-conexion.html fills the VOZ cache; songs come from Deezer and are never saved.
var APP='app-1',VOZ='voz';
var SHELL=['./','index.html','cartas.js','marcador.html','juego.js','acierto.mp3','fallo.mp3','sin-conexion.html'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(APP).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==APP&&n!==VOZ}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
// Phones ask for audio in pieces, so a saved file has to be cut the same way.
function piece(req,res){
  var h=req.headers.get('range');if(!h)return res;
  return res.arrayBuffer().then(function(b){
    var m=/bytes=(\d*)-(\d*)/.exec(h)||[],s=m[1]?+m[1]:Math.max(0,b.byteLength-(+m[2]||0)),t=m[1]&&m[2]?Math.min(+m[2],b.byteLength-1):b.byteLength-1;
    return new Response(b.slice(s,t+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+s+'-'+t+'/'+b.byteLength,'Content-Length':String(t+1-s),'Accept-Ranges':'bytes'}});
  });
}
// A page asks for a voice as voz/CODE.mp3?HASH: the first six hex digits of the SHA-1 of the audio it expects.
// A saved copy with another audio is an older take. It is replaced if the network answers in 5 s; if not, it plays as it is
// and is left alone for 5 minutes, so one playback never mixes two takes.
var SAME={},LATER={},BUSY={};
function hex(b){return crypto.subtle.digest('SHA-1',b).then(function(d){return Array.prototype.map.call(new Uint8Array(d).subarray(0,3),function(x){return('0'+x.toString(16)).slice(-2)}).join('')})}
function renew(href,key,want){
  var stop=new AbortController(),t=setTimeout(function(){stop.abort()},5000);
  return fetch(href,{signal:stop.signal}).then(function(n){if(!n.ok)throw 0;return n.arrayBuffer()}).then(function(b){
    return hex(b).then(function(h){
      if(h!==want)throw 0;
      return caches.open(VOZ).then(function(c){return c.put(key,new Response(b,{headers:{'Content-Type':'audio/mpeg'}}))});
    });
  }).finally(function(){clearTimeout(t)});
}
function voice(req,u,key,r){
  var want=u.search.slice(1);
  if(!/\/voz\/[^\/]+\.mp3$/.test(u.pathname)||!/^[0-9a-f]{6}$/.test(want)||SAME[key]===want||LATER[key]>Date.now())return piece(req,r);
  return r.clone().arrayBuffer().then(hex).then(function(h){
    if(h===want){SAME[key]=want;return piece(req,r)}
    if(!BUSY[key]){
      BUSY[key]=renew(u.href,key,want);
      BUSY[key].then(function(){SAME[key]=want},function(){LATER[key]=Date.now()+3e5}).then(function(){delete BUSY[key]});
    }
    return BUSY[key].then(function(){return caches.match(key)}).then(function(n){return piece(req,n||r)},function(){return piece(req,r)});
  }).catch(function(){return piece(req,r)});
}
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var key=u.origin+u.pathname;
  if(/\/(voz|r)\/|\.mp3$/.test(u.pathname)){
    e.respondWith(caches.match(key).then(function(r){return r?voice(e.request,u,key,r):fetch(e.request)}));return;
  }
  if(!/\/$|\.(html|js)$/.test(u.pathname)||/\/sw\.js$/.test(u.pathname))return;
  e.respondWith(new Promise(function(ok,no){
    var done=0,t=setTimeout(saved,4000);
    function saved(){caches.match(key).then(function(r){if(r&&!done){done=1;ok(r)}else if(!r&&done===2)no(new Error('offline'))})}
    fetch(e.request).then(function(r){clearTimeout(t);if(r.ok){var c=r.clone();caches.open(APP).then(function(a){a.put(key,c)})}if(!done){done=1;ok(r)}}).catch(function(){clearTimeout(t);if(!done){done=2;caches.match(key).then(function(r){done=1;r?ok(r):no(new Error('offline'))})}});
  }));
});
