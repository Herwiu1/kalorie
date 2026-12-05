const C='kalorie-v3';
const FILES=["./", "./index.html", "./manifest.webmanifest", "./pdf.min.mjs", "./pdf.worker.min.mjs", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  if(r.mode==='navigate'){
    // the app page: newest from the internet when it answers quickly, otherwise the copy on the phone
    const u=new URL(r.url);u.searchParams.set('_',Date.now());
    const net=fetch(new Request(u.href,{cache:'no-store',credentials:'same-origin'}));
    const keep=net.then(res=>{if(res.ok)return caches.open(C).then(c=>c.put('./index.html',res.clone()))}).catch(()=>{});
    e.waitUntil(keep);
    e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),4000))])
      .then(res=>{if(!res.ok)throw new Error('bad');return res})
      .catch(()=>caches.open(C).then(c=>c.match('./index.html').then(h=>h||c.match('./'))).then(h=>h||Response.error())));
    return;
  }
  // everything else (PDF reader, icons) rarely changes: phone copy first
  e.respondWith(caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));
});
