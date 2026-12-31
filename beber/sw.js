// Juegos de beber sin conexion. Red primero y, si falla o tarda 3 s, la copia guardada. Solo toca su propia cache.
const C='beber-e7da37aa',F=['./','app.webmanifest','icono-192.png','icono-512.png','rubik-500.woff2','rubik-800.woff2','lobo/dia-muerte.mp3','lobo/dia-muerte2.mp3','lobo/dia-nadie.mp3','lobo/era-lobo.mp3','lobo/gana-lobos.mp3','lobo/gana-pueblo.mp3','lobo/lobo-fin.mp3','lobo/lobo.mp3','lobo/lobos-fin.mp3','lobo/lobos.mp3','lobo/medico-fin.mp3','lobo/medico.mp3','lobo/no-lobo.mp3','lobo/noche1.mp3','lobo/noche2.mp3','lobo/noche3.mp3','lobo/reparto.mp3','lobo/vidente-fin.mp3','lobo/vidente.mp3','lobo/votar.mp3'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('beber-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
const key=e.request.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
const net=fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(key,k)))}return r});
const old=()=>caches.match(key);
e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,3000))]).catch(()=>old().then(r=>r||net)))});
