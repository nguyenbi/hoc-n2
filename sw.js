/* Mở khóa file ngay trong trình duyệt: mọi địa chỉ hoc/… được đọc từ x/… đã mã hóa */
const GOC=new URL('./',self.location).pathname,MANH=262144,KIEU={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',mp3:'audio/mpeg',webp:'image/webp',pdf:'application/pdf'};
let K=null,M=null,luc=0,dangDoc=null;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='doi-khoa'){K=null;M=null;luc=0}});
function layKhoa(){return K?Promise.resolve(K):new Promise((ok,hu)=>{const r=indexedDB.open('hoc-n2',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>hu(r.error);r.onsuccess=()=>{const q=r.result.transaction('k').objectStore('k').get('k');q.onsuccess=()=>{K=q.result||null;r.result.close();ok(K)};q.onerror=()=>hu(q.error)}})}
const mo=(iv,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv},K,b);
async function docMucLuc(){
  const kho=await caches.open('n2-file'),u=GOC+'m.bin';let r;try{r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw r.status;await kho.put(u,r.clone())}catch(e){if(M)return M;r=await kho.match(u);if(!r)throw e}
  const b=new Uint8Array(await r.arrayBuffer()),n=JSON.parse(new TextDecoder().decode(await mo(b.subarray(0,12),b.subarray(12))));M=n;luc=Date.now();
  const co=new Set(Object.values(n).map(z=>z[0]));for(const q of await kho.keys()){const t=q.url.split('/').pop();if(t!=='m.bin'&&!co.has(t))kho.delete(q)}return M}
function mucLuc(trang){if(M&&!(trang&&Date.now()-luc>60000))return Promise.resolve(M);return dangDoc||(dangDoc=docMucLuc().finally(()=>{dangDoc=null}))}
/* đọc các mảnh a..b của một file */
async function manh(ten,cd,a,b){
  const u=GOC+'x/'+ten.slice(0,2)+'/'+ten,ca=cd<2e6,kho=ca?await caches.open('n2-file'):null,sm=Math.max(1,Math.ceil(cd/MANH)),het=cd+16*sm+8,tu=8+a*(MANH+16),den=Math.min(het,8+(b+1)*(MANH+16));let d,iv0;
  if(ca){let r=await kho.match(u);if(!r){r=await fetch(u);if(!r.ok)throw r.status;await kho.put(u,r.clone())}const z=new Uint8Array(await r.arrayBuffer());iv0=z.slice(0,8);d=z.subarray(tu,den)}
  else{const lay=async(x,y)=>{const r=await fetch(u,{headers:{Range:'bytes='+x+'-'+(y-1)}});if(!r.ok)throw r.status;const z=new Uint8Array(await r.arrayBuffer());return r.status===206?z:z.subarray(x,y)};
    if(a===0){const z=await lay(0,den);iv0=z.slice(0,8);d=z.subarray(8)}else[iv0,d]=await Promise.all([dau(ten,lay),lay(tu,den)])}
  const P=[];for(let i=a;i<=b;i++){const iv=new Uint8Array(12);iv.set(iv0);new DataView(iv.buffer).setUint32(8,i);P.push(mo(iv,d.subarray((i-a)*(MANH+16),(i-a+1)*(MANH+16))))}
  return new Blob(await Promise.all(P)).arrayBuffer()}
const DAU=new Map();function dau(t,lay){if(!DAU.has(t))DAU.set(t,lay(0,8).then(z=>z.slice(0,8)).catch(e=>{DAU.delete(t);throw e}));return DAU.get(t)}
const bao=(t,s)=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:18px sans-serif;margin:40px">'+t+' <a href="'+GOC+'">Về trang đầu</a></p>',{status:s,headers:{'Content-Type':'text/html; charset=utf-8'}});
async function tra(req,duong){
  const trang=req.mode==='navigate',ve=()=>Response.redirect(GOC+'?ve='+encodeURIComponent(duong+new URL(req.url).search),302);
  try{if(!await layKhoa())return trang?ve():new Response('',{status:403});const ml=await mucLuc(trang),x=ml[duong.normalize('NFC')];if(!x)return bao('Không có trang này.',404);
    const [ten,cd]=x,h={'Content-Type':KIEU[duong.split('.').pop()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'},g=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
    if(!g||(!g[1]&&!g[2])){h['Content-Length']=cd;return new Response(await manh(ten,cd,0,Math.max(0,Math.ceil(cd/MANH)-1)),{headers:h})}
    let a=g[1]?+g[1]:Math.max(0,cd-+g[2]),b=g[1]&&g[2]?Math.min(+g[2],cd-1):cd-1;if(a>=cd||a>b)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+cd}});
    const m0=Math.floor(a/MANH);b=Math.min(b,(m0+3)*MANH-1);const d=await manh(ten,cd,m0,Math.floor(b/MANH));h['Content-Range']='bytes '+a+'-'+b+'/'+cd;h['Content-Length']=b-a+1;
    return new Response(d.slice(a-m0*MANH,b-m0*MANH+1),{status:206,headers:h})
  }catch(e){if(e&&e.name==='OperationError'&&trang)return ve();return trang?bao('Không tải được trang. Hãy kiểm tra mạng rồi tải lại.',503):new Response('',{status:503})}}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(GOC))return;const d=decodeURIComponent(u.pathname.slice(GOC.length));if(!d.startsWith('hoc/')&&!d.startsWith('N2 '))return;e.respondWith(tra(e.request,d.endsWith('/')?d+'index.html':d))});
