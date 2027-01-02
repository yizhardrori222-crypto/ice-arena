/* Two browsers that find each other by a secret link, and then talk straight to each other (WebRTC).
   Nothing here is ours to run: public "mailboxes" only help the two find each other. Every note left there is locked with a key that exists only in the link,
   after the #, which browsers never send to a site. If the networks refuse a straight line, the fight itself goes through a mailbox, locked the same way.
   The result looks like a room with two people: peers(), presence(patch), onPeers(changed). */
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];/* PeerJS's public relay, with its public password */
const MQTT=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'],MAX=12000;
const E=new TextEncoder(),T=new TextDecoder(),now=()=>performance.now();
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const newKey=()=>b64(crypto.getRandomValues(new Uint8Array(16))),isKey=k=>/^[\w-]{22}$/.test(k);
const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',E.encode(s))),hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join('');
/* ---- mailboxes. Each one: send(text), and got(text) when the other side left something. They reconnect by themselves ---- */
function box(url,proto,make){const B={up:false,heard:0,send(){},poke(){},close(){}};let ws,dead=false,wait=800,tm=0,beat=0;
 const open=()=>{clearTimeout(tm);if(dead)return;try{ws=new WebSocket(typeof url==='function'?url():url,proto)}catch(e){return}ws.binaryType='arraybuffer';const me=ws,slow=setTimeout(()=>{if(!B.up&&ws===me)me.close()},12000),h=make(ws,()=>{if(ws!==me)return;B.up=true;wait=800;B.onup?.()},t=>{B.heard=now();B.got?.(t)});
  ws.onopen=()=>{h.open();clearInterval(beat);beat=setInterval(()=>me.readyState===1&&h.beat(),h.every)};ws.onmessage=e=>{try{h.msg(e.data)}catch(x){}};B.send=t=>{if(B.up&&me.readyState===1&&me.bufferedAmount<65536)h.send(t)};
  ws.onclose=()=>{clearTimeout(slow);if(ws!==me)return;B.up=false;clearInterval(beat);if(!dead){tm=setTimeout(open,wait);wait=Math.min(15000,wait*1.8)}}};
 B.poke=()=>{if(!dead&&(!ws||ws.readyState>1)){wait=800;open()}};B.close=()=>{dead=true;clearTimeout(tm);clearInterval(beat);ws?.close()};B.open=open;return B}
const peerBox=(id,to,token)=>box(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${token}&version=1.5.5`,[],(ws,up,got)=>({every:5000,open(){},beat(){ws.send('{"type":"HEARTBEAT"}')},send(t){ws.send(JSON.stringify({type:'CANDIDATE',dst:to,payload:t}))},msg(d){if(typeof d!=='string'||d.length>MAX*2)return;const m=JSON.parse(d);if(m.type==='OPEN')up();else if(m.type==='ID-TAKEN')ws.close();else if(m.type==='CANDIDATE'&&m.src===to&&typeof m.payload==='string')got(m.payload)}}));
const mqttBox=(url,mine,his)=>box(url,'mqtt',(ws,up,got)=>{const str=s=>{const u=E.encode(s);return[u.length>>8,u.length&255,...u]},pk=(h,b)=>{const L=[];let n=b.length;do{let x=n&127;n>>=7;if(n)x|=128;L.push(x)}while(n);ws.send(new Uint8Array([h,...L,...b]))};let buf=new Uint8Array(0);
 return{every:20000,open(){pk(0x10,[...str('MQTT'),4,2,0,45,...str('a'+hex(crypto.getRandomValues(new Uint8Array(10))))])},beat(){pk(0xc0,[])},send(t){pk(0x30,[...str(mine),...E.encode(t)])},
  msg(d){const a=new Uint8Array(buf.length+d.byteLength);a.set(buf);a.set(new Uint8Array(d),buf.length);buf=a.length>MAX*8?new Uint8Array(0):a;for(;;){let i=1,n=0,m=1,x;do{if(i>=buf.length)return;x=buf[i++];n+=(x&127)*m;m*=128}while(x&128&&i<5);if(buf.length<i+n)return;const h=buf[0]>>4,b=buf.slice(i,i+n);buf=buf.slice(i+n);
   if(h===2){if(b[1])return ws.close();pk(0x82,[0,1,...str(his),0])}else if(h===9){if(!(b[2]&128))up()}else if(h===3){const k=b[0]<<8|b[1];if(T.decode(b.slice(2,2+k))===his&&b.length<MAX*2)got(T.decode(b.slice(2+k)))}}}}});
/* ---- the line itself ---- */
/* hide=true never shows the other side this device's own address: only the public relay or a mailbox is used. For people met in the lobby */
export async function connect(key,host,note=()=>{},hide=false){if(!isKey(key))throw Error('bad code');
 const me=host?'a':'b',ot=host?'b':'a',H=async s=>hex(await sha(key+'|'+s)),[ida,idb,tok,top]=await Promise.all([H('id a'),H('id b'),H('token '+me),H('topic')]),lock=await crypto.subtle.importKey('raw',await sha(key+'|lock'),'AES-GCM',false,['encrypt','decrypt']);
 const sid=b64(crypto.getRandomValues(new Uint8Array(9))),id=x=>'ar'+(x==='a'?ida:idb).slice(0,32),tp=x=>'arena/'+top.slice(0,40)+'/'+x;
 const boxes=[peerBox(id(me),id(ot),tok.slice(0,24)),...MQTT.map(u=>mqttBox(u,tp(me),tp(ot)))];
 let his=null,last='',mine={},at=0,sent=0,got=0,dirty=0,n=0,cur=null,met=false,heard=-1e9,peers=[],cb=()=>{},dead=false,pc=null,ch=null,att='',attT=-1e9,tries=0,hiT=-1e9,pushT=0,metT=0,early=[],secs=0,many=0,seen=new Set(),said='';
 const P=(peer,presence,t)=>({peer,by:null,isMe:false,sameTab:peer===me,kind:'viewer',guest:false,presence,updatedAt:t}),build=()=>{peers=[P(me,{...mine},0)];if(his)peers.push(P(ot,his,at))},tell=()=>queueMicrotask(()=>!dead&&cb());build();
 const direct=()=>ch?.readyState==='open',mode=()=>direct()?'direct':met?'relay':boxes.some(b=>b.up)?'wait':'off',say=()=>{const m=met&&!his&&!direct()?'found':mode();if(m!==said){said=m;note(m)}};
 /* a note: locked, signed with who wrote it, and addressed to this very visit, so that an old copy of it is worth nothing */
 const post=async(o,all=true)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:E.encode(me)},lock,E.encode(JSON.stringify({...o,f:sid,to:cur,n:++n})))),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);if(dead&&o.k!=='bye')return;let t='';for(let i=0;i<u.length;i+=4096)t+=String.fromCharCode(...u.subarray(i,i+4096));t=btoa(t);
  const up=boxes.filter(b=>b.up),best=all?null:up.filter(b=>now()-b.heard<6000).sort((a,b)=>b.heard-a.heard)[0];for(const b of best?[best]:up)b.send(t)};
 const drop=()=>{const p=pc;pc=ch=null;att='';early=[];p?.close()};
 const gone=()=>{const had=his;cur=null;met=false;his=null;got=0;last='';tries=0;seen.clear();drop();build();if(had)tell();say()};
 const data=m=>{if(!Array.isArray(m)||!(m[0]>got)||!m[1]||typeof m[1]!=='object'||Array.isArray(m[1]))return;got=m[0];const s=JSON.stringify(m[1]);if(his&&s===last)return;last=s;const first=!his;his=m[1];at++;build();tell();if(first)say()};
 const flood=()=>{const s=Math.floor(now()/1000);if(s!==secs){secs=s;many=0}return++many>600};
 const wire=(p,c)=>{c.onopen=()=>{if(pc!==p)return;tries=0;say();push()};c.onclose=()=>{if(pc===p){drop();attT=now()-9000;say()}};c.onmessage=e=>{if(pc!==p||flood()||typeof e.data!=='string'||e.data.length>MAX)return;heard=now();if(e.data==='bye')return gone();try{data(JSON.parse(e.data))}catch(x){}}};
 const line=g=>{drop();const p=new RTCPeerConnection({iceServers:ICE,iceTransportPolicy:hide?'relay':'all'});pc=p;att=g;attT=now();ch=p.createDataChannel('fight',{negotiated:true,id:1,ordered:false,maxRetransmits:0});wire(p,ch);p.onicecandidate=e=>{if(pc===p&&e.candidate?.candidate)post({k:'c',g,c:{candidate:e.candidate.candidate,sdpMid:e.candidate.sdpMid,sdpMLineIndex:e.candidate.sdpMLineIndex}})};p.onconnectionstatechange=()=>{if(pc===p&&p.connectionState==='failed'){drop();say()}};return p};
 const offer=async()=>{tries++;const g=b64(crypto.getRandomValues(new Uint8Array(6))),p=line(g);try{await p.setLocalDescription(await p.createOffer());if(pc===p)post({k:'o',g,s:p.localDescription.sdp})}catch(e){if(pc===p)drop()}};
 const flush=p=>{for(const c of early.splice(0))p.addIceCandidate(c).catch(()=>{})};
 const read=async t=>{if(dead||t.length>MAX*2||flood())return;let m;try{const u=Uint8Array.from(atob(t),c=>c.charCodeAt(0));m=JSON.parse(T.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12),additionalData:E.encode(ot)},lock,u.subarray(12))))}catch(e){return}
  if(dead||!m||typeof m.f!=='string'||typeof m.n!=='number')return;
  if(m.f!==cur){if(m.k==='bye'||cur&&now()-heard<6000)return;/* one friend at a time */gone();cur=m.f;heard=now();hiT=-1e9}
  if(seen.has(m.n))return;seen.add(m.n);if(seen.size>400)seen.delete(seen.values().next().value);
  if(m.to!==sid)return;heard=now();if(!met){met=true;metT=now();tries=0;say()}
  if(m.k==='bye')return gone();if(m.k==='d')return data(m.d);
  if(m.k==='o'&&!host&&typeof m.s==='string'){if(att===m.g)return;const keep=early.filter(c=>c.g===m.g),p=line(m.g);early=keep;try{await p.setRemoteDescription({type:'offer',sdp:m.s});await p.setLocalDescription(await p.createAnswer());if(pc===p){post({k:'a',g:m.g,s:p.localDescription.sdp});flush(p)}}catch(e){if(pc===p)drop()}}
  else if(m.k==='a'&&host&&m.g===att&&pc?.signalingState==='have-local-offer'&&typeof m.s==='string'){const p=pc;try{await p.setRemoteDescription({type:'answer',sdp:m.s});flush(p)}catch(e){if(pc===p)drop()}}
  else if(m.k==='c'&&m.c&&typeof m.c.candidate==='string'){const c={candidate:m.c.candidate,sdpMid:String(m.c.sdpMid??'0'),sdpMLineIndex:0};if(m.g===att&&pc?.remoteDescription)pc.addIceCandidate(c).catch(()=>{});else if(early.length<40){c.g=m.g;early.push(c)}}};
 /* straight when there is a straight line, else through a mailbox, a little slower */
 const push=()=>{if(!met)return;const t=now();if(direct()){if(ch.bufferedAmount>65536)return;dirty=0;pushT=t;try{ch.send(JSON.stringify([++sent,mine]))}catch(e){}}else if(t-metT>(hide?3500:7000)||his){if(t-pushT<95)return;dirty=0;pushT=t;post({k:'d',d:[++sent,mine]},false)}};
 const tick=()=>{if(dead)return;const t=now();if(cur&&t-heard>20000)gone();if(t-hiT>(met?4000:2000)){hiT=t;post({k:'hi'})}if(met){if(dirty||t-pushT>(direct()?260:900))push();if(host&&!direct()&&t-attT>12000&&tries<5)offer()}say()};
 for(const b of boxes){b.got=read;b.onup=()=>{hiT=-1e9;tick()};b.open()}
 const tm=setInterval(tick,33),back=()=>{if(document.visibilityState!=='visible')return;for(const b of boxes)b.poke();hiT=-1e9;if(!direct()){tries=0}},bye=()=>{if(dead)return;try{if(direct())ch.send('bye')}catch(e){}post({k:'bye'})};
 document.addEventListener('visibilitychange',back);addEventListener('online',back);addEventListener('pageshow',back);const leave=e=>{if(!e.persisted)bye()};addEventListener('pagehide',leave);say();
 return{host,mode,peers:()=>peers,presence:async d=>{mine={...mine,...d};for(const k in mine)if(mine[k]===null)delete mine[k];dirty=1;build();tell()},onPeers:f=>{cb=f;tell()},
  close(){if(dead)return;bye();setTimeout(()=>boxes.forEach(b=>b.close()),400);dead=true;clearInterval(tm);document.removeEventListener('visibilitychange',back);removeEventListener('online',back);removeEventListener('pageshow',back);removeEventListener('pagehide',leave);drop()},
  _:{boxes,cut:()=>{if(pc){tries=9;drop()}}}}}
/* ---- the lobby: who has the game open right now ----
   Everyone calls out a small card every few seconds. An invitation is locked so that only the one invited can read it, and only the one who sent it could have written it. */
/* The lobby over PeerJS, for networks that let only ordinary web traffic through. That server has no list of who is there, so everyone takes one of a few known seats and calls out to all of them */
const SEATS=12,seat=i=>'ice-arena-lobby-1-'+i;
const seatBox=()=>{let i=Math.floor(Math.random()*SEATS),tries=0;const tok=hex(crypto.getRandomValues(new Uint8Array(8)));return box(()=>`wss://0.peerjs.com/peerjs?key=peerjs&id=${seat(i)}&token=${tok}&version=1.5.5`,[],(ws,up,got)=>({every:5000,open(){},beat(){ws.send('{"type":"HEARTBEAT"}')},send(t){for(let k=0;k<SEATS;k++)if(k!==i)ws.send(JSON.stringify({type:'CANDIDATE',dst:seat(k),payload:t}))},
 msg(d){if(typeof d!=='string'||d.length>MAX)return;const m=JSON.parse(d);if(m.type==='OPEN'){tries=0;up()}else if(m.type==='ID-TAKEN'){if(++tries<SEATS)i=(i+1)%SEATS;ws.close()}else if(m.type==='CANDIDATE'&&typeof m.payload==='string')got(m.payload)}}))};
/* a player's tag comes from his key, so nobody can simply write down someone else's */
const SYM='0289PYLQGRJCUV',tagOf=async p=>{const h=await crypto.subtle.digest('SHA-256',un(p));let n=new DataView(h).getBigUint64(0),t='';for(let i=0;i<8;i++){t+=SYM[Number(n%14n)];n/=14n}return t};
export const cleanTag=s=>{const t=String(s).toUpperCase().replace(/O/g,'0').replace(/[^0-9A-Z]/g,'');return t.length===8&&[...t].every(c=>SYM.includes(c))?t:''};
const LOBBY='ice-arena-fights/lobby-1',CALL=4000,GONE=14000;
export async function lobby(card,on){const C={name:'ECDH',namedCurve:'P-256'};let jwk=null,priv,pub;try{jwk=JSON.parse(localStorage.getItem('arena-me')??'null')}catch(e){}
 try{priv=await crypto.subtle.importKey('jwk',jwk,C,false,['deriveKey'])}catch(e){const k=await crypto.subtle.generateKey(C,true,['deriveKey']);jwk=await crypto.subtle.exportKey('jwk',k.privateKey);priv=k.privateKey;try{localStorage.setItem('arena-me',JSON.stringify(jwk))}catch(e){}}
 pub=b64(new Uint8Array([4,...un(jwk.x),...un(jwk.y)]));const sid=b64(crypto.getRandomValues(new Uint8Array(9))),all=new Map(),locks=new Map(),seen=new Set(),boxes=[seatBox(),...MQTT.map(u=>mqttBox(u,LOBBY,LOBBY))];let dead=false,callT=-1e9,secs=0,many=0,n=0;
 const lockOf=p=>{if(!locks.has(p)){if(locks.size>200)locks.clear();locks.set(p,(async()=>crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',un(p),C,false,[])},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']))())}return locks.get(p)};
 const out=t=>{for(const b of boxes)b.send(t)},call=()=>{callT=now();const c=card();out(JSON.stringify(c?{k:'i',s:sid,p:pub,c}:{k:'x',s:sid}))};
 const send=async(to,o)=>{const p=all.get(to);if(!p)return;const iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:E.encode(sid+to)},await lockOf(p.pub),E.encode(JSON.stringify({...o,n:sid+ ++n})));out(JSON.stringify({k:'m',s:sid,t:to,p:pub,v:b64(iv),d:b64(new Uint8Array(c))}))};
 const read=async t=>{if(dead||t.length>2000)return;const sec=Math.floor(now()/1000);if(sec!==secs){secs=sec;many=0}if(++many>400)return;let m;try{m=JSON.parse(t)}catch(e){return}if(!m||typeof m.s!=='string'||!/^[\w-]{12}$/.test(m.s)||m.s===sid)return;
  if(m.k==='x'){if(all.delete(m.s))on.change();return}if(typeof m.p!=='string'||!/^[\w-]{87}$/.test(m.p))return;const old=all.get(m.s);if(old&&old.pub!==m.p)return;
  if(m.k==='i'&&m.c&&typeof m.c==='object'){if(!old&&all.size>=80)return;const s=JSON.stringify(m.c);all.set(m.s,{sid:m.s,pub:m.p,card:m.c,raw:s,at:now(),born:old?.born??now(),tag:old?.tag??''});if(!old)tagOf(m.p).then(t=>{const p=all.get(m.s);if(p){p.tag=t;on.change()}},()=>all.delete(m.s));if(!old)callT=Math.min(callT,now()-CALL+300+Math.random()*900);if(old?.raw!==s)on.change()}
  else if(m.k==='m'&&m.t===sid&&old&&typeof m.v==='string'&&typeof m.d==='string')try{const o=JSON.parse(T.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(m.v),additionalData:E.encode(m.s+sid)},await lockOf(m.p),un(m.d))));if(seen.has(o.n))return;seen.add(o.n);if(seen.size>500)seen.delete(seen.values().next().value);on.note(m.s,o)}catch(e){}};
 for(const b of boxes){b.got=read;b.onup=()=>{call();on.change()};b.open()}
 const tm=setInterval(()=>{const t=now();let c=0;for(const[k,p]of all)if(t-p.at>GONE){all.delete(k);c=1}if(c)on.change();if(t-callT>CALL)call()},500),back=()=>{if(document.visibilityState==='visible'){for(const b of boxes)b.poke();call()}};
 document.addEventListener('visibilitychange',back);addEventListener('online',back);addEventListener('pageshow',back);addEventListener('pagehide',()=>out(JSON.stringify({k:'x',s:sid})));
 return{sid,up:()=>boxes.some(b=>b.up),ways:()=>[boxes.filter(b=>b.up).length,boxes.length],people:()=>[...all.values()],send,call,tag:await tagOf(pub)}}
