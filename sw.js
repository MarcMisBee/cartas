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
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var key=u.origin+u.pathname;
  if(/\/(voz|r)\/|\.mp3$/.test(u.pathname)){
    e.respondWith(caches.match(key).then(function(r){return r?piece(e.request,r):fetch(e.request)}));return;
  }
  if(!/\/$|\.(html|js)$/.test(u.pathname)||/\/sw\.js$/.test(u.pathname))return;
  e.respondWith(new Promise(function(ok,no){
    var done=0,t=setTimeout(saved,4000);
    function saved(){caches.match(key).then(function(r){if(r&&!done){done=1;ok(r)}else if(!r&&done===2)no(new Error('offline'))})}
    fetch(e.request).then(function(r){clearTimeout(t);if(r.ok){var c=r.clone();caches.open(APP).then(function(a){a.put(key,c)})}if(!done){done=1;ok(r)}}).catch(function(){clearTimeout(t);if(!done){done=2;caches.match(key).then(function(r){done=1;r?ok(r):no(new Error('offline'))})}});
  }));
});
