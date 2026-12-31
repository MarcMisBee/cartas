// Juegos de beber sin conexion. Solo toca sus propias caches (beber-*).
// La pagina se pide siempre a la red, sin la cache de 10 minutos del servidor, y si falla o tarda 3 s sale la copia guardada.
// Lo demas sale de la copia de esta version. Las voces se guardan aparte y solo se renuevan si cambia su carpeta (?v=).
const V='35c746f',C='beber-'+V,AU='beber-voces',AV={"lobo":"b60ca0","concurso":"df6d02","historia":"108cc3"},S=self.registration.scope,
F=["./", "app.webmanifest", "icono-192.png", "icono-512.png", "rubik-500.woff2", "rubik-800.woff2"],
P=["lobo/dia-muerte.mp3?v=b60ca0","lobo/dia-muerte2.mp3?v=b60ca0","lobo/dia-nadie.mp3?v=b60ca0","lobo/era-lobo.mp3?v=b60ca0","lobo/gana-lobos.mp3?v=b60ca0","lobo/gana-pueblo.mp3?v=b60ca0","lobo/lobo-fin.mp3?v=b60ca0","lobo/lobo.mp3?v=b60ca0","lobo/lobos-fin.mp3?v=b60ca0","lobo/lobos.mp3?v=b60ca0","lobo/medico-fin.mp3?v=b60ca0","lobo/medico.mp3?v=b60ca0","lobo/no-lobo.mp3?v=b60ca0","lobo/noche1.mp3?v=b60ca0","lobo/noche2.mp3?v=b60ca0","lobo/noche3.mp3?v=b60ca0","lobo/reparto.mp3?v=b60ca0","lobo/vidente-fin.mp3?v=b60ca0","lobo/vidente.mp3?v=b60ca0","lobo/votar.mp3?v=b60ca0"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))
 .then(()=>caches.open(AU)).then(c=>Promise.all(P.map(u=>c.match(u).then(r=>r||c.add(u).catch(()=>{}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('beber-')&&n!==C&&n!==AU).map(n=>caches.delete(n))))
 .then(()=>caches.open(AU)).then(c=>c.keys().then(k=>Promise.all(k.filter(q=>{const u=new URL(q.url);return AV[u.pathname.slice(new URL(S).pathname.length).split('/')[0]]!==u.searchParams.get('v')}).map(q=>c.delete(q)))))
 .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||!q.url.startsWith(S)||u.pathname.endsWith('/version.txt')||q.headers.has('range'))return;
 if(q.mode==='navigate'){const net=fetch(S,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(S,k)))}return r});
  e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,3000))]).catch(()=>caches.match(S).then(r=>r||net)));return}
 e.respondWith(caches.open(/\.(mp3|bin)$/.test(u.pathname)?AU:C).then(c=>c.match(q.url).then(r=>r||fetch(q).then(n=>{if(n.status===200)e.waitUntil(c.put(q.url,n.clone()));return n}))))});
