/* Mở khóa file ngay trong trình duyệt: mọi địa chỉ hoc/… được đọc từ x/… đã mã hóa */
const GOC=new URL('./',self.location).pathname,MANH=262144,KIEU={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',mp3:'audio/mpeg',webp:'image/webp',pdf:'application/pdf',ics:'text/calendar; charset=utf-8'};
let K=null,M=null,luc=0,dangDoc=null;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='doi-khoa'){K=null;M=null;luc=0}});
function layKhoa(){return K?Promise.resolve(K):new Promise((ok,hu)=>{const r=indexedDB.open('hoc-n2',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>hu(r.error);r.onsuccess=()=>{const q=r.result.transaction('k').objectStore('k').get('k');q.onsuccess=()=>{K=q.result||null;r.result.close();ok(K)};q.onerror=()=>hu(q.error)}})}
/* giải nén deflate; máy cũ không có DecompressionStream thì tự giải */
const giai=async b=>{if(self.DecompressionStream)try{return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}catch(e){}return tuGiai(b)};
function tuGiai(b){
  let p=0,bb=0,bn=0,o=new Uint8Array(b.length*4+1024),n=0;
  const bit=k=>{while(bn<k){bb|=b[p++]<<bn;bn+=8}const v=bb&((1<<k)-1);bb>>>=k;bn-=k;return v},cho=k=>{if(n+k>o.length){const z=new Uint8Array(Math.max(o.length*2,n+k));z.set(o);o=z}};
  const cay=L=>{const c=new Uint16Array(16),s=[],v=new Uint16Array(16);for(const l of L)c[l]++;c[0]=0;for(let i=1;i<16;i++)v[i]=v[i-1]+c[i-1];L.forEach((l,i)=>{if(l)s[v[l]++]=i});return{c,s}};
  const ma=t=>{let code=0,dau=0,vt=0;for(let l=1;l<16;l++){code|=bit(1);const c=t.c[l];if(code-c<dau)return t.s[vt+code-dau];vt+=c;dau=(dau+c)<<1;code<<=1}throw Error('nén hỏng')};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  let het;do{het=bit(1);const k=bit(2);
    if(k===0){bb=0;bn=0;const l=b[p]|b[p+1]<<8;p+=4;cho(l);o.set(b.subarray(p,p+l),n);n+=l;p+=l;continue}
    let tl,td;if(k===1){tl=cay([...Array(144).fill(8),...Array(112).fill(9),...Array(24).fill(7),...Array(8).fill(8)]);td=cay(Array(30).fill(5))}
    else{const a=bit(5)+257,d=bit(5)+1,c=bit(4)+4,L=Array(19).fill(0);for(let i=0;i<c;i++)L[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bit(3);const t=cay(L),A=[];while(A.length<a+d){const s=ma(t);if(s<16)A.push(s);else{const v=s===16?A[A.length-1]:0;let r=s===16?3+bit(2):s===17?3+bit(3):11+bit(7);while(r--)A.push(v)}}tl=cay(A.slice(0,a));td=cay(A.slice(a))}
    for(;;){const s=ma(tl);if(s===256)break;if(s<256){if(n===o.length)cho(1);o[n++]=s;continue}const l=LB[s-257]+bit(LX[s-257]),q=ma(td),x=DB[q]+bit(q<4?0:(q>>1)-1);cho(l);for(let i=0;i<l;i++,n++)o[n]=o[n-x]}
  }while(!het);return o.slice(0,n)}
const mo=(iv,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv},K,b);
async function docMucLuc(){
  const kho=await caches.open('n2-file'),u=GOC+'m2.bin';let r;try{r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw r.status;await kho.put(u,r.clone())}catch(e){if(M)return M;r=await kho.match(u);if(!r)throw e}
  const b=new Uint8Array(await r.arrayBuffer()),n=JSON.parse(new TextDecoder().decode(await giai(new Uint8Array(await mo(b.subarray(0,12),b.subarray(12))))));M=n;luc=Date.now();
  const co=new Set(Object.values(n).map(z=>z[0]));for(const q of await kho.keys()){const t=q.url.split('/').pop();if(t!=='m2.bin'&&!co.has(t))kho.delete(q)}return M}
function mucLuc(trang){if(M&&!(trang&&Date.now()-luc>60000))return Promise.resolve(M);return dangDoc||(dangDoc=docMucLuc().finally(()=>{dangDoc=null}))}
/* tải sẵn mọi trang và dữ liệu chữ (khoảng 2 MB) để lần sau mở nhanh, mất mạng vẫn học được; ảnh và audio chỉ lưu khi đã mở */
let sanM=null;async function taiSan(){
  if(!M||sanM===M||(self.navigator.connection||{}).saveData)return;const m=sanM=M,kho=await caches.open('n2-file'),co=new Set((await kho.keys()).map(q=>q.url.split('/').pop())),D=Object.values(m).filter(x=>x[2]&&!co.has(x[0])).map(x=>GOC+'x/'+x[0].slice(0,2)+'/'+x[0]);
  await Promise.all([1,2,3].map(async()=>{while(D.length&&M===m){const u=D.shift();try{const r=await fetch(u);if(r.ok)await kho.put(u,r)}catch(e){D.length=0;sanM=null}}}))}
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
    const [ten,cd,nen]=x,h={'Content-Type':KIEU[duong.split('.').pop()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'},g=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
    if(nen){const d=await giai(new Uint8Array(await manh(ten,cd,0,Math.max(0,Math.ceil(cd/MANH)-1))));delete h['Accept-Ranges'];h['Content-Length']=d.length;return new Response(d,{headers:h})}
    if(!g||(!g[1]&&!g[2])){h['Content-Length']=cd;return new Response(await manh(ten,cd,0,Math.max(0,Math.ceil(cd/MANH)-1)),{headers:h})}
    let a=g[1]?+g[1]:Math.max(0,cd-+g[2]),b=g[1]&&g[2]?Math.min(+g[2],cd-1):cd-1;if(a>=cd||a>b)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+cd}});
    const m0=Math.floor(a/MANH);b=Math.min(b,(m0+3)*MANH-1);const d=await manh(ten,cd,m0,Math.floor(b/MANH));h['Content-Range']='bytes '+a+'-'+b+'/'+cd;h['Content-Length']=b-a+1;
    return new Response(d.slice(a-m0*MANH,b-m0*MANH+1),{status:206,headers:h})
  }catch(e){if(e&&e.name==='OperationError'&&trang)return ve();return trang?bao('Không tải được trang. Hãy kiểm tra mạng rồi tải lại.',503):new Response('',{status:503})}}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(GOC))return;const d=decodeURIComponent(u.pathname.slice(GOC.length));if(!d.startsWith('hoc/')&&!d.startsWith('N2 '))return;const r=tra(e.request,d.endsWith('/')?d+'index.html':d);e.respondWith(r);if(e.request.mode==='navigate')e.waitUntil(r.then(()=>new Promise(f=>setTimeout(f,2500))).then(taiSan).catch(()=>{}))});
