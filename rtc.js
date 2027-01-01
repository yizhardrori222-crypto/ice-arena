/* A straight line between two browsers (WebRTC), with no server of ours in the middle.
   The two sides exchange two short codes by hand: an invitation and an answer. After that it behaves like a room with two people:
   peers(), presence(patch) and onPeers(changed, closed), the same shape the fight already uses.
   far=false asks no one for help, so it only works inside one network. far=true asks a public STUN service what this device's outside address is. */
const STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],MAX=8000;
export const canRtc=()=>typeof RTCPeerConnection==='function';
const b64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un=s=>atob(s.replace(/-/g,'+').replace(/_/g,'/'));
/* only what the other side really needs travels in the code; the rest of the description is rebuilt here, from checked parts */
const OK={u:/^[\w+/]{4,64}$/,p:/^[\w+/]{22,128}$/,f:/^[0-9A-F]{64}$/,c:/^(\d{1,10}) ([\w.:-]{2,80}) (\d{1,5}) (host|srflx|prflx)$/};
const pack=(kind,sdp,far)=>{const g=r=>sdp.match(r)?.[1]?.trim()??'',c=[...sdp.matchAll(/^a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ (host|srflx|prflx)/gim)].map(m=>m.slice(1,5).join(' ')).slice(0,12);return b64([kind+(far?'1':'0'),g(/^a=ice-ufrag:(.*)$/m),g(/^a=ice-pwd:(.*)$/m),g(/^a=fingerprint:sha-256 (.*)$/mi).replace(/:/g,'').toUpperCase(),...c].join('\n'))};
const unpack=(kind,code)=>{let L;try{L=un(String(code).trim().replace(/^.*#j=/s,'').replace(/\s+/g,'')).split('\n')}catch(e){throw Error('bad code')}const[h,u,p,f,...c]=L;if(!/^[oa][01]$/.test(h??'')||!OK.u.test(u)||!OK.p.test(p)||!OK.f.test(f)||c.length>12||!c.every(x=>OK.c.test(x)))throw Error('bad code');if(h[0]!==kind)throw Error('wrong code');
 const sdp=['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',...c.map((x,i)=>{const m=x.match(OK.c);return`a=candidate:${i+1} 1 udp ${m[1]} ${m[2]} ${m[3]} typ ${m[4]}${m[4]==='host'?'':' raddr 0.0.0.0 rport 0'}`}),'a=end-of-candidates','a=ice-ufrag:'+u,'a=ice-pwd:'+p,'a=fingerprint:sha-256 '+f.match(/../g).join(':'),'a=setup:'+(kind==='o'?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:65536',''].join('\r\n');
 return{sdp,far:h[1]==='1'}};
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,6000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
function line(pc,ch,host){const me=host?'a':'b',ot=host?'b':'a';let last="",mine={},his=null,at=0,sent=0,got=0,dirty=0,tm=0,dead=0,up=false,peers=[],cb=()=>{},off=()=>{},openCb=()=>{};
 const P=(peer,presence,t)=>({peer,by:null,isMe:false,sameTab:peer===me,kind:'viewer',guest:false,presence,updatedAt:t}),build=()=>{peers=[P(me,{...mine},0)];if(his)peers.push(P(ot,his,at))},tell=()=>queueMicrotask(()=>!dead&&cb());build();
 const push=()=>{if(up&&ch.readyState==='open'&&ch.bufferedAmount<65536){dirty=0;try{ch.send(JSON.stringify([++sent,mine]))}catch(e){}}};
 let beat=0;const end=()=>{if(dead)return;dead=1;clearInterval(tm);removeEventListener('pagehide',bye);try{ch.close()}catch(e){}pc.close();if(up)off()},bye=()=>{try{ch.send('bye')}catch(e){}end()};
 ch.onopen=()=>{if(up||dead)return;up=true;tm=setInterval(()=>{if(dirty||++beat%8===0)push()},33);push();openCb()};ch.onclose=end;
 let secs=0,many=0;/* far more messages than a fight ever needs: hang up */
 ch.onmessage=e=>{const d=e.data,sec=Math.floor(performance.now()/1000);if(sec!==secs){secs=sec;many=0}if(++many>400)return bye();if(d==='bye')return end();if(typeof d!=='string'||d.length>MAX)return;let m;try{m=JSON.parse(d)}catch(e){return}if(!Array.isArray(m)||!(m[0]>got)||!m[1]||typeof m[1]!=='object'||Array.isArray(m[1]))return;got=m[0];const s=JSON.stringify(m[1]);if(his&&s===last)return;last=s;his=m[1];at++;build();tell()};
 /* before the first connection "failed" is not final: the other side may not have pasted the answer yet */
 pc.addEventListener('connectionstatechange',()=>{if(pc.connectionState==='closed'||pc.connectionState==='failed'&&up)end()});addEventListener('pagehide',bye);
 return{host,open:f=>{up?f():openCb=f},close:bye,peers:()=>peers,presence:async d=>{mine={...mine,...d};for(const k in mine)if(mine[k]===null)delete mine[k];dirty=1;build();tell()},onPeers:(f,g)=>{cb=f;off=g??off;tell()}}}
const make=far=>{const pc=new RTCPeerConnection({iceServers:far?STUN:[]});return[pc,pc.createDataChannel('fight',{negotiated:true,id:1,ordered:false,maxRetransmits:0})]};
/* the side that invites: a code to send, and then answer(code) */
export async function invite(far){const[pc,ch]=make(far),L=line(pc,ch,true);await pc.setLocalDescription(await pc.createOffer());await gathered(pc);L.code=pack('o',pc.localDescription.sdp,far);L.answer=async c=>{const{sdp}=unpack('a',c);await pc.setRemoteDescription({type:'answer',sdp})};L.state=()=>pc.connectionState;return L}
/* the side that was invited: takes the code and makes an answer to send back */
export async function join(c){const{sdp,far}=unpack('o',c),[pc,ch]=make(far),L=line(pc,ch,false);await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);L.code=pack('a',pc.localDescription.sdp,far);L.state=()=>pc.connectionState;return L}
