/* Meezingscherm: blijft werken zonder internet.
   Eigen pagina's: eerst het netwerk (zodat updates doorkomen), anders de bewaarde versie.
   Lettertypes: de bewaarde versie. */
const C='meezing-v3';
const CORE=['./','index.html','help.html','logo-caecilia.png','organisatoren.png',...['geruba','cultuurfonds','feron','provincie','beeklevend'].map(n=>'sponsors/'+n+'.png')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
  e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{c.put(r,res.clone());return res}))));
  return;
 }
 if(u.origin!==location.origin)return;
 e.respondWith((async()=>{
  const c=await caches.open(C);
  try{
   const res=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('traag')),4000))]);
   if(res&&res.ok)c.put(r,res.clone());
   return res;
  }catch(err){
   return (await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):undefined)||Response.error();
  }
 })());
});
