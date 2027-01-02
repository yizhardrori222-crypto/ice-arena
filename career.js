/* The road from stage 1 to stage 100: what each fighter is worth, who waits on each stage, and what is in the chests.
   Nothing here draws anything. Fighters go by their number in CAST (game.js). Everything is kept on this device. */
export const RAR=[{n:'רגיל',c:'#9fb9e6',b:0},{n:'נדיר',c:'#41cf74',b:.03},{n:'נדיר במיוחד',c:'#c17bff',b:.06},{n:'מדהים',c:'#ff6a5a',b:.09},{n:'אגדי',c:'#ffc23d',b:.12},{n:'אולטרה',c:'#ff6be0',b:.16}];
export const ROF={0:0,1:1,2:1,5:2,4:2,3:3,7:3,15:3,6:4,16:4},ALL=Object.keys(ROF).map(Number),TOP=20,LAST=100;
export const TIERS=['ברונזה','כסף','זהב','פלטינה','יהלום','מאסטר','אלוף','מיתי','אגדי','אלוף העולם'],tierOf=L=>Math.min(9,Math.floor((L-1)/10));
/* every rarity but the first is meant to hold five fighters in the end */
export const FULL=5;
/* how strong a fighter is: 1 is the whale fighter at level 1. A rarer one starts a little higher, every level adds 2.5% */
export const power=(i,lv)=>(1+RAR[ROF[i]].b)*(1+.025*(lv-1));
const KEY='arena-save',int=(v,a,b,d)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):d;
export function load(){let q=null;try{q=JSON.parse(localStorage.getItem(KEY)??'null')}catch(e){}const own={0:1};for(const i of ALL){const l=q?.own?.[i];if(Number.isInteger(l)&&l>0)own[i]=Math.min(TOP,l)}
 return{v:1,L:int(q?.L,1,LAST,1),champ:q?.champ?1:0,ultra:q?.ultra?1:0,own,packs:Array.isArray(q?.packs)?q.packs.filter(x=>x===0||x===1||x===2||x===3).slice(0,200):[],dry:int(q?.dry,0,99,0),n:int(q?.n,0,1e6,0),won:int(q?.won,0,1e6,0),lost:int(q?.lost,0,1e6,0),seen:Array.isArray(q?.seen)?q.seen.filter(i=>ALL.includes(i)):[]}}
export const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
/* the rival on a stage. Always the same one on the same stage, so a lost fight can be tried again */
const rnd=n=>{let x=Math.imul(n+11,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296};
const who=(L,me)=>{let c=1;for(let l=2;l<=L;l++){const m=Math.min(4,2+Math.floor(l/18)),a=ALL.filter(i=>ROF[i]<=m&&i!==me&&i!==c);c=l%10===0?((l/10)%2?6:16):a[Math.floor(rnd(l)*a.length)]}return c===me?(c===1?2:c===6?16:6):c};
/* how hard: [stage, mind, damage, rest between attacks, warning before a blow, guard, charging, strength]. Between two lines it climbs evenly.
   1-5 really easy, 6-10 quite easy, 11-20 medium, 21-30 medium and a bit, 31-50 medium-hard, 51-75 hard, 76-90 very hard, 91-99 brutal, and the last one is the worst */
const HARD=[[1,.04,.50,2.0,.26,.40,.60,.80],[5,.08,.58,1.8,.22,.45,.65,.86],[6,.16,.68,1.55,.16,.58,.72,.90],[10,.28,.80,1.35,.11,.68,.82,.98],[11,.45,.95,1.05,.03,.90,.95,1.02],[20,.62,1.10,.85,-.01,1.05,1.05,1.16],[30,.74,1.22,.68,-.02,1.2,1.18,1.30],[50,.86,1.34,.50,-.03,1.36,1.32,1.50],[75,1,1.47,.35,-.04,1.5,1.5,1.58],[90,1,1.62,.27,-.05,1.62,1.65,1.70],[99,1,1.78,.20,-.06,1.72,1.8,1.80],[100,1,1.95,.16,-.06,1.85,1.95,1.90]],
 BAND=[[5,'ממש קל'],[10,'די קל'],[20,'בינוני'],[30,'בינוני קצת קשה'],[50,'בינוני קשה'],[75,'קשה'],[90,'קשה מאוד'],[99,'ממש קשה'],[100,'הכי קשה']];
export const band=L=>BAND.find(b=>L<=b[0])[1];
export function bot(L,me){const boss=L%10===0,c=who(L,me),j=Math.max(1,HARD.findIndex(h=>h[0]>=L)),a=HARD[j-1],b=HARD[j],t=(L-a[0])/(b[0]-a[0]),v=i=>a[i]+(b[i]-a[i])*t;return{L,c,boss,pow:v(7)+(boss&&L<100?.05:0),i:L<=10?0:L<=50?1:2,q:{n:band(L),k:v(1),d:v(2),w:v(3),t:v(4),g:v(5),c:v(6)}}}
/* one fight is over. A win is a stage up and a chest (a better one by CHEST), and a loss takes nothing */
export function result(s,win){if(!win){s.lost++;return{win}}const L=s.L,gold=chestOf(L);s.won++;s.packs.push(gold);const up=L<LAST;if(up)s.L++;else s.champ=1;return{win,from:L,to:s.L,gold,tier:up&&tierOf(s.L)>tierOf(L),champ:!up}}
/* for testing: every fighter at once. The ones you have keep their level */
export const all=s=>{for(const i of ALL)s.own[i]??=1;s.dry=0;save(s)};
export const chests=s=>{s.packs.unshift(0,1,2,3);save(s)};
/* what is in a chest. First the rarity is drawn by CH, in percent, and then somebody of that rarity: one you still miss if there is one, else a level for one you have.
   Every second chest also holds a level for the fighter you play with, and a better chest gives more levels at once.
   There are four chests: after any win, after every tenth stage, after stage 50, and after the last one, which alone may hold an ultra */
export const CHEST=[{n:'תיבה',p:[0,60,25,10,5,0],up:1},{n:'תיבת זהב',p:[0,35,35,20,10,0],up:2},{n:'תיבת קריסטל',p:[0,0,40,35,25,0],up:3},{n:'תיבת האולטרה',p:[0,0,0,45,50,5],up:5}],CH=CHEST[0].p,chestOf=L=>L===LAST?3:L===50?2:L%10===0?1:0;
export function open(s,me,R=Math.random){if(!s.packs.length)return null;const gold=s.packs.shift(),{p,up:n}=CHEST[gold];let r=R()*100,q=1;while(q<5&&(r-=p[q])>=0)q++;/* nobody is ultra yet: the first one drawn is kept for the day there is, and after that it counts as legendary */if(q===5&&!ALL.some(i=>ROF[i]===5)){if(s.ultra)q=4;else{s.ultra=1;s.n++;save(s);return{c:-1,isNew:true,ticket:true,lv:1,gold,r:5}}}
 const of=ALL.filter(i=>ROF[i]===q),no=of.filter(i=>!s.own[i]),pick=a=>a[Math.floor(R()*a.length)],lift=c=>{const was=s.own[c];return{c,was,lv:s.own[c]=Math.min(TOP,was+n)}};let g;
 if(no.length){const c=pick(no);s.own[c]=1;g={c,isNew:true,lv:1}}else{const a=of.filter(i=>s.own[i]<TOP);g=a.length?lift(pick(a)):{c:pick(of),max:true,lv:TOP}}
 s.n++;if(s.n%2===0&&s.own[me]&&s.own[me]<TOP&&g.c!==me)g.plus=lift(me);g.gold=gold;g.r=q;save(s);return g}
