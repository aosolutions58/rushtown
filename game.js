// Rushtown: een 3D shooter in de browser. Spelregels, bots, besturing en 3D-weergave.
if(!window.THREE)document.getElementById("msg").textContent="De 3D-weergave kon niet laden. Controleer je internet en open de pagina opnieuw.";
else{
const $=i=>document.getElementById(i),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=v=>Number.isFinite(+v)?clamp(+v,-1e7,1e7):0,mix=(a,b,k)=>a+(b-a)*k;
const COL=['#943f33','#b08a38','#3d5d80','#5f4c8c','#9c4f76','#6b4c33','#dad7ce','#39434a'];
const BOTS=['Kees','Mila','Sjors','Fenna','Joop','Truus','Daan','Noor','Guus'];
const TALL=88,GUNH=60,CRATE=56,STEP=26,ISLE=1700,R=24,MAX=8,FILL=10,PAUSE=27,SHOW=4.5;
// Teamgevecht: punten om te winnen, langste duur, wachttijd na uitschakelen, plek en straal van de pleinen.
// WIN: zoveel rondes wint het teamgevecht. RLIM: hoe lang een ronde hooguit duurt. LANE: de drie banen naar de overkant.
const WIN=4,RLIM=100,LIM=300,BACK=3;let LANE,HOME,FLAG;
// Verover de vlag: vlagplekken, vlaggen om te winnen, wachttijd na uitschakelen, aftellen voor elk potje.
const CAPS=3,BACK2=5,LEAD=3.6;
// schade, tijd tussen schoten, magazijn, herladen, snelheid, levensduur, spreiding, kogels. Voor spelers: far = bereik, full = tot hier volle schade, sp = spreiding.
const GUN=[{n:'Pistool',d:15,r:.22,m:12,l:1.1,v:2200,t:.3,s:.03,b:1,L:26,far:1300,full:500,sp:.011,g:1.08,q:.06,sw:.2},{n:'Ratelaar',d:10,r:.095,m:30,l:1.6,v:2500,t:.32,s:.05,b:1,L:32,far:1900,full:800,sp:.017,g:1,q:.13,sw:.3},
  {n:'Hagelgeweer',d:11,r:.64,m:6,l:1.8,v:2000,t:.19,s:.02,b:7,L:34,far:620,full:260,sp:.016,g:.97,q:.12,sw:.34},{n:'Langeloop',d:70,r:1.1,m:5,l:2.1,v:4500,t:.4,s:.004,b:1,L:46,far:2900,full:2900,sp:.0008,g:.92,q:.2,sw:.42}],HEAD=1.6,FAST=11000,range=w=>GUN[w].far,isBot=id=>id[0]==='~',fall=(w,d)=>{const g=GUN[w];return d<g.full?1:mix(1,.55,Math.min(1,(d-g.full)/(g.far-g.full)))};
const tall=p=>p.cr?58:TALL,gunH=p=>(p.cr?34:GUNH)+(p.lf||0);
const STORM=[[20,20,1050,4],[14,20,620,6],[12,16,290,10],[8,20,0,16]];

/* ---------- instellingen en statistiek ---------- */
const load=(k,d)=>{try{return{...d,...JSON.parse(localStorage[k]||'{}')}}catch{return d}},store=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch{}};
const set=load('storm-set',{q:'auto',m:1,v:.7,b:1,a:true,af:false,z:1,gm:1,lw:1,ht:0,mu:true,cm:true,cd:1,op:true}),tot=load('storm-tot',{n:0,w:0,k:0});set.m=clamp(+set.m||1,.3,2.5);set.z=clamp(+set.z||1,.8,1.3);set.v=clamp(+set.v>=0?+set.v:.7,0,1);if(![0,1,2,3].includes(set.b))set.b=1;
if(![0,1,2].includes(set.gm))set.gm=1;if(![0,1,2].includes(set.mp))set.mp=0;if(![1,2,3].includes(set.lw))set.lw=1;if(!(set.ht>=0&&set.ht<7))set.ht=0;if(!Number.isFinite(tot.x))tot.x=tot.k*10+tot.w*50+tot.n*20;
// Ervaring: elk niveau vraagt iets meer dan het vorige en geeft om de zoveel tijd een nieuwe hoed.
const HATS=[['Pet',1],['Helm',1],['Band',1],['Bush',2],['Muts',4],['Nacht',6],['Elite',10]];
const level=(x=tot.x)=>{let l=1;while(l<99&&x>=80+40*l)x-=80+40*l++;return[l,x,80+40*l]};if(HATS[set.ht][1]>level()[0])set.ht=0;
let gained=0;const gain=(n,why)=>{if(G?.m===3)return;const a=level()[0];tot.x+=n;gained+=n;store('storm-tot',tot);const e=document.createElement('div');e.innerHTML=`<b>+${n}</b> ${why}`;$('pts').append(e);while($('pts').children.length>3)$('pts').firstChild.remove();setTimeout(()=>e.remove(),1900);
  const b=level()[0];if(b>a){const h=HATS.find(h=>h[1]===b);toast(`Niveau ${b}!`+(h?` Nieuwe hoed: ${h[0]}`:''),performance.now(),3200);[659,880,1175,1568].forEach((f,i)=>setTimeout(()=>beep(f,.3,'triangle',f,.1,0,.3),i*90));say({lv:b})}};
const HARD=[{e:2.5,w:1.4,d:.5},{e:1.9,w:.9,d:.6},{e:1.1,w:.45,d:.85},{e:.6,w:.22,d:1.15}];
// Bots passen zich per speler aan: wie veel vaker uitschakelt dan sneuvelt krijgt scherpere bots, wie het moeilijk heeft mildere.
const skill=o=>{const l=clamp(set.b+(o&&!o.bt?clamp((o.k-o.d)*.2,-.7,1.4):0),0,3),i=Math.min(2,Math.floor(l)),f=l-i,a=HARD[i],b=HARD[i+1];return{e:mix(a.e,b.e,f),w:mix(a.w,b.w,f),d:mix(a.d,b.d,f)}};

const wrap=d=>{d%=TAU;return d>Math.PI?d-TAU:d<-Math.PI?d+TAU:d};
/* ---------- eiland: volgt helemaal uit het zaadje ---------- */
// Drie lange, brede banen tussen twee teamkanten, met ruime doorgangen. Links en rechts zijn gelijk, dus eerlijk.
// Plattegrond, een teken is 80 bij 80. # gebouw, P verhoging, <>^v trap omhoog, A poort, T tunnel, o O kisten, b tonnen,
// - | laag muurtje, m kraam, f fontein, g gras, s struik, t palm, c kist met buit.
// Stad heeft drie routes: Long (noord, lang en open, met aan elke kant een hoge plek), Midden (kisten en hoekjes) en Short (zuid, smalle overdekte gangen).
const STAD=`#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
#g.>PcPP......b........b......PPcP<.g#
#..#PPPP......................PPPP#..#
#......^..O................O..^......#
#..#####.........b..b.........#####..#
#..#####...-..............-...#####..#
#..#####...####...##...####...#####..#
#..#####...####...##...####...#####..#
#...####...####...##...####...####...#
#...####...####...##...####...####...#
#........#...f....##....f...#........#
#.....b..#........##........#..b.....#
#...#....#.......o##o.......#....#...#
#...#...O....##........##....O...#...#
#...#........##..PPPP..##........#...#
#...#..o........>PPPP<........o..#...#
#...#....#...m...PPPP...m...#....#...#
#...#....#........OO........#....#...#
#........#...O..........O...#........#
#......b.....#....mm....#.....b......#
#...#####TT#####TT##TT#####TT#####...#
#...#cTTTTT#TTT#TTTTTT#TTT#TTTTTc#...#
#...#TTTTTT#TTTTTT##TTTTTT#TTTTTT#...#
#....TTT#TT#TTTTTT##TTTTTT#TT#TTT....#
#....TTT#TTTTT##TTTTTT##TTTTT#TTT....#
#...#####TTTTT##TTTTTT##TTTTT#####...#
#...##TTTTT###TTTT##TTTT###TTTTT##...#
#....TTTTT#TTTTTTT##TTTTTTT#TTTTT....#
#....TTTTTTTTT#TTTTTTTT#TTTTTTTTT....#
#gg.#####TTcT##TTTTTTTT##TcTT#####.gg#
######################################`.split('\n'),BAAN=`##############################
##############################
##############################
#...S...o...|...H...O..H.....#
#...S...o...|...H...O..H.....#
#...S...o...|...H......H.....#
##########################..o#
##########################..O#
##########################WWW#
##########################...#
##########################...#
#......H...o...H.....O..|....#
#......H...o...H..O..O..|....#
#......H...o...H..O.....|....#
#...##########################
#===##########################
#...##########################
#---##########################
#...##########################
#.....H...b...W...|..H..E..###
#.....H.......W...|..H..E..###
#.....H.....oOW...|..H..E..###
##############################
##############################
##############################`.split('\n'),HAVEN=`~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~PPPuQQQQ####QQQQuPPP~~~~~
~~~~~PcPPQQQQ####QQQQPPcP~~~~~
~~~~~PPPP>QQQQQQQQQQ<PPPP~~~~~
#.....^^.....K..K.....^^.....#
#....o...K...K..K...K...o....#
#........K..b....b..K........#
#..CCC..DDD...KK...DDD..CCC..#
#.............KK.............#
#..DDD..CCC...KK...CCC..DDD..#
#...........O....O...........#
#....K..o...##TT##...o..K....#
#....K......TTTTTT......K....#
#....K..o...##TT##...o..K....#
#...........O....O...........#
#..DDD..CCC...KK...CCC..DDD..#
#.............KK.............#
#..CCC..DDD...KK...DDD..CCC..#
#......K..............K......#
#....|.K..o........o..K.|....#
#...........K....K...........#
#..c..>PPP<.K....K.>PPP<..c..#
#.....#####.K.oo.K.#####.....#
#..o..#####..c..c..#####..o..#
##############################`.split('\n'),PORT=1e6,COURSE=2e6,DUMMY=[[11,4],[18,3],[27,4],[27,11],[19.5,11],[9,13],[2,13],[9,20],[20,19]],CELL=80,tx0=c=>(c-(TC-1)/2)*CELL,ty0=r=>(r-(TR-1)/2)*CELL,cellAt=(x,y)=>TOWN[Math.floor(y/CELL+TR/2)]?.[Math.floor(x/CELL+TC/2)]||'';
const rampH=(o,x,y)=>clamp(((x-o[0])*o[2]+(y-o[1])*o[3])/CELL+.5,0,1)*CRATE+(o[4]||0);
// TC, TR: maat van de kaart in vakken. EIL: hoeveel groter het eiland eromheen is. LANE: de drie routes (Long, Midden, Short).
let M=null,TOWN=STAD,TC=38,TR=31,EIL=1.28;
// Oefenbaan: S start, E eind, H en = balk waar je onderdoor slidet, W hoge muur (via de kisten ernaast).
function island(seed){
  const oef=seed>=COURSE,hv=!oef&&seed>=PORT;TOWN=oef?BAAN:hv?HAVEN:STAD;TC=TOWN[0].length;TR=TOWN.length;EIL=TC>30?1.28:1;
  {const X=TC*40;HOME=[[200-X,0],[X-200,0]];FLAG=[[240-X,0],[X-240,0]];LANE=TC>30?[[0,-960],[0,80],[0,720]]:[[0,-620],[0,40],[0,660]]}
  let s=seed|0;const q=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  // vak: x, y, halve breedte, halve diepte, bovenkant, onderkant, soort
  // Haven: ~ water, C en K container (ligt en staat), D twee op elkaar, Q bovendek, u kist op het dek.
  const m={seed,hv,zee:!oef,box:[],ramp:[],rock:[],tree:[],bush:[],house:[],loot:[],kinds:'',z:[]};
  const isP=(c,r)=>{const k=TOWN[r][c];return k==='P'||k==='u'||k==='c'&&(TOWN[r][c-1]==='P'||TOWN[r][c+1]==='P')};
  const merge=(hit,mw,mh,f)=>{const done=new Set();for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){const ok=(c,r)=>c<TC&&r<TR&&!done.has(r*TC+c)&&hit(c,r);if(!ok(c,r))continue;let w=1,h=1;while(w<mw&&ok(c+w,r))w++;for(;h<mh;h++){let a=1;for(let i=0;i<w;i++)if(!ok(c+i,r+h)){a=0;break}if(!a)break}
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)done.add((r+j)*TC+c+i);f(tx0(c+(w-1)/2),ty0(r+(h-1)/2),w*40,h*40,c,r)}};
  merge((c,r)=>TOWN[r][c]==='#',5,4,(x,y,w,h,c,r)=>m.box.push([x,y,w,h,[184,206,232,196,254][(c*7+r*3)%5],0,'#']));
  merge(isP,9,9,(x,y,w,h)=>m.box.push([x,y,w,h,CRATE,0,'P']));
  if(hv){const is=K=>(c,r)=>TOWN[r][c]===K;merge(is('Q'),16,9,(x,y,w,h)=>m.box.push([x,y,w,h,2*CRATE,0,'P']));merge(is('C'),3,1,(x,y,w,h)=>m.box.push([x,y,w-2,h-2,118,0,'C']));merge(is('K'),1,3,(x,y,w,h)=>m.box.push([x,y,w-2,h-2,118,0,'C']));merge(is('D'),3,1,(x,y,w,h)=>m.box.push([x,y,w-2,h-2,236,0,'D']));}
  merge((c,r)=>TOWN[r][c]==='~',30,9,(x,y,w,h)=>m.box.push([x,y,w,h,46,0,'~']));
  merge((c,r)=>TOWN[r][c]==='T',9,9,(x,y,w,h)=>{m.box.push([x,y,w,h,176,150,'T']);m.house.push([x,y,w,h])});
  const spots=[];
  for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){const k=TOWN[r][c],x=tx0(c),y=ty0(r),d={'>':[1,0],'<':[-1,0],'^':[0,-1],v:[0,1]}[k];
    if(d)m.ramp.push([x,y,...d,TOWN[r+d[1]]?.[c+d[0]]==='Q'?CRATE:0]);else if(k==='u')m.box.push([x,y,34,34,2*CRATE,CRATE,'u']);else if(k==='o')m.box.push([x,y,34,34,CRATE,0,'o']);else if(k==='O')m.box.push([x,y,34,34,2*CRATE,0,'O']);else if(k==='b')m.box.push([x,y,27,27,50,0,'b']);
    else if(k==='-')m.box.push([x,y,40,9,46,0,'-']);else if(k==='|')m.box.push([x,y,9,40,46,0,'|']);else if(k==='m')m.box.push([x,y,38,19,44,0,'m']);else if(k==='f')m.box.push([x,y,34,34,34,0,'f']);
    else if(k==='A'){const v=TOWN[r-1]?.[c]==='#'||TOWN[r+1]?.[c]==='#';m.box.push([x,y,v?13:40,v?40:13,184,130,'A'])}
    else if(k==='W')m.box.push([x,y,40,40,3*CRATE,0,'W']);else if(k==='H'||k==='='){m.low=1;m.box.push([x,y,k==='H'?11:40,k==='H'?40:11,128,62,'H'])}else if(k==='S'||k==='E')m.box.push([x,y,13,40,200,146,'A',k]);
    else if(k==='s')m.bush.push([x,y,44]);else if(k==='t')m.tree.push([x,y,13,46,1]);
    else if(k==='c'){m.loot.push([x,y,isP(c,r)?CRATE:0]);m.kinds+='c'}
    if(!oef&&'.gTP'.includes(k))spots.push([x+rnd0(q)*14,y+rnd0(q)*14,k==='P'?CRATE:0])}
  for(let i=spots.length;i>1;){const j=Math.floor(q()*i--);[spots[i],spots[j]]=[spots[j],spots[i]]}
  for(const p of spots){if(m.loot.length>=16)break;if(m.loot.every(l=>hyp(l[0]-p[0],l[1]-p[1])>330)){m.loot.push(p);m.kinds+='ha'[Math.floor(q()*2)]}}
  // buiten de muren: alleen voor het oog
  for(let i=0,n=0;i<400&&n<56;i++){const a=q()*TAU,d=(900+q()*660)*EIL,x=Math.cos(a)*d,y=Math.sin(a)*d;if(Math.abs(x)<TC*40+70&&Math.abs(y)<TR*40+70||!oef&&(y<(hv?-820:-1200)||hyp(x+183*EIL,y-1388*EIL)<430||hyp(x,y-1640*EIL)<330)||[...m.tree,...m.rock].some(o=>hyp(o[0]-x,o[1]-y)<110))continue;n++;if(n%4)m.tree.push([x,y,15,56+q()*24,d>1330*EIL?1:0]);else m.rock.push([x,y,26+q()*30])}
  if(!oef&&!hv)for(let i=0;i<11;i++)m.tree.push([(i-5)*278+q()*50,-1306,15,62,1]);// palmen langs de boulevard
  // snel opzoeken wat er in de buurt staat
  const HC=120,cells=new Map(),none={b:[],r:[],k:[],t:[]},reg=(L,k,ext)=>{for(const o of L){const[ex,ey]=ext(o);for(let i=Math.floor((o[0]-ex-72)/HC);i<=Math.floor((o[0]+ex+72)/HC);i++)for(let j=Math.floor((o[1]-ey-72)/HC);j<=Math.floor((o[1]+ey+72)/HC);j++){const id=i*1000+j;let c=cells.get(id);if(!c)cells.set(id,c={b:[],r:[],k:[],t:[]});c[k].push(o)}}};
  reg(m.box,'b',o=>[o[2],o[3]]);reg(m.ramp,'r',()=>[40,40]);reg(m.rock,'k',o=>[o[2],o[2]]);reg(m.tree,'t',o=>[o[2],o[2]]);m.at=(x,y)=>cells.get(Math.floor(x/HC)*1000+Math.floor(y/HC))||none;
  // looproutes voor de bots: een raster met de hoogte van elk punt
  const old=M;M=m;const n=m.nav={w:TC*2,h:TR*2,H:new Float32Array(TC*TR*4).fill(-1),open:[]};
  for(let j=0;j<n.h;j++)for(let i=0;i<n.w;i++){const x=(i-TC+.5)*40,y=(j-TR+.5)*40;let f=0;for(const b of m.at(x,y).b)if(b[6]==='P'&&Math.abs(x-b[0])<b[2]&&Math.abs(y-b[1])<b[3])f=b[4];for(const o of m.at(x,y).r)if(Math.abs(x-o[0])<40&&Math.abs(y-o[1])<40)f=rampH(o,x,y);if(!solid(x,y,19,f+30))n.H[j*n.w+i]=f}
  flood(n,oef?9*n.w+4:TR*n.w+5);n.open=[...n.Q.slice(0,n.qn)].map(i=>[(i%n.w-TC+.5)*40,(Math.floor(i/n.w)-TR+.5)*40,n.H[i]]);M=old;
  // stormkringen: van klein naar groot, zodat elke kring in de vorige past
  let c=n.open[Math.floor(q()*n.open.length)],rr=0;for(let i=STORM.length;i--;){if(rr){const a=q()*TAU,d=Math.sqrt(q())*(STORM[i][2]-rr)*EIL*.62;c=[c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d]}m.z.unshift([c[0],c[1]]);rr=STORM[i][2]}
  return m;
}
const rnd0=q=>q()*2-1;
function flood(n,from,to=-1){n.Q??=new Int16Array(n.w*n.h);n.P??=new Int16Array(n.w*n.h);const{Q,P,H,w}=n;P.fill(-1);let a=0,b=0;Q[b++]=from;P[from]=from;
  while(a<b){const i=Q[a++];if(i===to)break;const x=i%w;for(const[d,e]of NB){const k=i+d+e*w;if(x+d<0||x+d>=w||k<0||k>=H.length||P[k]>=0||H[k]<0||H[k]-H[i]>30)continue;if(d&&e&&(H[i+d]<0||H[i+e*w]<0||H[i+d]-H[i]>30||H[i+e*w]-H[i]>30))continue;P[k]=i;Q[b++]=k}}
  n.qn=b;return P}
const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// Volgende punt op de kortste weg, zo ver vooruit als er vrij te lopen is.
function route(p,x,y){const n=M.nav,id=(x,y)=>{const i=clamp(Math.floor(x/40+TC),0,n.w-1),j=clamp(Math.floor(y/40+TR),0,n.h-1);let b=-1,bd=1e9;for(let e=-1;e<2;e++)for(let d=-1;d<2;d++){const k=(j+e)*n.w+i+d;if(i+d<0||i+d>=n.w||!(n.H[k]>=0))continue;const l=hyp((i+d-TC+.5)*40-x,(j+e-TR+.5)*40-y);if(l<bd)bd=l,b=k}return b},pt=i=>[(i%n.w-TC+.5)*40,(Math.floor(i/n.w)-TR+.5)*40];
  const a=id(p.x,p.y),b=id(x,y);if(a<0||b<0||a===b)return[x,y];const P=flood(n,a,b);if(P[b]<0)return[x,y];const L=[];for(let i=b;i!==a&&L.length<300;i=P[i])L.push(i);L.reverse();
  let best=pt(L[0]);for(let i=1;i<Math.min(L.length,12);i++){const t=pt(L[i]),d=hyp(t[0]-p.x,t[1]-p.y),m=Math.ceil(d/16);let ok=true,h=n.H[a];for(let k=1;k<=m&&ok;k++){const u=mix(p.x,t[0],k/m),v=mix(p.y,t[1],k/m),g=n.H[Math.floor(v/40+TR)*n.w+Math.floor(u/40+TC)];if(!(g>=0)||g-h>30||solid(u,v,20,g+30))ok=false;h=g}if(ok)best=t;else break}
  return best}
const foes=(a,b)=>!G.m||G.p[a]?.tm!==G.p[b]?.tm;
const CALM={x:0,y:0,r:9e3,nx:0,ny:0,nr:9e3,left:99,mv:0,d:0};
function storm(t){t=Math.max(0,t);
  if(G?.m)return CALM;
  let c=[0,0],r=1800*EIL;
  for(let i=0;i<4;i++){const[w,s,to0,d]=STORM[i],to=to0*EIL,n=M.z[i],o={nx:n[0],ny:n[1],nr:to,d};
    if(t<w)return{x:c[0],y:c[1],r,left:w-t,mv:0,...o};t-=w;
    if(t<s){const k=t/s;return{x:mix(c[0],n[0],k),y:mix(c[1],n[1],k),r:mix(r,to,k),left:s-t,mv:1,...o}}
    t-=s;c=n;r=to}
  return{x:c[0],y:c[1],r:0,left:0,mv:1,nx:c[0],ny:c[1],nr:0,d:16};
}
const rtop=o=>o[2]*.9,roof=b=>'#AT~D'.includes(b[6]);
function solid(x,y,r,h=40){const c=M.at(x,y);
  for(const b of c.b)if(h<b[4]&&h>=b[5]&&Math.abs(x-b[0])<b[2]+r&&Math.abs(y-b[1])<b[3]+r)return true;
  for(const o of c.r)if(Math.abs(x-o[0])<40+r&&Math.abs(y-o[1])<40+r&&h<rampH(o,x,y))return true;
  for(const o of c.k)if(h<rtop(o)&&hyp(x-o[0],y-o[1])<o[2]+r)return true;
  if(h<150)for(const o of c.t)if(hyp(x-o[0],y-o[1])<o[2]+r)return true;
  return false}
// Hoogte van de grond onder een speler: op alles wat hooguit een stap hoger is kun je staan.
function floor(p){if(p.pd!==undefined)return p.pd;let f=0;const c=M.at(p.x,p.y);
  for(const b of c.b)if(!roof(b)&&p.h>=b[4]-STEP&&Math.abs(p.x-b[0])<b[2]+12&&Math.abs(p.y-b[1])<b[3]+12)f=Math.max(f,b[4]);
  for(const o of c.r)if(Math.abs(p.x-o[0])<=40&&Math.abs(p.y-o[1])<=40){const h=rampH(o,p.x,p.y);if(p.h>=h-STEP)f=Math.max(f,h)}
  for(const o of c.k)if(p.h>=rtop(o)-STEP&&hyp(p.x-o[0],p.y-o[1])<o[2]+6)f=Math.max(f,rtop(o));
  return f}
function jump(p){if(waitT()||p.hp<=0)return false;
  if(p.h>floor(p)+3)return false;
  if(p.vh>0)return false;p.vh=370;p.sl=0;p.air=1;p.jp=1;return true}
function push(p){
  const c=M.at(p.x,p.y);
  for(const b of c.b){if(!roof(b)&&p.h>=b[4]-STEP||p.h+tall(p)<=b[5])continue;const cx=clamp(p.x,b[0]-b[2],b[0]+b[2]),cy=clamp(p.y,b[1]-b[3],b[1]+b[3]),dx=p.x-cx,dy=p.y-cy,d=hyp(dx,dy);
    if(d>=R)continue;if(d>0){p.x=cx+dx/d*R;p.y=cy+dy/d*R}else{const W=[[b[0]-b[2]-R,p.y],[b[0]+b[2]+R,p.y],[p.x,b[1]-b[3]-R],[p.x,b[1]+b[3]+R]].sort((u,v)=>hyp(u[0]-p.x,u[1]-p.y)-hyp(v[0]-p.x,v[1]-p.y)),t=W.find(w=>!solid(w[0],w[1],R-3,p.h+30))||W[0];p.x=t[0];p.y=t[1]}}
  for(const o of c.r){const cx=clamp(p.x,o[0]-40,o[0]+40),cy=clamp(p.y,o[1]-40,o[1]+40),dx=p.x-cx,dy=p.y-cy,d=hyp(dx,dy);if(d>=R||d===0||p.h>=rampH(o,cx,cy)-STEP)continue;p.x=cx+dx/d*R;p.y=cy+dy/d*R}
  for(const L of[c.k,c.t])for(const o of L){if(L===c.k&&p.h>=rtop(o)-STEP)continue;const dx=p.x-o[0],dy=p.y-o[1],d=hyp(dx,dy)||1,m=o[2]+R;if(d<m){p.x=o[0]+dx/d*m;p.y=o[1]+dy/d*m}}
  p.x=clamp(p.x,80-TC*40+R,TC*40-80-R);p.y=clamp(p.y,80-TR*40+R,TR*40-80-R)
}
function sight(a,b){const d=hyp(b.x-a.x,b.y-a.y),n=Math.ceil(d/26);for(let i=1;i<n;i++)if(solid(mix(a.x,b.x,i/n),mix(a.y,b.y,i/n),2,mix(a.h+62,b.h+(b.cr?34:60),i/n)))return false;return true}
const inHouse=p=>M.house.findIndex(h=>Math.abs(p.x-h[0])<h[2]&&Math.abs(p.y-h[1])<h[3]);
const inBush=p=>M.bush.findIndex(b=>hyp(p.x-b[0],p.y-b[1])<b[2]);

/* ---------- spelregels: draait bij iedereen, de host beslist ---------- */
let hits=[],hitN=0,G,B=[],N=[],shots=[],shotN=0;
function fresh(ph,m=set.gm){N=[];const hv=ph===1&&(set.mp===2||set.mp!==1&&set.vk===1);if(ph===1&&m!==3){/* onthouden wat er gespeeld is, zodat Wisselt echt om en om gaat */set.vk=hv?2:1;store('storm-set',set)}M=island(m===3?COURSE:Math.floor(Math.random()*1e6)+(hv?PORT:0));B=[];return{ph,t:ph===1&&set.cd&&m!==3?-LEAD:0,sd:M.seed,k:M.kinds,e:[],en:0,p:{},m,sc:[0,0],cp:[m===1?1:0,0],ow:[-1,-1],fl:[0,1].map(()=>({s:0,c:'',x:0,y:0,h:0,t:0}))}}
// Vlaggen. s: 0 op zijn plek, 1 gedragen, 2 gevallen. Elk team heeft er een, op de eigen kant.
const base=t=>FLAG[t^(G.sd&1)],load1=id=>id===me?set.lw:isBot(id)?[1,1,2,1,3,1,2,1,1][+id[1]]||1:who[id]?.lw||1,hasFlag=id=>G.m===2&&G.fl.some(f=>f.s===1&&f.c===id),
  flagAt=t=>{const f=G.fl[t],p=f.s===1&&G.p[f.c];return p?[p.x,p.y,p.h]:f.s?[f.x,f.y,f.h]:[...base(t),0]},waitT=()=>G.ph===1&&G.t<0;
function flags(dt,ids){for(const t of[0,1]){const f=G.fl[t],go=base(1-t);
  if(f.s===1){const p=G.p[f.c];if(!p||p.hp<=0||p.tm===t){f.s=2;f.c='';f.t=15;f.h=floor(f)}else{f.x=p.x;f.y=p.y;f.h=p.h;if(hyp(p.x-go[0],p.y-go[1])<80){G.sc[1-t]++;p.cp+=3;f.s=0;f.c=''}}}
  if(f.s===1)continue;if(f.s===2&&(f.t-=dt)<=0)f.s=0;const[x,y,h]=flagAt(t);
  for(const k of ids){const p=G.p[k];if(p.hp<=0||hyp(p.x-x,p.y-y)>58||Math.abs(p.h-h)>75)continue;if(p.tm!==t){f.s=1;f.c=k;f.x=p.x;f.y=p.y;f.h=p.h;p.iv=0;break}else if(f.s===2){f.s=0;p.cp++;break}}}}
function born(){let x=0,y=0,h=0;const L=M.nav.open,O=Object.values(G?.p||{});for(let i=0;i<60;i++){[x,y,h]=L[Math.floor(Math.random()*L.length)];if(O.every(o=>hyp(o.x-x,o.y-y)>420-i*6))break}
  return{x,y,h,vh:0,b:0,vx:0,vy:0,ix:0,iy:0,a:rnd(0,TAU),f:0,hp:100,sh:0,w:0,am:12,rl:0,cd:0,k:0,pl:0,seen:0,o:-1,oa:0,sp:0,cr:0,sl:0,heat:0,tm:0,d:0,rs:0,iv:0,ng:1,cp:0,st:0,tu:0}}
// Terug in het spel: op je eigen kant, ver van tegenstanders, even onkwetsbaar en met een goed wapen.
function back(p,tm){const lw=load1(Object.keys(G.p).find(k=>G.p[k]===p)||'~0');const h=HOME[tm^(G.sd&1)],L=M.nav.open,O=Object.values(G.p).filter(o=>o!==p&&o.hp>0);let best=-1e9,b=L[0];
  for(let i=0;i<70;i++){const c=L[Math.floor(Math.random()*L.length)];let near=700,own=200;for(const o of O){const d=hyp(o.x-c[0],o.y-c[1]);if(o.tm===tm)own=Math.min(own,d);else near=Math.min(near,d)}const v=near*1.3+Math.min(own,90)*2-hyp(c[0]-h[0],c[1]-h[1])*.8;if(v>best)best=v,b=c}
  return Object.assign(p,{x:b[0],y:b[1],h:b[2],vx:0,vy:0,vh:0,hp:100,sh:0,w:lw,am:GUN[lw].m,o:0,oa:12,rl:0,cd:0,sl:0,sc:0,sq:0,air:0,tm,rs:0,iv:2,ng:2,seen:0,px:undefined,bt:undefined,lh:0,st:0,tu:0})}
G=fresh(0);
// Spreiding: stilstaan en bukken is nauwkeurig, rennen, springen en doorschieten niet.
const calmAim=p=>(.4+p.heat*.75)*(hyp(p.vx,p.vy)>90?1.25:1)*(p.air?1.5:1)*(p.cr?.7:1)*(p.z?.45:1),wide=p=>(.6+p.heat*1.5)*(hyp(p.vx,p.vy)>90?1.35:.85)*(p.air?1.6:1)*(p.cr?.7:1)*(p.z?.5:1);
// Spreiding volgt uit het schot zelf, dus jouw toestel en de host rekenen dezelfde kogelbaan uit.
function spread(p,id,n){let h=p.am*7919+p.w*104729+n*31337|0;for(let i=0;i<id.length;i++)h=Math.imul(h,31)+id.charCodeAt(i)|0;h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return(h>>>0)/2147483648-1}
function swap(p){if(p.hp<=0||!(p.o>=0))return false;[p.w,p.o,p.am,p.oa]=[p.o,p.w,p.oa,p.am];p.rl=0;p.cd=GUN[p.w].sw;return true}
function shoot(p,id,host){
  if(p.cd>0||p.rl>0||p.hp<=0||p.rd>0)return;const g=GUN[p.w];
  if(p.am<=0){p.rl=g.l;return}
  const hs=isBot(id)?g.s:g.sp,s1=spread(p,id,1)*hs,s2=spread(p,id,2)*hs;p.am--;p.cd=g.r;p.seen=1;if(p.am<=0)p.rl=g.l;
  if(!host&&id!==me)return;
  const sf=isBot(id)?wide(p):calmAim(p);p.heat=Math.min(1.5,p.heat+[.3,.16,.5,.6][p.w]);if(id===me)fired(p.w);
  const a=p.a+s1*sf;let x=p.x+Math.cos(a)*(R+6),y=p.y+Math.sin(a)*(R+6);
  const u=p.b+s2*.6*sf,h=p.h+gunH(p);bullet(x,y,a,p.w,id,h,u);if(host){shots.push([++shotN,Math.round(x),Math.round(y),Math.round(a*1000),p.w,id,Math.round(h),Math.round(u*1000)]);if(shots.length>14)shots.shift()}
}
function bullet(x,y,a,w,o,h,u){
  shotL.push({t:performance.now(),x,y,a,w,o,h,u});  const g=GUN[w],bot=isBot(o),V=bot?g.v:FAST,life=bot?g.t:g.far/FAST;for(let i=0;i<g.b;i++){const q=a+(i-(g.b-1)/2)*.045,e=u+(g.b>1?(i%3-1)*.035:0),c=Math.cos(e)*V;if(!solid(x,y,1,h))B.push({x,y,h,vx:Math.cos(q)*c,vy:Math.sin(q)*c,vh:Math.sin(e)*V,l:life,w,o})}
  if(B.length>400)B.splice(0,B.length-400);
  muzzle(x,y,h,a,w,o);
}
// Granaat: iedereen rekent dezelfde baan uit, alleen de gooier (of de host voor bots) telt de schade.
function lob(p,id,host,l=1.5){l=clamp(l||1.5,.15,1.5);if(p.hp<=0||!(p.ng>0)||p.nc>0||G.ph!==1||waitT())return false;p.ng--;p.nc=.7;p.iv=0;p.seen=1;const u=p.b,v=clamp((p.ad||500)*1.02,170,900),x=p.x+Math.cos(p.a)*20,y=p.y+Math.sin(p.a)*20,h=p.h+62;
  toss(x,y,p.a,id,h,u,v,l);if(host){shots.push([++shotN,Math.round(x),Math.round(y),Math.round(p.a*1000),4,id,Math.round(h),Math.round(u*1000),Math.round(v),Math.round(l*1000)]);if(shots.length>14)shots.shift()}return true}
// Teamgevecht in rondes. cp[0] is het nummer van de ronde, ow[0] wie hem won (-1 bezig, 2 gelijk). Wie valt, wacht tot de volgende.
const late=()=>G.m===1&&G.ph===1&&(G.t>6||G.ow[0]>=0),alive=t=>Object.values(G.p).filter(p=>p.hp>0&&p.tm===t);
function rounds(dt,ids){
  if(G.ow[0]>=0){G.rt=(G.rt??3)-dt;if(G.rt>0)return;const w=G.sc[0]>=WIN?0:G.sc[1]>=WIN?1:-1;
    if(w>=0){for(const k of ids)G.p[k].pl=G.p[k].tm===w?1:2;G.ph=2;G.t=0;return}
    G.ow[0]=-1;G.cp[0]++;G.t=set.cd?-LEAD:0;G.dn=0;G.k=M.kinds;N=[];B=[];for(const k of ids)G.p[k].hp=0;for(const k of ids){back(G.p[k],G.p[k].tm);G.p[k].iv=.3}return}
  // Kijken alle mensen toe, dan duurt de ronde hooguit nog twintig seconden.
  const a=alive(0),b=alive(1),hum=ids.filter(k=>!isBot(k));G.dn=hum.length&&hum.every(k=>G.p[k].hp<=0)?(G.dn||0)+dt:0;if(a.length&&b.length&&G.t<RLIM&&G.dn<20)return;
  const h=L=>L.reduce((n,p)=>n+p.hp+p.sh,0),d=a.length-b.length||h(a)-h(b);G.ow[0]=d>0?0:d<0?1:2;if(d)G.sc[d>0?0:1]++;G.rt=3.2}
function toss(x,y,a,o,h,u,v=700,l=1.5){const c=Math.cos(u)*v;if(solid(x,y,5,h)){x-=Math.cos(a)*24;y-=Math.sin(a)*24}N.push({x,y,h,vx:Math.cos(a)*c,vy:Math.sin(a)*c,vh:Math.sin(u)*v+210,l,o});if(N.length>12)N.shift();noise(.12,1500,.12*near(x,y))}
function claim(id,k,dm,kind,host){if(host)hurt(G.p[k],k,dm,id,kind);else if(id===me){hits.push([++hitN,k,dm,-hitN,kind]);if(hits.length>20)hits.shift()}}
function fly(dt,host){N=N.filter(n=>{n.vh-=1050*dt;
  if(solid(n.x+n.vx*dt,n.y,5,n.h))n.vx*=-.45;else n.x+=n.vx*dt;if(solid(n.x,n.y+n.vy*dt,5,n.h))n.vy*=-.45;else n.y+=n.vy*dt;
  const h=n.h+n.vh*dt;if(h<5||solid(n.x,n.y,5,h)){if(n.vh<-120)noise(.03,2600,.1*near(n.x,n.y),'bandpass');n.vh*=-.38;n.vx*=.68;n.vy*=.68;if(h<5)n.h=5}else n.h=h;
  if((n.l-=dt)>0)return true;boom(n);
  for(const k in G.p){const q=G.p[k],d=hyp(q.x-n.x,q.y-n.y,q.h+40-n.h);if(k===n.o||q.hp<=0||q.iv>0||d>185||!foes(n.o,k)||!sight({x:n.x,y:n.y,h:n.h-40},q))continue;
    const dm=Math.round((d<55?105:mix(105,25,(d-55)/130))*(n.o[0]==='~'?.6:1));if(n.o===me){hitText(q.x,q.y,q.h+tall(q),dm,false,q.sh>0);hitFeel(q,dm,false,k)}q.hitT=.1;
    if(host?n.o===me||n.o[0]==='~':n.o===me)claim(n.o,k,dm,1,host)}
  return false})}
// Mes: kort bereik, veel schade, met een sprongetje naar voren.
const stabAt=(p,id)=>{let b='',bd=98;for(const k in G.p){const q=G.p[k],d=hyp(q.x-p.x,q.y-p.y);if(k!==id&&q.hp>0&&d<bd&&foes(id,k)&&Math.abs(q.h-p.h)<60&&Math.abs(wrap(Math.atan2(q.y-p.y,q.x-p.x)-p.a))<1.1&&sight(p,q))bd=d,b=k}return b};
function stab(p,id,host){if(p.hp<=0||p.kc>0||G.ph!==1||waitT())return false;p.kc=.65;p.kn=.22;p.cd=Math.max(p.cd,.3);p.iv=0;p.vx+=Math.cos(p.a)*260;p.vy+=Math.sin(p.a)*260;noise(.1,3200,.16*near(p.x,p.y),'bandpass');
  if(id!==me)return true;const k=stabAt(p,id);if(k){const q=G.p[k],dm=q.iv>0?0:60;if(dm){hitText(q.x,q.y,q.h+tall(q),dm,false,q.sh>0);hitFeel(q,dm,false,k);q.hitT=.1;noise(.09,900,.4);claim(id,k,dm,2,host)}}return true}
// Op dreef: 3, 5 en 8 uitgeschakeld zonder zelf te sneuvelen geeft steeds iets sterkers. Turbo is sneller rennen en herladen.
const SPREE={3:'Op dreef!',5:'Onstuitbaar!',8:'Legende!'};
function spree(q){q.st++;if(q.st===3){q.sh=Math.min(100,q.sh+50);q.ng=Math.min(3,q.ng+1)}else if(q.st===5)q.tu=12;else if(q.st>=8&&(q.st-8)%4===0){q.tu=20;q.sh=100}}
function hurt(p,id,d,by,kind=0){
  if(G.ph!==1||p.hp<=0||p.iv>0&&by||G.m===1&&G.ow[0]>=0)return;p.lh=0;const s=Math.min(p.sh,d);p.sh-=s;p.hp-=d-s;
  if(p.hp>0)return;
  p.hp=0;p.pl=1+Object.values(G.p).filter(o=>o.hp>0).length;const q=by&&by!==id&&G.p[by];p.d++;p.rs=G.m===2?BACK2:BACK;p.st=p.tu=0;if(q){q.k++;if(G.m!==3)spree(q);q.sh=Math.min(100,q.sh+25)}
  G.e.push([++G.en,q?by:'',id,q?kind?3+kind:q.w:-1]);if(G.e.length>4)G.e.shift();
}
const itemAt=p=>{let b=-1,bd=52;M.loot.forEach((l,i)=>{const k=G.k[i];if(k==='c'){const d=hyp(l[0]-p.x,l[1]-p.y);if(d<bd&&Math.abs(p.h-(l[2]||0))<70)bd=d,b=i}});return b};
const setK=(i,c)=>G.k=G.k.slice(0,i)+c+G.k.slice(i+1);
function take(p){if(p.hp<=0)return;const i=itemAt(p);if(i<0)return;setK(i,'.');p.hp=Math.min(100,p.hp+50);p.sh=Math.min(100,p.sh+75);p.ng=Math.min(3,p.ng+2)}
const reload=p=>{if(p.hp>0&&p.rl<=0&&p.am<GUN[p.w].m)p.rl=GUN[p.w].l};
const d1=(p,o)=>o?hyp(o.x-p.x,o.y-p.y):9e9;
function think(p,id,dt){
  const z=storm(G.t),b=p.bt??={tx:0,ty:0,n:0,side:0,st:0,err:0,re:0};b.n-=dt;b.st-=dt;b.re-=dt;
  if(b.n<=0){b.n=rnd(.25,.5);const old=b.foe;b.foe='';let bd=(TC>30?[600,900,420,1700]:[560,720,340,1150])[p.w];
    for(const k in G.p){const o=G.p[k];if(k===id||o.hp<=0||o.iv>0||!foes(id,k))continue;const d=hyp(o.x-p.x,o.y-p.y)*(o.st>=3?.6:1);
      if(hasFlag(k)&&d<900&&sight(p,o)){bd=-1;b.foe=k}else if(d<bd&&(d<150||o.seen>0||inBush(o)<0)&&sight(p,o)){bd=d;b.foe=k}}
    if(b.foe&&b.foe!==old)b.re=skill(G.p[b.foe]).w;
    if(!b.foe&&old&&G.p[old]?.hp>0&&!G.m){b.tx=G.p[old].x;b.ty=G.p[old].y;b.go=2.5}
    // Ziet een maat iemand, dan help je mee.
    if(!b.foe&&G.m&&Math.random()<.3)for(const k in G.p){const o=G.p[k],f=o.tm===p.tm&&k!==id&&o.hp>0&&o.bt?.foe&&G.p[o.bt.foe];if(f&&f.hp>0&&hyp(o.x-p.x,o.y-p.y)<620&&(TC<=30||Math.abs(f.y-LANE[b.ln||0][1])<420)&&!Object.values(G.p).some(q=>q!==p&&q.bt?.hlp===o.bt.foe&&q.bt.go>0)){b.hlp=o.bt.foe;b.tx=f.x;b.ty=f.y;b.go=2.5;break}}
    // Zwak of leeg: zoek het dichtste plekje waar de tegenstander je niet ziet.
    {const f=G.p[b.foe];b.cx=(b.cx||0)-.4;if(f&&b.cx<=0&&!(b.cv>0)&&(p.hp+p.sh<50||p.rl>.6)){let bd=430,c=null;for(let i=0;i<46;i++){const o=M.nav.open[Math.floor(Math.random()*M.nav.open.length)],d=hyp(o[0]-p.x,o[1]-p.y);if(d<bd&&!sight(f,{x:o[0],y:o[1],h:o[2],cr:1}))bd=d,c=o}if(c){b.cv=rnd(2,3.4);b.cx=7;b.tx=c[0];b.ty=c[1];b.go=b.cv;b.hide=c}}}
    b.err=rnd(-.17,.17)*skill(G.p[b.foe]).e;b.side=rnd(-1,1);
    const zx=z.mv||z.left<8?z.nx:z.x,zy=z.mv||z.left<8?z.ny:z.y,zr=(z.mv||z.left<8?z.nr:z.r)*.8+30;
    const pick=()=>{for(let i=0;i<40;i++){const o=M.nav.open[Math.floor(Math.random()*M.nav.open.length)];if(hyp(o[0]-zx,o[1]-zy)<zr*.8||i>34){b.tx=o[0];b.ty=o[1];return}}};b.go=(b.go||0)-.4;
    if(G.m===2&&hasFlag(id))b.cv=0;if(b.cv>0){}else if(G.m===2){
      // Verover de vlag: twee per team verdedigen, de rest valt aan over verschillende banen. Wie de vlag heeft, rent naar huis.
      const n=id.charCodeAt(id.length-1),mine=G.fl[p.tm],his=G.fl[1-p.tm],hb=base(p.tm),def=n%5===0||n%5===3,to=(x,y,r=0)=>{b.tx=x+(r?Math.cos(n*2.4)*r:0);b.ty=y+(r?Math.sin(n*2.4)*r:0)},[mx,my]=flagAt(p.tm),[hx,hy]=flagAt(1-p.tm),dm=hyp(mx-p.x,my-p.y);b.rush=0;
      if(his.c===id){to(...hb);b.rush=1}
      else if(mine.s===2&&(def||dm<800)){to(mx,my);b.rush=dm<420?1:0}
      else if(mine.s===1&&(def||dm<650))to(mx,my);
      else if(his.s===1&&!def)to(hx,hy,90);
      else if(def){if(b.go<=0||hyp(b.tx-hb[0],b.ty-hb[1])>330){b.go=rnd(3,7);for(let i=0;i<200;i++){const o=M.nav.open[Math.floor(Math.random()*M.nav.open.length)],d=hyp(o[0]-hb[0],o[1]-hb[1]);if(d<300&&d>90){b.tx=o[0];b.ty=o[1];break}}}}
      else{const ln=[0,LANE[0][1],LANE[2][1]][TC>30&&p.w===3?1:TC>30&&p.w===2?2:(n+Math.floor(G.t/40))%3],side=Math.sign(hx);if(ln&&his.s===0&&p.x*side<-120)to(0,ln);else to(hx,hy);b.rush=hyp(hx-p.x,hy-p.y)<170?1:0}}
    else if(G.m){
      // Ieder zijn eigen baan naar de overkant, daarna op zoek naar wie er nog over is. Zo klontert niemand samen.
      const M8=Object.keys(G.p).filter(k=>isBot(k)&&G.p[k].tm===p.tm),n=M8.indexOf(id),open=M.nav.open,any=f=>{for(let i=0;i<400;i++){const o=open[Math.floor(Math.random()*open.length)];if(f(o)){b.tx=o[0];b.ty=o[1];return 1}}},free=o=>Object.keys(G.p).every(k=>k===id||G.p[k].tm!==p.tm||!G.p[k].bt||hyp((G.p[k].bt.tx||0)-o[0],(G.p[k].bt.ty||0)-o[1])>190);
      if(b.rn!==G.cp[0]){b.rn=G.cp[0];b.via=1;b.go=0;/* op Stad past de route bij het wapen: sniper op Long, shotgun in Short */b.ln=TC>30&&Math.random()<.85&&p.w===3?0:TC>30&&Math.random()<.85&&p.w===2?2:(n+G.cp[0])%3}
      if(b.go<=0||hyp(b.tx-p.x,b.ty-p.y)<50){const Z=LANE[b.ln],own=-Math.sign(HOME[1^p.tm^(G.sd&1)][0]);
        if(b.via){b.via=0;b.go=rnd(7,10);if(TC>30)any(o=>Math.abs(o[1]-Z[1])<240&&o[0]*own>60&&o[0]*own<700&&free(o));else any(o=>hyp(o[0]-Z[0],o[1]-Z[1])<330&&free(o))}
        // Op de grote kaart houdt ieder zijn eigen route vast. Na 26 seconden, of met weinig over, gaan ze zoeken.
        else if(TC>30&&G.t<26&&alive(1-p.tm).length>1){b.go=rnd(4,8);const hoog=p.w===3&&Math.random()<.65;hoog&&any(o=>o[2]===CRATE&&o[1]<-900&&o[0]*own>0)||any(o=>Math.abs(o[1]-Z[1])<260&&o[0]*own>-650&&o[0]*own<900&&hyp(o[0]-p.x,o[1]-p.y)>200&&free(o))}
        else{b.go=TC>30?rnd(2.5,4.5):rnd(5,9);const F=alive(1-p.tm),f=TC>30?F.sort((a,c)=>hyp(a.x-p.x,a.y-p.y)-hyp(c.x-p.x,c.y-p.y))[0]:F[Math.floor(Math.random()*F.length)],far=G.t>(TC>30?32:45)?260:520;if(f)any(o=>{const d=hyp(o[0]-f.x,o[1]-f.y);return d<far&&d>90&&free(o)})||any(o=>hyp(o[0]-f.x,o[1]-f.y)<far)}}}
    else if(hyp(p.x-zx,p.y-zy)>zr){if(hyp(b.tx-zx,b.ty-zy)>zr)pick()}
    else if(b.go<=0){let best=700,f=0;M.loot.forEach((l,i)=>{const c=G.k[i];if(c==='.'||c==='c'||(c==='h'?p.hp>75:p.sh>60)||hyp(l[0]-zx,l[1]-zy)>zr)return;
        const d=hyp(l[0]-p.x,l[1]-p.y);if(d<best)best=d,f=1,b.tx=l[0],b.ty=l[1]});
      if(!f&&(hyp(b.tx-p.x,b.ty-p.y)<60||Math.random()<.02))pick()}
    b.sx=b.sy=0;if(G.m&&!(b.cv>0)&&!b.rush)for(const k in G.p){const o=G.p[k],d=hyp(o.x-p.x,o.y-p.y);if(k!==id&&o.hp>0&&o.tm===p.tm&&d<150){const w=(1-d/150)*1.1/(d||1);b.sx+=(p.x-o.x)*w;b.sy+=(p.y-o.y)*w}}
    b.wp=route(p,b.tx,b.ty);
    if(hyp(p.vx,p.vy)<60&&b.st<-.6)b.st=rnd(.4,.9),b.sa=rnd(0,TAU),jump(p);
  }
  if(b.wp&&hyp(b.wp[0]-p.x,b.wp[1]-p.y)<26&&hyp(b.tx-p.x,b.ty-p.y)>40)b.wp=route(p,b.tx,b.ty);const wx=b.wp?b.wp[0]:b.tx,wy=b.wp?b.wp[1]:b.ty;b.cr=(b.cr||0)-dt;p.cr=b.cr>0?1:0;
  p.sp=0;let dx=wx-p.x,dy=wy-p.y,l=hyp(dx,dy)||1;dx/=l;dy/=l;p.f=0;const o=G.p[b.foe];let aim=Math.atan2(dy,dx);
  if(o&&o.hp>0){const ex=o.x-p.x,ey=o.y-p.y,d=hyp(ex,ey)||1,lead=d/GUN[p.w].v*.6;aim=Math.atan2(ey+o.vy*lead,ex+o.vx*lead)+b.err*.75;p.b=Math.atan2(o.h+(o.cr?30:46)-p.h-GUNH,d)+b.err*.12;
    const want=(TC>30?[260,330,110,800]:[260,220,120,400])[p.w],s=clamp((d-want)/90,-1,1);if(!(b.cv>0)&&!b.rush&&hyp(p.x-z.x,p.y-z.y)<z.r*.9){dx=ex/d*s-ey/d*b.side;dy=ey/d*s+ex/d*b.side}p.f=b.re<=0?1:0;if(b.re<=0&&d>260&&d<620&&p.ng>0&&Math.random()<.004*(set.b+.5)){p.b=0;p.ad=d;if(lob(p,id,true))b.re=.5}if(Math.random()<.004)jump(p)}
  else{reload(p);p.sp=hyp(b.tx-p.x,b.ty-p.y)>200?1:0;if(p.sp&&hyp(wx-p.x,wy-p.y)>170&&Math.random()<.004)b.cr=.75}
  if(b.rush&&p.f&&!(d1(p,o)<330))p.f=0;if(b.rush&&!p.f)p.sp=1
  // Geraakt worden? Een goede bot duikt opzij in plaats van stil te blijven staan.
  if(b.dd>0){b.dd-=dt;p.cr=p.air?1:p.cr}else if(o&&p.hitT>.08&&!b.rush&&!(p.dc>0)&&Math.random()<.02+.035*set.b&&jump(p)){b.dd=.5;b.st=.45;b.sa=Math.atan2(o.y-p.y,o.x-p.x)+(Math.random()<.5?1.6:-1.6)}
  // In dekking: bukken, herladen en even bijkomen.
  if(b.cv>0){b.cv-=dt;if(hyp(b.hide[0]-p.x,b.hide[1]-p.y)<34){dx=dy=0;p.cr=1;p.sp=0;if(!o)reload(p)}else if(!o)p.sp=1}
  if(b.st>0&&!(b.cv>0)){dx=Math.cos(b.sa);dy=Math.sin(b.sa)}
  if(!(b.cv>0)){dx+=b.sx||0;dy+=b.sy||0}l=Math.max(1,hyp(dx,dy));p.ix=dx/l*.92;p.iy=dy/l*.92;let da=(aim-p.a)%TAU;if(da>Math.PI)da-=TAU;if(da<-Math.PI)da+=TAU;p.a+=da*.14;
}
function step(dt,host){
  G.t+=dt;const z=storm(G.ph===1?G.t:0),ids=Object.keys(G.p);
  if(host&&G.ph===2&&G.t>PAUSE){restart();return}
  for(const id of ids){
    const p=G.p[id];if(p.hp<=0){p.rs=Math.max(0,(p.rs||0)-dt);if(host&&G.m===2&&G.ph===1&&p.rs<=0)back(p,p.tm);continue}const bot=id[0]==='~';if(waitT()){p.ix=p.iy=p.f=p.sp=p.cr=0;p.vx=p.vy=0}else p.iv=Math.max(0,p.iv-dt);if(p.f&&G.ph===1&&p.rl<=0)p.iv=0;p.nc=Math.max(0,(p.nc||0)-dt);p.kc=Math.max(0,(p.kc||0)-dt);p.kn=Math.max(0,(p.kn||0)-dt);p.lh=(p.lh||0)+dt;if(host&&G.m&&G.m!==3&&p.lh>4&&p.hp<100)p.hp=Math.min(100,p.hp+22*dt);
    if(host&&bot&&G.ph===1&&G.t>=0){if(G.m===3){p.ix=0;p.iy=p.sway?Math.sin(G.t*1.7)*.42:0}else think(p,id,dt)}
    p.hitT=Math.max(0,(p.hitT||0)-dt);p.cd=Math.max(0,p.cd-dt);p.seen=Math.max(0,p.seen-dt);
    p.tu=Math.max(0,(p.tu||0)-dt);if(p.rl>0){p.rl-=dt*(p.tu>0?1.7:1);if(p.rl<=0){p.rl=0;p.am=GUN[p.w].m}}
    p.heat=Math.max(0,p.heat-dt*1.7);p.sl=Math.max(0,p.sl-dt);const mv=hyp(p.ix,p.iy)>.5,run=p.sp&&!p.f&&mv;
    if(run)p.rd=GUN[p.w].q;else p.rd=Math.max(0,(p.rd||0)-dt);p.dc=Math.max(0,(p.dc||0)-dt);p.dv=Math.max(0,(p.dv||0)-dt);
    // Nooit rechtop onder een lage balk. Bukknop tijdens een slide breekt hem af, zodat je meteen weer kunt rennen.
    if(M.low&&!p.cr&&p.h<20&&M.at(p.x,p.y).b.some(b=>b[5]===62&&Math.abs(p.x-b[0])<b[2]+R&&Math.abs(p.y-b[1])<b[3]+R))p.cr=1;
    if(p.sl>.05&&!p.cr&&!bot){const l=hyp(p.vx,p.vy);p.sl=0;p.sc=.35;if(l>375){p.vx*=375/l;p.vy*=375/l}}
    if(p.dv>0)p.cr=1;
    // Sliden: bukken tijdens het sprinten. Springen uit een slide houdt de vaart vast.
    p.sc=Math.max(0,(p.sc||0)-dt);p.sq=p.cr&&!p.c0?.4:Math.max(0,(p.sq||0)-dt);p.c0=p.cr;const l0=hyp(p.vx,p.vy);
    // Duiken: bukken in de lucht. Je vliegt laag in de richting waarin je loopt en komt glijdend neer.
    if(p.sq>0&&p.cr&&p.air&&mv&&!(p.dc>0)&&!(p.mt>0)&&p.h-floor(p)>8){const l=hyp(p.ix,p.iy);p.dv=.6;p.dc=1.7;p.sq=0;p.vx=p.ix/l*465;p.vy=p.iy/l*465;p.vh=Math.max(70,p.vh*.35+70);if(id===me){noise(.22,1400,.2);buzz(16)}}
    if(p.dv>0&&!p.air){p.dv=0;p.sl=.32;p.sc=Math.max(p.sc,.7);if(id===me)noise(.3,700,.14)}
    if(p.sq>0&&p.cr&&!p.air&&l0>(bot?245:170)&&!(p.sc>0)){p.sl=.85;p.sc=1.15;p.sq=0;p.vx*=510/l0;p.vy*=510/l0;if(id===me){noise(.55,1500,.16);noise(.3,700,.12);buzz(14)}}
    const v=(p.cr?140:p.f?205:run?(hasFlag(id)?265:300)*(p.tu>0?1.13:1):225*(p.tu>0?1.13:1))*GUN[p.w].g,k=1-Math.exp(-(p.sl>0?1.1:p.air?l0>v?.9:6:isBot(id)||l0>v*1.1?13:20)*dt);p.vx+=(p.ix*v-p.vx)*k;p.vy+=(p.iy*v-p.vy)*k;p.x+=p.vx*dt;p.y+=p.vy*dt;push(p);
    p.vh-=1050*dt;p.h+=p.vh*dt;for(const b of M.at(p.x,p.y).b)if(b[5]>TALL&&p.h<b[5]&&p.h+TALL>b[5]-3&&Math.abs(p.x-b[0])<b[2]+R&&Math.abs(p.y-b[1])<b[3]+R){p.h=b[5]-TALL-3;p.vh=Math.min(0,p.vh)}
    const fl=floor(p);if(p.h<=fl||!p.air&&p.vh<=0&&p.h-fl<18){p.h=fl;p.vh=0;p.air=0;p.mn=0;p.jp=0}else p.air=1;p.mt=Math.max(0,(p.mt||0)-dt);
    // Klimmen: in de lucht tegen een rand aan trek je jezelf omhoog, maar alleen als je zelf gesprongen hebt.
    if(p.air&&p.jp&&!p.mn&&mv&&p.vh<170){const l=hyp(p.ix,p.iy)||1,x=p.x+p.ix/l*40,y=p.y+p.iy/l*40;for(const b of M.at(x,y).b){const t=b[4]-p.h;if(roof(b)||t<=STEP||t>74||Math.abs(x-b[0])>b[2]||Math.abs(y-b[1])>b[3]||solid(x,y,12,b[4]+20))continue;p.mn=1;p.mt=.34;p.vh=Math.sqrt(2100*(t+9));if(id===me){noise(.12,1200,.14);setTimeout(()=>noise(.08,700,.16),170)}break}}
    if(p.f&&G.ph<2)shoot(p,id,host);
    if(!host)continue;
    M.loot.forEach((l,i)=>{const c=G.k[i];if(c==='.'||Math.abs(l[0]-p.x)>44||Math.abs(l[1]-p.y)>44||Math.abs(p.h-(l[2]||0))>50)return;
      if(c==='h'&&p.hp<100){p.hp=Math.min(100,p.hp+40);setK(i,'.')}else if(c==='a'&&p.sh<100){p.sh=Math.min(100,p.sh+50);setK(i,'.')}});
    if(G.ph===1&&hyp(p.x-z.x,p.y-z.y)>z.r){p.out=(p.out||0)+dt;if(p.out>.5){p.out=0;const s=p.sh;p.sh=0;hurt(p,id,z.d/2,'');p.sh=p.hp?s:0}}
  }
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=G.p[ids[i]],b=G.p[ids[j]];if(a.hp<=0||b.hp<=0||Math.abs(a.h-b.h)>TALL)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||1,o=(2*R-d)/2;if(o>0){a.x-=dx/d*o;a.y-=dy/d*o;b.x+=dx/d*o;b.y+=dy/d*o}}
  B=B.filter(b=>{
    b.l-=dt;if(b.l<=0)return false;
    const nn=Math.max(2,Math.ceil((isBot(b.o)?GUN[b.w].v:FAST)*dt/16));
    for(let i=0;i<nn;i++){b.x+=b.vx*dt/nn;b.y+=b.vy*dt/nn;b.h+=b.vh*dt/nn;
      if(b.h<0||solid(b.x,b.y,2,b.h)){impact(b,b.h<2?'#c9a86a':'#fff0cf');return false}
      for(const id of ids){const p=G.p[id];if(id===b.o||p.hp<=0||!foes(id,b.o))continue;if(b.h<p.h||b.h>p.h+tall(p)+4||hyp(p.x-b.x,p.y-b.y)>R+(isBot(b.o)?0:3+Math.min(9,(GUN[b.w].far-b.l*FAST)*.008)))continue;const hd=b.h>p.h+tall(p)-24;
        if(p.iv>0){impact(b,'#bfe9ff',1);return false}const dm=GUN[b.w].d*(hd?HEAD:1)*(isBot(b.o)?(isBot(id)?HARD[set.b].d*(hasFlag(id)?1.1:.42):skill(p).d):fall(b.w,GUN[b.w].far-b.l*FAST));impact(b,p.sh>0?'#5fd0ff':'#ffd25a',1);p.hitT=.1;if(id===me)hitBy(b);if(b.o===me){hitText(b.x,b.y,p.h+tall(p),dm,hd,p.sh>0);hitFeel(p,dm,hd,id)}// De schutter heeft gelijk: een gast meldt zijn eigen treffers, de host rekent alleen die van zichzelf en de bots.
        if(host){if(b.o===me||b.o[0]==='~')hurt(p,id,dm,b.o)}else if(b.o===me){const l=hits[hits.length-1];if(l&&l[1]===id&&l[3]===G.t)l[2]+=dm;else hits.push([++hitN,id,dm,G.t]);if(hits.length>20)hits.shift()}return false}}
    return true});
  fly(dt,host);
  if(G.m===3)course();else if(host&&G.ph===1&&G.m&&G.t>=0){
    // Buit komt elke 20 seconden terug.
    if(G.m===1)rounds(dt,ids);else{const n=Math.floor(G.t/20);if(G.rf===undefined)G.rf=n;else if(n!==G.rf){G.rf=n;G.k=[...G.k].map((c,i)=>c==='.'?M.kinds[i]:c).join('')}flags(dt,ids);
    // Gelijk bij de vlag: een minuut verlenging, daarna telt wie het vaakst uitschakelde.
    const tie=G.sc[0]===G.sc[1];if(Math.max(...G.sc)>=CAPS||G.t>=LIM+(tie?60:0)){const kt=t=>ids.reduce((a,k)=>a+(G.p[k].tm===t?G.p[k].k:0),0),w=tie?kt(0)>=kt(1)?0:1:G.sc[0]>=G.sc[1]?0:1;for(const k of ids)G.p[k].pl=G.p[k].tm===w?1:2;G.ph=2;G.t=0}}
  }else if(host&&G.ph===1&&G.m!==3){
    const live=ids.filter(i=>G.p[i].hp>0),hum=ids.filter(i=>i[0]!=='~');
    if(live.length<2||(hum.length&&hum.every(i=>G.p[i].hp<=0)&&(G.dn=(G.dn||0)+dt)>5)){
      live.sort((a,b)=>G.p[b].k-G.p[a].k||G.p[b].hp-G.p[a].hp).forEach((i,n)=>G.p[i].pl=n+1);G.ph=2;G.t=0}
  }
}
function restart(){const en=G.en,tm={};for(const k in G.p)if(k[0]!=='~')tm[k]=G.p[k].tm;G=fresh(1,G.m);G.en=en;roster(true,tm)}
const pack=()=>({m:G.m,op:openR?1:0,sc:G.sc.map(v=>+v.toFixed(2)),cp:G.cp.map(Math.round),ow:G.ow,...(G.m===2?{fl:G.fl.map(f=>[f.s,Math.round(f.x),Math.round(f.y),Math.round(f.h),Math.round(f.t*10),f.c])}:{}),ph:G.ph,t:+G.t.toFixed(2),sd:G.sd,k:G.k,e:G.e,s:shots,p:Object.fromEntries(Object.entries(G.p).map(([k,p])=>
  [k,[p.x,p.y,p.vx,p.vy,p.a*100,Math.ceil(p.hp),Math.ceil(p.sh),p.w,p.am,p.rl*10,p.k,p.pl,p.f,p.h,p.vh,p.b*100,p.sp,p.cr,p.o,p.oa,p.tm,p.d,p.rs*10,p.iv*10,p.ng,p.cp,p.st,p.tu*10].map(Math.round)]))});
function adopt(s){
  if(!s||typeof s!=='object'||!s.p||typeof s.p!=='object'||!Array.isArray(s.e)||!Array.isArray(s.s))return;
  const sd=num(s.sd)|0,neu=sd!==G.sd;if(neu){M=island(sd);G.sd=sd;B=[];G.p={}}
  openR=!!s.op;G.m=clamp(num(s.m)|0,0,2);if(Array.isArray(s.fl))G.fl=[0,1].map(i=>{const f=Array.isArray(s.fl[i])?s.fl[i]:[];return{s:clamp(num(f[0])|0,0,2),x:num(f[1]),y:num(f[2]),h:num(f[3]),t:num(f[4])/10,c:String(f[5]||'')}});for(const[k,a,b]of[['sc',0,999],['cp',-100,100],['ow',-1,2]])if(Array.isArray(s[k]))G[k]=[0,1].map(i=>clamp(num(s[k][i]),a,b));
  G.ph=clamp(num(s.ph)|0,0,2);const t=Math.max(-LEAD,num(s.t));G.t=Math.abs(t-G.t)>1?t:mix(G.t,t,.1);
  G.k=String(s.k).slice(0,M.loot.length).padEnd(M.loot.length,'.').replace(/[^hac.]/g,'.');
  G.e=s.e.slice(-4).filter(Array.isArray).map(e=>[num(e[0]),String(e[1]),String(e[2]),clamp(num(e[3])|0,-1,5)]);G.en=Math.max(0,...G.e.map(e=>e[0]));
  const P={};
  for(const[k,r]of Object.entries(s.p).slice(0,MAX+FILL)){
    if(!Array.isArray(r))continue;const v=r.map(num),o=G.p[k],p=o||{...born(),x:v[0],y:v[1],h:v[13]||0};P[k]=p;
    const jump=!o||hyp(v[0]-p.x,v[1]-p.y)>160,q=jump?1:k===me?.1:.35,bx=p.x,by=p.y,bh=p.h;p.x=mix(p.x,v[0],q);p.y=mix(p.y,v[1],q);p.h=Math.max(0,mix(p.h,v[13]||0,q));const mx=p.x-bx,my=p.y-by,mh=p.h-bh;if(jump){p.ox=p.oy=p.oh=0;p.px=undefined}else{p.ox=(p.ox||0)-mx;p.oy=(p.oy||0)-my;p.oh=(p.oh||0)-mh;if(p.px!==undefined){p.px+=mx;p.py+=my;p.pz+=mh}}
    const w=clamp(v[7]|0,0,3);
    const own=k===me&&performance.now()<swapT;if(!own){p.o=v[18]===undefined?-1:clamp(v[18]|0,-1,3);p.oa=v[19]||0}
    if(k!==me){p.vx=mix(p.vx,v[2],q);p.vy=mix(p.vy,v[3],q);p.vh=v[14]||0;if(k[0]==='~'){p.a=v[4]/100;p.b=(v[15]||0)/100;p.sp=v[16]?1:0;p.cr=v[17]?1:0;p.f=v[12];p.ix=v[2]/245;p.iy=v[3]/245}p.am=v[8];p.rl=v[9]/10}
    else if(own){}else if(!o||w!==p.w||Math.abs(v[8]-p.am)>GUN[w].m/3&&!(p.rl>0)&&!(v[9]>0)){p.am=v[8];p.rl=v[9]/10}
    p.tm=v[20]?1:0;p.d=v[21]||0;p.rs=(v[22]||0)/10;p.iv=(v[23]||0)/10;if(k!==me||performance.now()>nadeT)p.ng=v[24]||0;p.cp=v[25]||0;p.st=clamp(num(v[26]),0,99);{const u=clamp(num(v[27])/10,0,20);if(Math.abs(u-(p.tu||0))>.4||!u)p.tu=u}if(k===me&&!(p.hp>0)&&v[5]>0){p.vx=p.vy=p.vh=p.sl=0;p.x=v[0];p.y=v[1];p.h=v[13]||0;p.px=undefined;p.ox=p.oy=p.oh=0;p.am=v[8];p.rl=0}
    if(!own)p.w=w;p.hp=clamp(v[5],0,100);p.sh=clamp(v[6],0,100);p.k=v[10];p.pl=v[11];
  }
  G.p=P;
  const L=s.s.filter(Array.isArray).map(q=>q.map((v,i)=>i===5?String(v):num(v))),top=Math.max(0,...L.map(q=>q[0]));
  if(first)first=false;else for(const q of L)if(q[0]>shotN&&q[5]!==me){if(q[4]===4){toss(q[1],q[2],q[3]/1000,q[5],q[6]||0,(q[7]||0)/1000,clamp(q[8]||700,170,900),clamp((q[9]||1500)/1000,.15,1.5));continue}bullet(q[1],q[2],q[3]/1000,clamp(q[4]|0,0,3),q[5],q[6]||0,(q[7]||0)/1000);if(G.p[q[5]])G.p[q[5]].seen=1}
  shotN=top;shots=L;
}

/* ---------- netwerk: iedereen deelt invoer, een host deelt de stand ---------- */
let lobby=null,room=null,me='me',playing=false,hosting=true,joinedAt=0,ready=false,first=true,lastSt=null,lastStAt=0,lastHost='',code='';
let who={},seen={},bad={},cG=0,cR=0,cJ=0,cQ=0,swapT=0,nadeT=0,cN=0,cV=0,cT=0,again=false,sent='',sentAt=0,tx=0,joinT=0,busy=false;
const say=o=>room?.presence(o).catch(()=>{});
const inClaude=!!window.claude?.use,lobbyP=inClaude?Promise.resolve(window.claude.use('room')).catch(()=>null).then(r=>lobby=r||null):Promise.resolve(lobby=window.stormNet||null);
function net(now){
  if(!room){hosting=true;who={me:{n:myName(),c:color,ht:set.ht,lv:level()[0]}};return}
  const all=room.peers().filter(p=>p.kind==='viewer'),self=all.find(p=>p.sameTab);if(self)me=self.peer;
  who={};const act=[];
  for(const p of all){const d=p.sameTab?{...p.presence,vis:!document.hidden,rdy:ready,j:joinedAt}:p.presence;
    if(typeof d.n!=='string')continue;
    who[p.peer]={n:d.n.slice(0,14)||'Speler',c:clamp(num(d.c)|0,0,7),ht:clamp(num(d.ht)|0,0,6),lw:clamp(num(d.lw)|0,1,3),lv:clamp(num(d.lv)|0,1,99),ix:clamp(num(d.ix),-1,1),iy:clamp(num(d.iy),-1,1),a:num(d.a),f:d.f?1:0,g:num(d.g),r:num(d.r),b:clamp(num(d.b),-1.6,1.6),u:num(d.u),q:num(d.q),e:num(d.e),fu:clamp(num(d.fu)||1.5,.15,1.5),v:num(d.v),ad:num(d.ad),y:num(d.y),ag:d.ag?1:0,sp:d.sp?1:0,cr:d.cr?1:0,z:d.z?1:0,hs:Array.isArray(d.hs)?d.hs.slice(-20).filter(Array.isArray).map(h=>[num(h[0]),String(h[1]),clamp(num(h[2]),0,200),clamp(num(h[3])|0,0,2)]):[]};
    if(d.rdy)act.push({id:p.peer,j:+d.j||0,vis:!!d.vis,st:d.st})}
  const ok=act.filter(a=>!(a.id in bad&&bad[a.id]===a.st)),pool=ok.some(a=>a.vis)?ok.filter(a=>a.vis):ok;
  pool.sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1));const h=pool[0];
  if(h&&h.id!==lastHost){lastHost=h.id;lastStAt=now}
  const was=hosting;hosting=!!h&&h.id===me;if(was&&!hosting)say({st:null});
  if(h&&!hosting){if(h.st&&h.st!==lastSt){lastSt=h.st;lastStAt=now;adopt(h.st)}else if(now-lastStAt>1300)bad[h.id]=h.st}
  // Een nieuwkomer wordt pas host als hij de stand kent of zeker weet dat er geen is.
  if(!ready&&(lastSt||now-joinT>3000)){ready=true;say({rdy:true})}
  for(const id in who){const w=who[id],p=G.p[id];if(id===me||!p)continue;p.ix=w.ix;p.iy=w.iy;p.a=w.a;p.b=w.b;p.f=w.f;p.sp=w.sp;p.cr=w.cr;p.z=w.z;p.ad=w.ad;
    const o=seen[id];if(o&&o.u!==w.u)jump(p);if(o&&o.v!==w.v)stab(p,id,false);if(o&&hosting&&o.e!==w.e)lob(p,id,true,w.fu);if(o&&hosting&&o.y!==w.y)other(id);if(o&&hosting){if(o.g!==w.g)take(p);if(o.r!==w.r)reload(p);if(o.q!==w.q)swap(p)}w.hn=Math.max(o?.hn||0,...w.hs.map(h=>h[0]));if(o&&hosting)for(const[n,k,d,g]of w.hs){const q=G.p[k];if(n>o.hn&&q&&k!==id&&foes(id,k)&&hyp(q.x-p.x,q.y-p.y)<[range(p.w)*1.3+200,1700,260][g])hurt(q,k,d,id,g)}seen[id]=w}
  notice(hosting&&ready&&openR);const p=G.p[me];if(!p)return;
  const o={ix:+inX.toFixed(2),iy:+inY.toFixed(2),a:+p.a.toFixed(3),b:+p.b.toFixed(3),f:fire?1:0,g:cG,r:cR,u:cJ,q:cQ,e:cN,fu:+lont.toFixed(2),v:cV,y:cT,ad:p.ad||0,ag:again?1:0,sp:p.sp,cr:p.cr,z:p.z||0,hs:hosting?[]:hits.map(h=>[h[0],h[1],+h[2].toFixed(1),h[4]||0])},s=JSON.stringify(o);
  if(s!==sent&&now-sentAt>(inClaude?45:32)){sent=s;sentAt=now;say(o)}
  if(hosting&&now-tx>(inClaude?50:32)){tx=now;say({st:pack()})}
}
// Van team wisselen: de bots vullen daarna weer aan tot de teams even groot zijn.
function other(id){const p=G.p[id];if(!G.m||!p||G.ph===2)return;p.tm^=1;if(late())p.hp=0;else if(G.ph===1)back(p,p.tm)}
function teams(tm){
  for(const k in G.p)if(k[0]!=='~'&&!who[k])delete G.p[k];
  const cnt=(t,h)=>Object.keys(G.p).filter(k=>G.p[k].tm===t&&(!h||k[0]!=='~')).length;let n=cnt(0,1)+cnt(1,1);
  for(const k in who)if(!G.p[k]&&n<MAX){const t=tm?.[k]??(cnt(0,1)<=cnt(1,1)?0:1);n++;
    // Halverwege een ronde neem je een bot van je team over, anders kijk je mee.
    const b=late()&&Object.keys(G.p).find(j=>isBot(j)&&G.p[j].tm===t&&G.p[j].hp>0);if(b){G.p[k]=Object.assign(G.p[b],{bt:undefined,iv:1,k:0,d:0,f:0,px:undefined});delete G.p[b];arm(k);continue}
    G.p[k]=born();if(G.ph===1){back(G.p[k],t);if(late())G.p[k].hp=0}else G.p[k].tm=t}
  if(G.ph!==1||!playing)return;
  const size=Math.max(FILL/2,cnt(0,1),cnt(1,1));
  for(const t of[0,1]){let c=cnt(t);for(const k in G.p)if(c>size&&k[0]==='~'&&G.p[k].tm===t){delete G.p[k];c--}
    for(let i=0;i<FILL-1&&c<size;i++){const k='~'+i;if(!G.p[k]){G.p[k]=born();back(G.p[k],t);if(late())G.p[k].hp=0;c++}}}
}
// Je begint altijd met je eigen wapen en een pistool erbij.
function arm(k){const w=load1(k);return Object.assign(G.p[k],{w,am:GUN[w].m,o:0,oa:12,rl:0})}
function roster(all,tm){
  if(!hosting||G.m===3)return;if(G.m)return teams(tm);const hum=Object.keys(who);
  for(const k in G.p)if(k[0]!=='~'&&!who[k]){if(G.ph===1&&G.p[k].hp>0)hurt(G.p[k],k,999,'');delete G.p[k]}
  // Tijdens een potje kijkt een nieuwkomer mee, behalve in de eerste seconden.
  const open=all||G.ph===0||G.ph===1&&G.t<12;if(!open)return;
  let n=Object.keys(G.p).filter(k=>k[0]!=='~').length;
  for(const k of hum)if(!G.p[k]&&n<MAX){G.p[k]=born();arm(k);n++}
  if(G.ph===0||!playing)return;
  for(let i=0;i<FILL-1;i++){const k='~'+i;if(i<FILL-n){if(!G.p[k]&&G.t<1){G.p[k]=born();arm(k)}}else if(G.t<1)delete G.p[k]}
}
// In een teamgevecht is jouw team altijd blauw en de tegenstander altijd rood.
const side=id=>playing&&G.m&&G.p[id]?G.p[id].tm===(G.p[me]?.tm||0)?2:0:undefined,info=id=>id[0]==='~'?{tk:side(id),n:BOTS[+id[1]]||'Bot',c:side(id)??(+id[1]*3+1)%8,ht:+id[1]*2%7}:{...(who[id]||{n:'Speler',c:7}),...(side(id)===undefined?{}:{c:side(id),tk:side(id)})};
// Open kamers staan in de lijst voor iedereen. Dat onthoudt de kamer zelf, zodat het blijft kloppen als de host wisselt.
let openR=false;const notice=on=>{if(!inClaude)window.stormNet?.show(on?{c:code,n:myName(),p:Object.keys(who).length,m:G.m,h:G.ph}:null)};
async function enter(c,pub=false){
  if(busy)return;busy=true;openR=pub;watching(false);$('msg').textContent='Verbinden…';
  try{
    await Promise.race([lobbyP,new Promise(r=>setTimeout(r,12000))]);if(!lobby)throw 0;
    const r=await lobby.join('storm18-'+c.toLowerCase());
    G=fresh(0);again=false;seen={};bad={};lastSt=null;lastHost='';sent='';ready=false;first=true;hosting=false;shots=[];shotN=0;joinedAt=Date.now();joinT=performance.now();
    await r.presence({n:myName(),c:color,ht:set.ht,lw:set.lw,lv:level()[0],ix:0,iy:0,a:0,b:0,f:0,g:cG,r:cR,u:cJ,q:cQ,e:cN,v:cV,y:cT,ag:0,sp:0,cr:0,vis:!document.hidden,rdy:false,j:joinedAt,st:null});
    room=r;code=c;try{location.hash='kamer-'+c.toLowerCase()}catch{}
    r.onPeers(()=>{},()=>{if(room===r){leave();$('msg').textContent='De verbinding met de kamer is verbroken.'}});begin(0);
  }catch(e){console.warn(e);$('msg').textContent=(inClaude?'Online spelen lukt hier niet. Log in bij Claude en open de pagina opnieuw, of oefen tegen bots.':'Verbinden lukt nu niet. Controleer je internet en probeer het opnieuw, of oefen tegen bots.')}
  busy=false;
}
function begin(m=set.gm){playing=true;$('menu').hidden=true;$('hud').hidden=false;$('kill').hidden=true;$('code').hidden=!room;$('code').innerHTML=icon('invite');$('code').classList.toggle('t',inClaude);if(inClaude)$('code').append(code);$('msg').textContent='';evN=null;feed=[];lastHp=100;lastPh=-1;
  document.activeElement?.blur();audio();$('full').hidden=!touch||!document.fullscreenEnabled||!!document.fullscreenElement;foot=[-1,-1];slot=0;if(!room){me='me';who={me:{n:myName(),c:color,ht:set.ht,lv:level()[0]}};if(m===3)drill();else G=fresh(1,m)}}
function leave(){notice(false);const r=room;room=null;playing=false;dr=null;cookT=0;rc=[0,0];me='me';code='';podL=null;rp=clip=pendC=null;endAt=0;hosting=true;who={};G=fresh(0);fire=mouse.d=mouse.z=scope=duck=autoRun=false;btns.clear();L=A=null;document.exitPointerLock?.();r?.leave().catch(()=>{});try{location.hash=''}catch{}$('menu').hidden=false;$('hud').hidden=true;$('inv').hidden=true;stat()}
addEventListener('visibilitychange',()=>say({vis:!document.hidden}));

/* ---------- besturing ---------- */
// foot: welk wapen in welk vak zit. pend: draaibeweging die nog verwerkt moet worden, zo blijft kijken vloeiend.
let rot=false;const px=e=>rot?e.clientY:e.clientX,py=e=>rot?innerWidth-e.clientX:e.clientY;
let slot=0,foot=[-1,-1],duck=false,inX=0,inY=0,fire=false,yaw=0,tilt=.16,mouse={d:false,z:false},L=null,A=null,scope=false,touch=matchMedia('(pointer:coarse)').matches,autoRun=false,hopB=0;
const keys=new Set(),btns=new Set(),pend=[0,0];let hoek=0,hoekT=0,slideW=0,duckT=0,sprint=false,draai=0,slid=false,foe=null,onFoe=null,fric=1,snapA=0,autoT=0,lookT=0,cookT=0,cookN=0,lont=1.5,tapT=0,cancel=false,rc=[0,0],sprN=0,sprT=0;
const DIR={ArrowUp:[1,0],KeyW:[1,0],ArrowDown:[-1,0],KeyS:[-1,0],ArrowLeft:[0,-1],KeyA:[0,-1],ArrowRight:[0,1],KeyD:[0,1]};
const buzz=n=>{if(touch&&!calm.matches)try{navigator.vibrate?.(n)}catch{}};
const grab=()=>{const p=G.p[me];if(!p)return;cG++;if(!room||hosting)take(p)},rel=()=>{const p=G.p[me];if(p){cR++;reload(p)}},
  sw=()=>{const p=G.p[me];if(playing&&p&&swap(p)){cQ++;swapT=performance.now()+600;track();noise(.05,2600,.09);setTimeout(()=>noise(.04,4200,.08,'highpass'),70)}},
  // Granaat: tik om te gooien, houd vast om de lont alvast te laten branden. Loslaten is gooien, na 1,2 seconde gaat hij vanzelf.
  cook=()=>{const p=G.p[me];if(playing&&p?.hp>0&&p.ng>0&&!(p.nc>0)&&G.ph===1&&!waitT()&&!cookT){cookT=performance.now();cookN=0;noise(.05,3200,.14,'bandpass')}},
  lobIt=()=>{if(!cookT)return;const p=G.p[me],l=1.5-Math.max(0,performance.now()-cookT-150)/1000;cookT=0;if(playing&&p&&lob(p,me,hosting,l)){lont=clamp(l,.15,1.5);cN++;nadeT=performance.now()+700;buzz(12)}},stabIt=()=>{const p=G.p[me];if(playing&&p&&stab(p,me,hosting)){cV++;buzz(18)}},
  tryHop=()=>{const p=G.p[me];if(!playing||!p||!jump(p))return false;cJ++;hopB=0;noise(.12,900,.05);return true},hop=()=>{if(!tryHop())hopB=performance.now()+(touch?260:140)},aimOn=on=>{if(on&&!scope){snapA=.2;aimT=performance.now()}scope=on};
// Houdt bij in welk vak elk wapen zit, zodat de vakken niet van plek wisselen.
function track(){const p=G.p[me];if(!p)return;const o=slot^1;if(p.w===foot[slot]&&p.o===foot[o])return;if(p.o>=0&&p.o===foot[slot]&&(p.w===foot[o]||foot[o]<0))slot=o;foot[slot]=p.w;foot[slot^1]=p.o}
addEventListener('keydown',e=>{if(!playing)return;if(DIR[e.code]||e.code==='Space')e.preventDefault();if(e.repeat)return;if(e.code==='KeyE')grab();else if(e.code==='KeyR')rel();else if(e.code==='KeyQ')sw();else if(e.code==='KeyG')cook();else if(e.code==='KeyC'&&G.p[me]?.sl>0){cancel=true}else if(e.code==='KeyV')stabIt();else if(e.code==='Digit1'||e.code==='Digit2'){if(slot!==(e.code==='Digit1'?0:1))sw()}else keys.add(e.code)});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyG')lobIt()});addEventListener('blur',()=>{keys.clear();btns.clear();mouse.d=mouse.z=false;L=A=null});
const cv=$('cv'),turn=(dx,dy,k)=>{k*=set.m;yaw=(yaw+dx*k)%TAU;tilt=clamp(tilt+dy*k,-.7,1.1)},locked=()=>document.pointerLockElement===cv;
// Vinger: langzaam slepen is precies, snel vegen draait verder door.
const swipe=(s,e)=>{const dx=px(e)-s.x,dy=py(e)-s.y,dt=Math.max(4,e.timeStamp-(s.t||0)),v=hyp(dx,dy)/dt,k=(scope?G.p[me]?.w===3?.0017:.003:.0048)*(1+clamp((v-.35)*.55,0,.9))*fric*set.m;pend[0]+=dx*k;pend[1]+=dy*k*.8;s.x=px(e);s.y=py(e);s.t=e.timeStamp};
const press=e=>({id:e.pointerId,ox:px(e),oy:py(e),x:px(e),y:py(e),t:e.timeStamp});
addEventListener('wheel',e=>{if(playing&&(locked()||e.target===cv)&&performance.now()-swapT>-350)sw()},{passive:true});
// Telefoons: geen dubbeltik-zoom, geen vergrootglas, geen tekstselectie. Knoppen krijgen hun klik bij het loslaten.
for(const el of[$('hud'),cv])el.addEventListener('touchstart',e=>{if(!e.target.closest?.('claude-share')&&e.cancelable)e.preventDefault()},{passive:false});
cv.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
$('hud').addEventListener('touchend',e=>{if(e.target.closest('claude-share'))return;if(e.cancelable)e.preventDefault();const b=e.target.closest('button'),t=e.changedTouches[0];if(b?.onclick&&document.elementFromPoint(t.clientX,t.clientY)?.closest('button')===b)b.click()},{passive:false});
document.addEventListener('touchmove',e=>{if(playing&&$('sets').hidden&&e.cancelable)e.preventDefault()},{passive:false});
for(const t of['gesturestart','gesturechange','dblclick'])document.addEventListener(t,e=>e.preventDefault());
for(const t of['contextmenu','selectstart'])document.addEventListener(t,e=>{if(!e.target.closest?.('input'))e.preventDefault()});
for(const t of['touchend','pointerup','keydown'])addEventListener(t,()=>{if(ac&&ac.state!=='running')ac.resume().catch(()=>{})},{passive:true});
cv.addEventListener('pointerdown',e=>{if(!playing)return;if(rp&&rp.t-rp.c.fr[0].t>600){rp=null;endAt=performance.now();deaths={}}
  if(e.pointerType==='mouse'){touch=false;
    if(!locked()){try{cv.requestPointerLock()?.catch?.(()=>{})}catch{}}
    try{cv.setPointerCapture(e.pointerId)}catch{}
    if(e.button===2)mouse.z=true;else if(e.button===0)mouse.d=true;return}
  touch=true;try{cv.setPointerCapture(e.pointerId)}catch{}const s=press(e);if(px(e)<W*.42){if(!L){L=s;autoRun=false}}else A??=s});
addEventListener('mousemove',e=>{if(playing&&(locked()||e.buttons&&e.target===cv))turn(e.movementX,e.movementY,mouse.z?(G.p[me]?.w===3?.0007:.0014):.0024)});
addEventListener('mousedown',e=>{if(locked()){if(e.button===2)mouse.z=true;if(e.button===0)mouse.d=true}});
addEventListener('mouseup',e=>{if(e.button===2)mouse.z=false;if(e.button===0)mouse.d=false});
cv.addEventListener('pointermove',e=>{if(L?.id===e.pointerId){L.x=px(e);L.y=py(e);const l=hyp(L.x-L.ox,L.y-L.oy);if(l>58){L.ox=L.x-(L.x-L.ox)/l*58;L.oy=L.y-(L.y-L.oy)/l*58}}if(A?.id===e.pointerId)swipe(A,e)});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(L?.id===e.pointerId){L=null}if(A?.id===e.pointerId)A=null});
// Elke actieknop: werkt direct bij aanraken, en je kunt vanaf de knop doorslepen om te kijken.
const DO={fire:0,fire2:0,jump:hop,nade:cook,knife:stabIt,rel,duck:()=>{const p=G.p[me],loopt=L&&hyp(L.x-L.ox,L.y-L.oy)>20;if(!p)return;
  // Loop je, dan betekent deze knop altijd sliden. Kan het nog net niet, dan wacht hij tot het wel kan. Sta je stil, dan is het bukken.
  if(p.sl>0){if(p.sl<.5)slideW=performance.now()+900}else if(p.air&&!(p.dc>0)&&(loopt||!touch))duck=true;else if(loopt){duck=false;slideW=performance.now()+900}else duck=!duck},zoom:()=>aimOn(!scope)};
for(const id in DO){const el=$(id);let s=null;
  el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{}s=press(e);el.classList.add('dn');if(DO[id]){DO[id]();buzz(8)}else btns.add(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(s?.id===e.pointerId)swipe(s,e)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,e=>{btns.delete(e.pointerId);if(s?.id===e.pointerId){if(id==='nade')lobIt();s=null;el.classList.remove('dn')}})}
for(const n of[0,1])$('s'+n).onclick=e=>{e.currentTarget.blur();if(slot!==n)sw()};
// Richthulp voor vingers: afremmen boven een tegenstander, zacht meetrekken, en kort vastklikken bij inzoomen.
function assist(dt){
  fric=1;foe=null;snapA=Math.max(0,snapA-dt);const p=G.p[me];if(!touch||!set.a||!playing||!p||p.hp<=0)return;
  const o=camera.position,tl=tilt-kick,rg=range(p.w)*1.05;let best=1;
  for(const k in G.p){const q=G.p[k];if(k===me||q.hp<=0||!foes(me,k)||hyp(q.x-p.x,q.y-p.y)>rg||inBush(q)>=0&&!(q.seen>0))continue;
    const dx=q.x-o.x,dy=q.y-o.z,d=hyp(dx,dy),ay=wrap(Math.atan2(dy,dx)-yaw),ap=Math.atan2(o.y-q.h-(q.cr?32:54),d)-tl,m=hyp(ay,ap*.8)/Math.atan2(snapA>0?p.w===3?60:84:56,d);
    if(m<best&&sight(p,q)){best=m;foe={ay,ap,m,d}}}
  if(!foe)return;fric=mix(.55,1,foe.m);
  const own=performance.now()-lookT<260,rate=(snapA>0?p.w===3?4:7:!own?0:p.w===3?.7:btns.size||fire?1.5:scope?1.2:.6)*(1-foe.m*.5),k=1-Math.exp(-rate*dt);
  if(Math.abs(foe.ay)*foe.d>7)yaw=(yaw+foe.ay*k)%TAU;if(Math.abs(foe.ap)*foe.d>30)tilt=clamp(tilt+foe.ap*k*.7,-.7,1.1);
}
// Waar kijkt het vizier naar? Volg de blik van de camera tot hij iets raakt.
function aim(p){
  const tl=tilt-kick,cf=Math.cos(tl),dx=Math.cos(yaw)*cf,dy=Math.sin(yaw)*cf,dh=-Math.sin(tl),o=camera.position,s0=hyp(o.x-p.x,o.z-p.y)+20,p0=touch?p.w===3?2:6:3;let x,y,h,s=s0,hit=null,pad=p0;
  for(;s<3000;s+=s<900?10:14){x=o.x+dx*s;y=o.z+dy*s;h=o.y+dh*s;if(h<=0||solid(x,y,1,h))break;pad=p0+(touch&&p.w!==3?s*.003:0);
    for(const k in G.p){const q=G.p[k];if(k!==me&&q.hp>0&&foes(me,k)&&hyp(q.x-x,q.y-y)<R+pad&&h>q.h-pad&&h<q.h+tall(q)+pad){hit=q;break}}if(hit)break}
  onFoe=hit&&(inBush(hit)<0||hit.seen>0)&&hyp(hit.x-p.x,hit.y-p.y)<range(p.w)?hit:null;
  // Net naast het lijf? Dan schuift het schot hooguit tot de rand. Richten doe je zelf.
  if(hit){const px=-dy/(cf||1),py=dx/(cf||1),q=(hit.x-o.x)*px+(hit.y-o.z)*py,e=clamp(-q,-R*.8,R*.8);x=hit.x+px*e;y=hit.y+py*e;if(touch)h=clamp(h,hit.h+6,hit.h+tall(hit)-6)}
  const ex=x-p.x,ey=y-p.y,d=hyp(ex,ey);p.ad=Math.round(d);
  // Sta je achter een kist waar je overheen kijkt, dan schiet je er ook overheen in plaats van erin.
  p.lf=0;if(d>70&&hit){const clear=()=>{const g=p.h+gunH(p);for(let i=30;i<d-R;i+=12)if(solid(p.x+ex*i/d,p.y+ey*i/d,1,g+(h-g)*i/d))return false;return true};if(!clear()){p.lf=26;if(!clear())p.lf=0}}
  if(d<70){p.a=yaw;p.b=-tl}else{p.a=Math.atan2(ey,ex);p.b=Math.atan2(h-p.h-gunH(p),d)}
}
function readInput(dt){
  if(Math.abs(pend[0])+Math.abs(pend[1])>.0015)lookT=performance.now();const share=1-Math.exp(-75*dt);for(const i of[0,1]){const v=pend[i]*share;pend[i]-=v;if(i){tilt=clamp(tilt+v,-.7,1.1);if(v>0)rc[1]=Math.max(0,rc[1]-v)}else{yaw=(yaw+v)%TAU;if(v*rc[0]<0)rc[0]=Math.abs(v)>Math.abs(rc[0])?0:rc[0]+v}}
  let f=0,r=0;for(const k of keys)if(DIR[k]){f+=DIR[k][0];r+=DIR[k][1]}
  if(L){f=-(L.y-L.oy)/32;r=(L.x-L.ox)/32;if(hyp(f,r)<.2)f=r=0;else if(f>0&&Math.abs(r)<f*.2)r=0/* bijna recht vooruit is recht vooruit */}else if(autoRun)f=1;
  const l=hyp(f,r);if(l>1){f/=l;r/=l}const now=performance.now();if(keys.has('Space')){duck=false;hop()}else if(hopB>now){duck=false;tryHop()}
  const p=G.p[me];inX=inY=0;fire=false;if(!playing||!p)return;if(p.hp<=0){scope=autoRun=false;onFoe=null}
  // Meedraaien: wie met een duim opzij stuurt, draait vanzelf de bocht om. Niet tijdens kijken, schieten, richten of met een vijand in beeld.
  {const vrij=touch&&set.cm&&L&&!A&&!btns.size&&!scope&&!foe&&p.hp>0&&f>-.35&&performance.now()-Math.max(lookT,tapT)>350,u=clamp((Math.abs(r)-.15)/.85,0,1);/* klein beetje opzij is een klein beetje draaien, en het komt en gaat vloeiend */draai=mix(draai,vrij?Math.sign(r)*u**1.25*2.4:0,1-Math.exp(-(vrij?5.5:A||btns.size||scope||!L?25:9)*dt));if(Math.abs(draai)>.01)yaw=(yaw+draai*dt)%TAU}
  inX=Math.cos(yaw)*f-Math.sin(yaw)*r;inY=Math.sin(yaw)*f+Math.cos(yaw)*r;
  // Hoekhulp: loop je net tegen de rand van een doorgang, dan schuif je er langs. Bij kisten niet, daar wil je op springen.
  {let hulp=0;if(touch&&(inX||inY)&&!p.air){const l=hyp(inX,inY),a=inX/l,b=inY/l,h=p.h+84,recht=Math.max(Math.abs(a),Math.abs(b))>.94,dicht=(u,v,z)=>solid(p.x+a*u-b*v,p.y+b*u+a*v,z,h)||u>40&&solid(p.x+a*u-b*v,p.y+b*u+a*v,z,p.h+30);const muur=dicht(34,0,18);hoekT=muur?hoekT+dt:Math.max(0,hoekT-dt*2);/* kort duwtje; helpt het niet, dan houdt het op *//* alleen als je echt vastloopt, en dan dezelfde kant op tot je erlangs bent */const vast=p.px!==undefined&&(p.x-p.px)*a+(p.y-p.py)*b<1.4;if(recht&&muur&&hoekT<.4&&(vast||Math.abs(hoek)>.1))for(const o of[16,-16,30,-30,42,-42])if(!dicht(0,o,18)&&!dicht(34,o,20)&&!dicht(64,o,20)&&!dicht(100,o,20)){hulp=Math.sign(o)*.8;break}
    hoek=mix(hoek,hulp,1-Math.exp(-14*dt));if(Math.abs(hoek)>.03){const v=1-Math.abs(hoek)*.5;inX=(a*v-b*hoek)*l;inY=(b*v+a*hoek)*l}}else hoek=0}
  assist(dt);
  if(p.hp>0)aim(p);autoT=onFoe&&touch&&set.af?autoT+dt:0;fire=mouse.d||btns.size>0||keys.has('KeyF')||autoT>.09;if(fire){autoRun=false;tapT=performance.now()+260}else if(p.rd>0&&performance.now()<tapT)fire=true;/* korte tik uit een sprint telt ook */if(p.hp<=0)cookT=0;if(cookT){const c=performance.now()-cookT,n=Math.floor(c/300);if(n>cookN){cookN=n;beep(700+n*160,.05,'square',700+n*160,.07)}if(c>1350)lobIt()}recoil(dt);p.ix=inX;p.iy=inY;p.f=fire?1:0;p.z=mouse.z||scope?1:0;
  // Gevraagde slide starten zodra het kan. En wie gebukt echt gaat lopen, staat vanzelf op.
  if(slideW&&(p.sl>0&&!slid||performance.now()>slideW||p.hp<=0))slideW=0;const sneL=hyp(p.vx,p.vy);if(slideW&&!p.air&&!(p.sl>0)&&!(p.sc>0)&&sneL>180)duck=true;
  duckT=duck&&!slideW&&!(p.sl>0)&&!p.air&&L&&hyp(L.x-L.ox,L.y-L.oy)>40?duckT+dt:0;if(duckT>.3){duck=false;duckT=0}
  {const u=L?hyp(L.x-L.ox,L.y-L.oy):0;sprint=u>(sprint?24:34)&&f>.15}
  if(duck&&slid&&!(p.sl>0))duck=false;slid=p.sl>0;if(!slid)cancel=false;p.cr=(keys.has('KeyC')||duck||slid||p.dv>0)&&!cancel?1:0;p.sp=!p.cr&&!fire&&!mouse.z&&!scope&&(sprint||f>.4&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||autoRun))?1:0;
}

/* ---------- geluid ---------- */
// Alles loopt via een compressor (klappen blijven stevig zonder kraken) en een galmkanaal voor ruimte.
let ac=null,nb=null,bus=null,verb=null;
function audio(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;c.attack.value=.002;c.release.value=.12;bus=ac.createGain();bus.gain.value=1.5;bus.connect(c).connect(ac.destination);
    const n=ac.sampleRate*.9|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const a=b.getChannelData(k);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}verb=ac.createConvolver();verb.buffer=b;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=2600;verb.connect(l).connect(bus);
    nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}ac.resume().catch(()=>{});samples()}catch{}}
const stepS=(v,pan)=>{const n='s'+(Math.random()*4|0);if(!smp(n,v,pan,0,rnd(.92,1.08)))noise(.06,1200,v*.45)};
const near=(x,y)=>clamp(1-hyp(x-cam.x,y-cam.y)/1300,0,1),panOf=(x,y)=>{const d=hyp(x-cam.x,y-cam.y);return d<30?0:clamp(Math.sin(Math.atan2(y-cam.y,x-cam.x)-yaw)*.8,-.8,.8)};
function wire(src,g,pan,rev){let o=g;if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);o=p}o.connect(bus);if(rev){const r=ac.createGain();r.gain.value=rev;o.connect(r).connect(verb)}}
function beep(f,d,type='sine',to=f*.6,v=.06,pan=0,rev=0){v*=set.v*1.4;if(!ac||!playing||v<.0006)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);wire(o,g,pan,rev);o.start(t);o.stop(t+d)}
function noise(d,f,v,type='lowpass',pan=0,rev=0){v*=set.v*1.4;if(!ac||!playing||v<.0006)return;
  const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=nb;l.type=type;l.frequency.setValueAtTime(f,t);if(type==='lowpass')l.frequency.exponentialRampToValueAtTime(Math.max(60,f*.15),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(l).connect(g);wire(s,g,pan,rev);s.start(t,Math.random()*.4,d)}
// Echte opnames (lib/geluid.js) laden op de achtergrond na de eerste tik. Zolang ze er niet zijn, klinkt de gemaakte versie.
const smpB={};let smpT=0,said=0,sayP=0;
function samples(){if(smpT||!ac)return;smpT=1;const e=document.createElement('script');e.src='lib/geluid.js';e.onload=()=>{const L=Object.entries(window.GELUID||{});window.GELUID=null;
  const next=()=>{const q=L.shift();if(!q)return;const s=atob(q[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    ac.decodeAudioData(a.buffer,b=>{const d=b.getChannelData(0);let m=0;for(let i=0;i<d.length;i+=3)m=Math.max(m,Math.abs(d[i]));let i=0;while(i<d.length&&Math.abs(d[i])<m*.03)i++;smpB[q[0]]={b,o:Math.max(0,i/b.sampleRate-.002)};setTimeout(next,30)},()=>next())};next()};document.head.append(e)}
function smp(n,v,pan=0,rev=0,rate=1,cut=0){const q=smpB[n];if(!q||!ac)return false;v*=set.v*1.4;if(!playing||v<.0012)return true;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=q.b;s.playbackRate.value=rate;g.gain.value=v;let o=s;if(cut){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;s.connect(l);o=l}o.connect(g);wire(g,g,pan,rev);s.start(0,q.o);return true}
// De omroeper praat niet door zichzelf heen; iets belangrijkers mag wel voor.
function speak(n,pr=1){const t=performance.now();if(t<said&&pr<=sayP)return;if(smpB[n]&&smp(n,.75,0,.12)){said=t+smpB[n].b.duration*1000;sayP=pr}}
// Een schot bestaat uit vier lagen: knal, buik, dreun en nagalm.
const SND=[{c:.2,b:.3,f:2600,d:.11,s:170,u:.32,r:.35},{c:.16,b:.26,f:3000,d:.085,s:150,u:.28,r:.25},{c:.26,b:.55,f:1700,d:.24,s:110,u:.6,r:.6},{c:.36,b:.55,f:2300,d:.3,s:95,u:.6,r:.95}];
function bang(w,x,y,own){const v=own?1:near(x,y)**1.6*.75;if(v<.02)return;const q=SND[w],pan=own?0:panOf(x,y),j=rnd(.94,1.06),far=own?1:mix(.35,1,v);
  if(smp('g'+w,(own?.62:.8)*v*[.8,.72,1,1.1][w],pan,own?q.r*.25:q.r*.6,j,own?0:mix(900,15000,v))){noise(.03,3200*j,q.c*v*far*.5,'highpass',pan);if(own){beep(q.s*j,q.d*1.1,'sine',38,q.u*.55,pan);if(w>1)setTimeout(()=>smp(w===3?'bolt':'pump',.4),w===3?330:260)}return}
  noise(.03,3200*j,q.c*v*far,'highpass',pan);noise(q.d,q.f*j*far,q.b*v,'lowpass',pan,q.r);beep(q.s*j,q.d*1.1,'sine',38,q.u*v,pan);if(own){noise(.02,5200,.05,'bandpass');if(w>1)for(const[t,f]of[[260,2100],[380,2900]])setTimeout(()=>noise(.05,f,.16,'bandpass'),t)}}

// Muziek in het menu en op het podium: een vrolijk loopje uit vier akkoorden, ter plekke gemaakt.
let mus=null,musN=0,musT=0;const CH4=[[57,60,64],[53,57,60],[48,55,64],[55,59,62]],hz=n=>440*2**((n-69)/12),TUNE=[0,2,1,2,0,2,1,0,2,1,2,0,1,2,0,1];
function song(){const on=ac&&ac.state==='running'&&set.mu&&!document.hidden&&(!playing||G.ph===2);if(!on){if(mus){mus.gain.setTargetAtTime(0,ac.currentTime,.12);mus=null}return}
  if(!mus){mus=ac.createGain();mus.gain.value=0;mus.connect(bus);musT=ac.currentTime+.08}mus.gain.setTargetAtTime(set.v*.5,ac.currentTime,.3);
  const note=(f,t,d,v,ty)=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=ty;o.frequency.value=f;l.type='lowpass';l.frequency.value=ty==='sawtooth'?700:2400;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(l).connect(g).connect(mus);o.start(t);o.stop(t+d+.02)},
    hit=(t,d,f,v,ty)=>{const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;l.type=ty;l.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(l).connect(g).connect(mus);s.start(t,.1,d)};
  const Q=60/108/4;while(musT<ac.currentTime+.5){const i=musN%16,b=Math.floor(musN/16),c=CH4[b%4],t=musT+(i%2?Q*.16:0);
    if([0,3,6,8,11,14].includes(i))note(hz(c[0]-24+(i===11?12:0)),t,.2,.3,'sawtooth');if(i%4===2)for(const n of c)note(hz(n),t,.16,.06,'triangle');
    if(b%8>1&&(i%2===0||i===7||i===13))note(hz(c[TUNE[(i+b*3)%16]]+12),t,.24,.09,'triangle');
    if(i%8===0||i===10){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(mus);o.start(t);o.stop(t+.22)}
    if(i%8===4)hit(t,.13,1700,.22,'bandpass');hit(t,.03,7500,i%4===2?.1:.045,'highpass');musT+=Q;musN++}}
setInterval(song,180);addEventListener('pointerup',()=>{if(!playing&&!ac)audio()});

/* ---------- symbolen ---------- */
const IC={fire:'<g transform="rotate(45 12 12)"><path class="f" d="M8 14.5V9.5C8 5.5 10 2.5 12 1c2 1.5 4 4.5 4 8.5v5z"/><path class="f" d="M8 16h8v5.5H8z"/></g>',
  rel:'<path d="M20.5 12a8.5 8.5 0 1 1-2.600-6.100"/><path d="M20.800 2.5v4.700h-4.700"/><path class="f" d="M10 16.5v-5c0-2 1-3.5 2-4.300 1 .8 2 2.300 2 4.300v5z"/>',
  zoom:'<circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v6M12 16.5v6M1.5 12h6M16.5 12h6"/><circle class="f" cx="12" cy="12" r="1.5"/>',
  jump:'<circle class="f" cx="12" cy="4" r="2.5"/><path d="M12 7.5v5.5M12 9L7.5 5.5M12 9l4.5-3.5M12 13l-4 1.500.5 3.5M12 13l4 1 1.5 3.5M6 22h12"/>',
  duck:'<circle class="f" cx="13.5" cy="7" r="2.600"/><path d="M12.5 10.5L8 15.5l5.5 1.5-1.5 4.5M12 12l5 2M8 15.5L5 18M4 22h16"/>',
  gear:'<circle cx="12" cy="12" r="3.200"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/><circle cx="12" cy="12" r="6.5"/>',
  out:'<path d="M14 3H5v18h9M10 12h11M17 8l4 4-4 4"/>',full:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  invite:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4.5 3-7 7-7s7 2.5 7 7M19 7v6M16 10h6"/>',
  man:'<circle class="f" cx="12" cy="7" r="4.5"/><path class="f" d="M3.5 22c0-5.5 3.5-8.5 8.5-8.5s8.5 3 8.5 8.5z"/>',
  skull:'<path d="M5 15.5C3.5 14 3 12.5 3 10.5 3 5.5 7 2.5 12 2.5s9 3 9 8c0 2-.5 3.5-2 5v3h-3.5V21h-7v-2.5H5z"/><circle class="f" cx="8.5" cy="11" r="2"/><circle class="f" cx="15.5" cy="11" r="2"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2.5"/>',storm:'<path d="M3 5h18M5.5 9.5h13M8 14h9M10.5 18.5h4"/>',wait:'<path d="M6 2.5h12M6 21.5h12M7 2.5c0 5 5 6 5 9.5s-5 4.5-5 9.5M17 2.5c0 5-5 6-5 9.5s5 4.5 5 9.5"/>',
  hand:'<path d="M7 12V5.5a1.600 1.600 0 0 1 3.200 0V11 3.600a1.600 1.600 0 0 1 3.200 0V11 4.800a1.600 1.600 0 0 1 3.200 0V12 8a1.600 1.600 0 0 1 3.200 0v6.5c0 4.5-2.800 7-6.5 7-3.5 0-5.300-1.5-7-4.5L3.5 13a1.700 1.700 0 0 1 2.700-2z"/>',
  chest:'<path d="M3 11V8.5C3 6 5 4 7.5 4h9C19 4 21 6 21 8.5V11zM3 11h18v9H3z"/><path class="f" d="M10 9.5h4V15h-4z"/>'};
IC.flag='<path d="M5 22V3"/><path class="f" d="M6 3.500c4-2 7 2 13 0v9c-6 2-9-2-13 0z"/>'.replaceAll('.500','.5');IC.home='<path d="M3 11.5L12 3l9 8.5M5.5 10v11h13V10"/>';IC.crown='<path class="f" d="M3 18L2 7l5.5 4L12 4l4.500 7L22 7l-1 11z"/>'.replaceAll('.500','.5');IC.lock='<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';IC.shirt='<path d="M8 3L2.500 7l2.500 4 2-1v11h10V10l2 1 2.500-4L16 3c-1 2-2.500 3-4 3S9 5 8 3z"/>'.replaceAll('.500','.5');IC.zones='<circle cx="8" cy="8" r="5.5"/><circle class="f" cx="16" cy="16" r="5.5"/>';
IC.nade='<circle class="f" cx="11" cy="14.5" r="7"/><path d="M11 7V4h5M16 4l3.5 3v4"/>';IC.knife='<path class="f" d="M20.5 3C13 4.5 8.5 9 7 14l3 3c5-1.5 9.500-6 10.500-14z"/><path d="M6 13l5 5M7.5 16.500L3 21"/>'.replaceAll('.500','.5');IC.swap='<path d="M4 8h14l-4-4M20 16H6l4 4"/>';
const GI=['<path d="M12 4h25v6H23l-1 2h-3l-2 7h-6l2-9h-1z"/>','<path d="M2 5h8v2h4V4h18v2h12v3H32v2h-3l2 8h-5l-2-8h-3l-2 6h-5l1-6h-5l-5 5H2z"/>','<path d="M1 9l12-4h33v2H28v1h18v2H36v2H24v-2h-4l-3 3h-4l-10 3z"/>','<path d="M1 9l11-3h8V4h-2V1h13v3h-2v2h17v2H30v3h-5l1 4h-4l-1-4h-3l-2 5h-4l1-5-11 4z"/>'];
const icon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`,gunIcon=w=>w>3?icon(w===4?'nade':'knife'):`<svg class="gi" viewBox="0 0 48 20" aria-hidden="true">${GI[w]}</svg>`;
// Alleen opnieuw tekenen als er iets verandert.
const put=(id,key,html,label)=>{const e=$(id);if(e.dataset.k===key)return;e.dataset.k=key;e.innerHTML=html;if(label)e.setAttribute('aria-label',label)};
IC.fire2=IC.fire;IC.map='<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.500l-6-2.500-6 2.500zM9 3.500v14.500M15 6v14.500"/>'.replaceAll('.500','.5');IC.slide='<circle class="f" cx="6" cy="7" r="2.6"/><path d="M7.5 10.500L11 16l6-.5 4 3M8.500 12.500l5-1.500M2.500 21h19M17 7h4.500M15.500 11h4"/>'.replaceAll('.500','.5');for(const e of document.querySelectorAll('[data-i]'))e.innerHTML=icon(e.dataset.i);

/* ---------- gevoel ---------- */
let kick=0,shake=0,punch=0,dip=0,fall0=0,air0=false,combo=0,comboT=0,last1=null,hurts=[],streak=0,streakT=0,rl0=false;
// Terugslag die je kunt leren, maar mild: korte salvo's gaan vanzelf goed, bij lang schieten trekt het wapen omhoog en langzaam opzij.
// Sleep je zelf terug, dan telt dat mee. Laat je los, dan zakt je vizier terug.
function fired(w){const t=performance.now();sprN=t-sprT<[330,260,900,1400][w]?sprN+1:1;sprT=t;const p=G.p[me],c=(mouse.z||scope?.62:1)*(p?.cr?.75:1),n=sprN;let u=0,s=0;
  if(w===1){if(n>5){u=.0042*Math.min(1,(n-5)/4);s=Math.sin((n-5)*.36)*.0036}}else if(w===0){if(n>4){u=.004;s=n%2?.0016:-.0016}}else if(w===2){u=.013;s=n%2?.004:-.003}else u=.018;
  u*=c*clamp(1-rc[1]/.075,0,1);s*=c;tilt=clamp(tilt-u,-.7,1.1);yaw=(yaw+s)%TAU;rc[1]+=u;rc[0]+=s;const z=mouse.z||scope?.55:1;kick=Math.min(.15,kick+[.01,.005,.034,.055][w]*z);shake=Math.min(1,shake+[.05,.03,.2,.22][w]);yaw+=rnd(-1,1)*[.001,.001,.003,.002][w]*z;punch=Math.max(punch,[0,0,.25,.6][w]);buzz([10,7,28,34][w])}
function recoil(dt){if(performance.now()-sprT<130||!rc[0]&&!rc[1])return;const k=1-Math.exp(-8*dt),a=rc[0]*k,b=rc[1]*k;yaw=(yaw-a)%TAU;tilt=clamp(tilt+b,-.7,1.1);rc[0]-=a;rc[1]-=b;if(Math.abs(rc[0])+Math.abs(rc[1])<.0004)rc=[0,0]}
// Mondingsvuur, huls en knal bij elk schot dat dichtbij genoeg is.
function muzzle(x,y,h,a,w,o){bang(w,x,y,o===me);if(o!==me&&hyp(x-cam.x,y-cam.y)>900||calm.matches)return;const c=Math.cos(a),s=Math.sin(a);
  if(bits.length<200){bits.push({x:x-c*14,y:y-s*14,h:h+4,vx:-s*rnd(60,110)-c*20,vy:c*rnd(60,110)-s*20,vh:rnd(90,170),l:.7,z:1,k:2,col:rgb('#ffc85a')});for(let i=0;i<2;i++)bits.push({x:x+c*22,y:y+s*22,h,vx:c*rnd(20,60)+rnd(-8,8),vy:s*rnd(20,60)+rnd(-8,8),vh:rnd(8,26),l:.35,z:1.25,k:0,col:rgb('#e9e6dc')})}}
// Inslag: vonken die terugspatten en een stofwolkje.
function impact(b,col,body){if(calm.matches||hyp(b.x-cam.x,b.y-cam.y)>1400)return;const l=hyp(b.vx,b.vy)||1,c=-b.vx/l,s=-b.vy/l,k=glow(col,body?5:3.5);for(let i=0;i<(body?9:5)&&bits.length<215;i++){const v=rnd(90,body?300:210);bits.push({x:b.x+c*4,y:b.y+s*4,h:Math.max(3,b.h),vx:c*v+rnd(-90,90),vy:s*v+rnd(-90,90),vh:rnd(20,190),l:rnd(.16,.34),z:1,k:1,col:k})}
  if(!body){puff(b.x+c*5,b.y+s*5,2,'#e8dcc0',Math.max(4,b.h),1.15);if(Math.random()<.4)noise(.05,2400,.07*near(b.x,b.y),'bandpass',panOf(b.x,b.y))}}
function hitBy(b){hurts=hurts.filter(h=>h.o!==b.o).slice(-2);hurts.push({a:Math.atan2(-b.vy,-b.vx),t:1.1,o:b.o})}
// Raak: elk schot achter elkaar klinkt iets hoger, hoofd klinkt als een belletje, schild als glas.
function hitFeel(p,dm,hd,id){const kill=p.hp+p.sh<=dm,brk=p.sh>0&&p.sh<=dm;mark=1;{const m=G.p[me];lastH={id,hd,air:m.air&&m.h>floor(m)+14,sl:m.sl>0,d:hyp(p.x-m.x,p.y-m.y),am:m.am,w:m.w,qs:scope&&performance.now()-aimT<520}}combo=comboT>0?Math.min(8,combo+1):0;comboT=.7;last1={id,t:1.8};const c=$('aim').classList;c.toggle('crit',hd);c.toggle('dead',kill);
  smp('hit',.3,0,0,rnd(.95,1.1));noise(.028,5200,.3,'highpass');beep((p.sh>0?1150:780)*(1+combo*.045),.055,'square',(p.sh>0?1000:560)*(1+combo*.045),.07);beep(210,.06,'sine',90,.2);
  if(hd){beep(2350,.2,'sine',2300,.13);beep(3520,.16,'sine',3480,.06)}if(brk){noise(.32,4200,.22,'highpass',0,.4);beep(1700,.25,'triangle',500,.1);puff(p.x,p.y,22,'#6fd6ff',p.h+45,1.3)}buzz(kill?[20,30,45]:hd?22:12)}
// Knappe acties krijgen een naam en extra punten. Hoe zeldzamer, hoe groter het moment.
let lastH=null,aimT=0,foe1='',slo=0,slo0=1,st0={},avg=0;const MULTI=['','','Dubbel!','Triple!','Viervoudig!','Vijfvoudig!','Niet normaal!'];
function medals(id,w){const m=G.p[me],q=G.p[id],h=lastH?.id===id?lastH:{},L=[],d=h.d||(q?hyp(q.x-m.x,q.y-m.y):0);
  if(streak>1)L.push([MULTI[Math.min(6,streak)],10*(streak-1),streak>2?2:1]);
  if(w===3&&h.qs)L.push(['Snelle sniper',15,2]);if(h.hd)L.push(['Kopschot',5,w===3?2:0]);if(w<4&&d>(w===3?1150:900))L.push([`Ver schot, ${Math.round(d/25)} m`,10,d>1500?2:1]);
  if(w<4&&h.air)L.push(['Uit de lucht',15,w===3?2:1]);if(h.sl)L.push(['Tijdens een slide',15,1]);if(w===5)L.push(['Met je mes',15,1]);if(w===4)L.push(['Met een granaat',10,1]);if(w<4&&h.am===0)L.push(['Laatste kogel',5,0]);
  if(m.hp>0&&m.hp<=25)L.push(['Op het nippertje',15,1]);if(id===foe1){L.push(['Wraak',10,1]);foe1=''}if(fl0?.f.some(f=>f.s===1&&f.c===id))L.push(['Vlagdrager gestopt',15,1]);if(st0[id]>=3)L.push([`Reeks van ${st0[id]} gestopt`,15,1]);
  return L.sort((a,b)=>b[2]-a[2]||b[1]-a[1])}
function killed(name,id,w){streak=streakT>0?streak+1:1;streakT=6;const L=medals(id,w),epic=L.some(m=>m[2]>1)||L.length>2,x=L.reduce((a,m)=>a+m[1],10);punch=epic?1.9:1;shake=Math.min(1,shake+(epic?.45:.25));
  beep(150,.22,'sine',42,.5);noise(.12,1500,.2);[[0,587],[70,880],[140,1175]].forEach(([t,f],i)=>setTimeout(()=>beep(f*(1+Math.min(4,streak-1)*.06),i===2?.4:.12,'triangle',f,.12,0,.35),t));
  // Groot moment: alles vertraagt heel even, een diepe dreun en een ring om je vizier.
  if(epic){slo=slo0=streak>2?.7:.5;beep(74,.7,'sine',26,.9);noise(.5,500,.3,'lowpass',0,.9);[1568,2093,2637,3136].forEach((f,i)=>setTimeout(()=>beep(f,.5,'sine',f*1.002,.05,0,.7),60+i*55));buzz([30,40,70,40,90]);const e=$('kx');e.hidden=false;e.style.animation='none';e.offsetWidth;e.style.animation='';
    const q=G.p[id];if(q){puff(q.x,q.y,26,glow('#ffc83a',3),q.h+50,1.8);const a=Math.atan2(q.y-cam.y,q.x-cam.x);for(let i=0;i<14&&bits.length<215;i++)bits.push({x:q.x,y:q.y,h:q.h+55,vx:Math.cos(a+rnd(-.5,.5))*rnd(200,520),vy:Math.sin(a+rnd(-.5,.5))*rnd(200,520),vh:rnd(60,300),l:rnd(.3,.6),z:1,k:1,col:glow('#ffe08a',5)})}}
  if(streak>2)speak('multi',3);else if(epic)speak('doel',1);gain(x,L.length?L[0][0].toLowerCase():'uitgeschakeld');
  const e=$('kill');e.innerHTML='<div class="kt">'+icon('skull')+'<b></b></div><div class="km"></div>';e.querySelector('b').textContent=name;e.querySelector('.km').append(...L.slice(0,2).map((m,i)=>{const o=document.createElement('span');o.textContent=m[0];o.className='r'+m[2];o.style.animationDelay=.08+i*.1+'s';return o}));
  e.classList.toggle('epic',epic);e.hidden=false;e.style.animation='none';e.offsetWidth;e.style.animation='';killT=performance.now()+(epic?1900:1300)}
// Vertraging: oefen je alleen, dan vertraagt het hele spel. Online alleen de effecten, want daar loopt de tijd voor iedereen gelijk.
const sloK=()=>slo>0&&G.m!==3&&!calm.matches?mix(.25,1,clamp(1-slo/(slo0*.55),0,1)):1;
function sprees(now){for(const id in G.p){const n=G.p[id].st||0,o=st0[id]||0;if(n!==o){st0[id]=n;const k=n>=8&&(n-8)%4===0?8:n;if(n>o&&SPREE[k]){if(id===me){const e=$('spr');e.innerHTML=`<b>${SPREE[k]}</b><span>${n} op rij: ${{3:'schild en granaat erbij',5:'turbo!',8:'turbo en vol schild!'}[k]}</span>`;e.hidden=false;e.style.animation='none';e.offsetWidth;e.style.animation='';spT=now+1900;if(k>3)speak('power',2);[392,523,659,784,1047].slice(0,k===3?3:5).forEach((f,i)=>setTimeout(()=>beep(f,.35,'sawtooth',f,.06,0,.4),i*70));buzz([20,30,20,30,60])}
      else if(k>3)toast(`${info(id).n} is ${k===5?'onstuitbaar':'een legende'}!`+(foes(me,id)?' Wie stopt dit?':''),now,2400)}}}for(const id in st0)if(!G.p[id])delete st0[id];if(spT&&now>spT){spT=0;$('spr').hidden=true}$('turbo').style.opacity=G.p[me]?.hp>0&&G.p[me].tu>0&&G.ph===1?Math.min(1,G.p[me].tu/1.5):0}
let spT=0;
let killT=0;

/* ---------- 3D-wereld ---------- */
let W=0,H=0,cam={x:0,y:0,h:0,d:190},bits=[],evN=null,feed=[],toastT=0,lastHp=100,lastSh=0,flash=0,mark=0,follow='';
const clock={value:0},storming={value:0};let expo=1;
const calm=matchMedia('(prefers-reduced-motion: reduce)'),T=THREE,HIGH=set.q==='hoog'||set.q==='auto'&&!touch,SHAD=HIGH||set.q==='auto'&&(navigator.hardwareConcurrency||4)>=4;
const gl=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:touch?'default':'high-performance'}),scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,6,7000);
const POST=HIGH&&gl.capabilities.isWebGL2&&!!gl.extensions.get('EXT_color_buffer_float');
if(!POST){gl.outputEncoding=T.sRGBEncoding;gl.toneMapping=T.CustomToneMapping;T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ) { vec3 c=ACESFilmicToneMapping(color);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.08),0.);c=mix(c,c*c*(3.-2.*c),.16);return c+vec3(-.002,0.,.007)*(1.-smoothstep(0.,.2,l)); }')}
// Waarden boven 1 zijn echt licht: ze gaan pas in de laatste stap naar schermkleuren en geven gloed.
const glow=(k,n)=>rgb(k).multiplyScalar(POST?n:1);
const rgb=k=>new T.Color(k).convertSRGBToLinear(),HAZE=rgb('#a9d6f2'),STORMC=rgb('#5b548f');
scene.fog=new T.Fog(HAZE.clone(),1000,3600);
const hemi=new T.HemisphereLight(rgb('#a9c2ff'),rgb('#c08f62'),.95),sun=new T.DirectionalLight(rgb(HIGH?'#ffdca0':'#ffe8c2'),HIGH?2.25:1.95);scene.add(hemi,sun,sun.target);
if(SHAD){gl.shadowMap.enabled=true;gl.shadowMap.type=HIGH?T.PCFSoftShadowMap:T.PCFShadowMap;sun.castShadow=true;const q=HIGH?750:580;sun.shadow.mapSize.set(HIGH?2048:1024,HIGH?2048:1024);Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:10,far:3000});sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;sun.shadow.autoUpdate=HIGH}
let schV=null,schX=0,schY=0;
let scale=HIGH?1:.85;
// Altijd liggend: houd je de telefoon rechtop, dan draait de hele pagina een kwartslag mee. px en py geven dan de gedraaide plek van je vinger.
const coarse=matchMedia('(pointer:coarse)').matches;
const big=()=>document.documentElement.style.setProperty('--k',Math.min(set.z,(H-58)/272));// op een laag scherm nooit tot over de knoppen bovenin
const size=()=>{const iw=innerWidth,ih=innerHeight,el=document.documentElement;if(W&&document.activeElement?.matches?.('input[id=name],input[id=join]')&&(coarse&&rot?iw===H:iw===W))return;rot=coarse&&ih>iw;W=rot?ih:iw;H=rot?iw:ih;el.classList.toggle('rot',rot);el.classList.toggle('low',H<=500);el.classList.toggle('slim',!coarse&&W<=600);el.style.setProperty('--W',W+'px');el.style.setProperty('--H',H+'px');big();const pr=Math.min(2,devicePixelRatio||1);gl.setPixelRatio(POST?pr:pr*scale);gl.setSize(W,H,false);post?.size(W*pr*scale,H*pr*scale);camera.aspect=W/H;camera.updateProjectionMatrix()};
const post=POST?(()=>{
  const cam2=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
  const o={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},main=new T.WebGLMultisampleRenderTarget(4,4,{...o,depthBuffer:true,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)}),ao1=new T.WebGLRenderTarget(4,4,o),ao2=new T.WebGLRenderTarget(4,4,o),N=5,mip=Array.from({length:N},()=>new T.WebGLRenderTarget(4,4,o)),ray=new T.WebGLRenderTarget(4,4,o);
  const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,un,x={})=>new T.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 u;uniform sampler2D a;uniform vec2 px;'+f,uniforms:{a:{value:null},px:{value:new T.Vector2()},...un},depthTest:false,depthWrite:false,toneMapped:false,...x});
  const down=M(`uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(a,u+o*px).rgb,vec3(60.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-1.05)/max(l,.001);c/=1.+l*.06;}return c;}
    void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625;gl_FragColor=vec4(c,1.);}`,{first:{value:0}});
  const up=M(`void main(){vec3 c=texture2D(a,u).rgb*4.;c+=(texture2D(a,u+vec2(px.x,0.)).rgb+texture2D(a,u-vec2(px.x,0.)).rgb+texture2D(a,u+vec2(0.,px.y)).rgb+texture2D(a,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.,1.);}`,{},{blending:T.AdditiveBlending,transparent:true});
  const rays=M(`uniform vec2 sun;uniform float on;void main(){vec2 d=(sun-u)/28.,p=u;vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){p+=d;vec2 e=step(vec2(0.),p)*step(p,vec2(1.));c+=min(texture2D(a,p).rgb,vec3(4.))*w*e.x*e.y;w*=.95;}gl_FragColor=vec4(c/28.*on,1.);}`,{sun:{value:new T.Vector2()},on:{value:0}});
  // Zachte schaduw in hoeken, naden en onder voorwerpen, berekend uit de diepte van het beeld.
  const aoP=M(`uniform sampler2D z;uniform vec2 pr;float Z(vec2 p){return 42000./(7000.-texture2D(z,p).r*6994.);}
    void main(){float d=Z(u);if(d>2600.){gl_FragColor=vec4(1.,d,0.,1.);return;}vec2 q=px;float dl=Z(u-vec2(q.x,0.)),dr=Z(u+vec2(q.x,0.)),dd=Z(u-vec2(0.,q.y)),dt=Z(u+vec2(0.,q.y));
    vec2 n=u*2.-1.;vec3 P=vec3(n*pr,-1.)*d,X=abs(dl-d)<abs(dr-d)?P-vec3((n-vec2(2.*q.x,0.))*pr,-1.)*dl:vec3((n+vec2(2.*q.x,0.))*pr,-1.)*dr-P,Y=abs(dd-d)<abs(dt-d)?P-vec3((n-vec2(0.,2.*q.y))*pr,-1.)*dd:vec3((n+vec2(0.,2.*q.y))*pr,-1.)*dt-P;
    vec3 N=normalize(cross(X,Y));float g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831853,a=0.;
    for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,w=g+float(i)*2.39996,R=mix(4.,46.,f*f);vec2 s=u+vec2(cos(w),sin(w))*R/(d*pr)*.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)continue;float e=Z(s);vec3 v=vec3((s*2.-1.)*pr,-1.)*e-P;float l=length(v)+.001;a+=max(0.,dot(v/l,N)-.12)*smoothstep(95.,30.,l);}
    gl_FragColor=vec4(mix(clamp(1.-a/12.*2.5,0.,1.),1.,smoothstep(1300.,2600.,d)),d,0.,1.);}`,{z:{value:main.depthTexture},pr:{value:new T.Vector2()}});
  const aoB=M(`void main(){vec2 c=texture2D(a,u).rg;float s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 t=texture2D(a,u+(vec2(float(i),float(j))-1.5)*px).rg;float k=exp(-abs(t.g-c.g)/(2.+c.g*.012));s+=t.r*k;w+=k;}gl_FragColor=vec4(s/max(w,.001),c.g,0.,1.);}`,{});
  const out=M(`uniform sampler2D b,r,o;uniform float ex,k;
    vec3 aces(vec3 c){c*=ex/.6;mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;vec3 x=c*(c+.0245786)-.000090537,y=c*(.983729*c+.432951)+.238081;return clamp(B*(x/y),0.,1.);}
    void main(){vec3 c=texture2D(a,u).rgb*mix(vec3(.17,.13,.25),vec3(1.),texture2D(o,u).r)+texture2D(b,u).rgb*.13+texture2D(r,u).rgb*.3;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.24);c=max(c,0.);
    c=mix(c,c*c*(3.-2.*c),.16);c+=.02*(1.-c)*(1.-c);c+=vec3(-.006,.0,.02)*(1.-smoothstep(0.,.35,l))+vec3(.022,.008,-.02)*smoothstep(.35,1.,l);
    vec2 v=u-.5;c*=1.-dot(v,v)*.42;c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,{b:{value:null},r:{value:null},o:{value:null},ex:{value:1},k:{value:0}});
  const noAo=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);noAo.needsUpdate=true;
  const pass=(m,src,to,w,h)=>{q.material=m;m.uniforms.a.value=src.texture;m.uniforms.px.value.set(1/w,1/h);gl.setRenderTarget(to);gl.render(sc,cam2)},P=new T.Vector3();
  return{size(w,h){w=Math.max(8,w|0);h=Math.max(8,h|0);main.setSize(w,h);mip.forEach((m,i)=>m.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)));ray.setSize(Math.max(2,w>>2),Math.max(2,h>>2));for(const t of[ao1,ao2])t.setSize(Math.max(2,w>>1),Math.max(2,h>>1))},
    aim(){gl.setRenderTarget(main)},
    draw(sunDir,ex){gl.setRenderTarget(main);gl.clear();gl.render(scene,camera);const sh=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;
      down.uniforms.first.value=1;pass(down,main,mip[0],main.width,main.height);down.uniforms.first.value=0;
      P.copy(sunDir).multiplyScalar(3000).add(camera.position).project(camera);const f=P.z<1&&P.z>-1?Math.max(0,1-Math.max(Math.abs(P.x),Math.abs(P.y))/1.7):0;rays.uniforms.sun.value.set(P.x/2+.5,P.y/2+.5);rays.uniforms.on.value=f*(1-storming.value);
      for(let i=1;i<N;i++)pass(down,mip[i-1],mip[i],mip[i-1].width,mip[i-1].height);pass(rays,mip[0],ray,1,1);
      const ac0=gl.autoClear;gl.autoClear=false;for(let i=N-1;i>0;i--)pass(up,mip[i],mip[i-1],mip[i].width,mip[i].height);gl.autoClear=ac0;
      aoP.uniforms.z.value=main.depthTexture;aoP.uniforms.pr.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);if(scale>.8){pass(aoP,main,ao1,ao1.width,ao1.height);pass(aoB,ao1,ao2,ao1.width,ao1.height)}out.uniforms.o.value=scale>.8?ao2.texture:noAo;out.uniforms.b.value=mip[0].texture;out.uniforms.r.value=ray.texture;out.uniforms.ex.value=ex;pass(out,main,null,1,1);gl.shadowMap.autoUpdate=sh}}})():null;
addEventListener('resize',size);size();
// Past de resolutie aan zodat het beeld vloeiend blijft (alleen bij kwaliteit Automatisch).
const maxFps=()=>set.zu||coarse&&!playing?30:coarse?60:0,TOPS=coarse?.85:1;
let stand=60,slow=0,fast=0,fps=60,tries=0,fps0=0;function pace(dt,now){if(dt<=0||dt>1)return;fps=mix(fps,1/dt,.05);if(set.q!=='auto'||document.hidden||tries<0)return;
  const c=stand;if(fps<c*.83){slow+=dt;fast=0}else if(fps>c*.95){fast+=dt;slow=Math.max(0,slow-dt)}
  if(slow>1.2){slow=0;
    // Helpt een lagere resolutie niet, dan ligt het aan iets anders (zoals energiebesparing): zet hem terug en laat het zo.
    if(tries>2&&fps<fps0*1.08){scale=Math.max(scale,.8);tries=-1;size();return}
    if(!tries)fps0=fps;tries++;
    if(scale>.72||!sun.castShadow&&scale>.5)scale=Math.max(.5,scale-.12);else sun.castShadow=false;fps=c*.9;size()}
  else if(fast>14&&scale<TOPS){tries=0;scale=Math.min(TOPS,scale+.06);fast=0;size()}}
const mats={},mat=(k,flat)=>mats[k+!!flat]??=HIGH?new T.MeshStandardMaterial({color:rgb(k),roughness:.88,metalness:0,flatShading:!!flat}):new T.MeshLambertMaterial({color:rgb(k)});
// Lichtrand om spelers, zodat ze loskomen van de achtergrond.
const hero=k=>{if(mats['h'+k])return mats['h'+k];const m=mat(k).clone();m.onBeforeCompile=s=>{if(HIGH)s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);gl_FragColor.rgb+=rm*(.35+.65*clamp(normal.y,0.,1.))*(diffuseColor.rgb*.8+vec3(.32,.42,.62))*.28;\n#include <tonemapping_fragment>')};return mats['h'+k]=m};
const canvasTex=(w,h,f)=>{const e=document.createElement('canvas');e.width=w;e.height=h;f(e.getContext('2d'),w,h);const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;return t};
// Fototexturen (lib/textuur.js, CC0) laden in het menu op de achtergrond. Hun gemiddelde is grijs 128, dus de kleur kies je zelf.
const TX={};for(const n of['muur','steen','straat','zand','hout','beton','golf','roest','plaat']){const N=HIGH?1024:512,t=TX[n]=canvasTex(N,N,x=>{x.fillStyle='#808080';x.fillRect(0,0,N,N)});t.encoding=T.LinearEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=HIGH?8:2}
{const e=document.createElement('script');e.src='lib/textuur.js';e.onload=()=>{for(const[n,d]of Object.entries(window.TEXTUUR||{})){const i=new Image(),t=TX[n];i.onload=()=>{const c=t.image;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.needsUpdate=true;gl.initTexture?.(t)};i.src='data:image/jpeg;base64,'+d}window.TEXTUUR=null};document.head.append(e)}
// Rustige kleuren voor de stad: minder fel, iets donkerder.
// BONT: kleuren van het kuststadje die niet worden gedempt.
const BONT=new Set(['#3a6c8c','#417c77','#b5754f','#c09b4a','#efe7d6','#a8674a','#85503a','#6c4451']),calmK={},tone=k=>BONT.has(k)?k:calmK[k]??=(()=>{const c=new T.Color(k),h={};c.getHSL(h);return'#'+c.setHSL(h.h,h.s*.5,h.l*.86).getHexString()})();
const GRAIN='vec3 gr3(sampler2D s,vec2 u){vec3 c=texture2D(s,u).rgb*2.;return c*sqrt(c);}\n',BUMP=(u,k)=>'#include <normal_fragment_maps>\n{vec2 U='+u+';float h0=hB(U),fa=1.-smoothstep(260.,620.,1./gl_FragCoord.w);if(fa>0.){vec2 db=vec2(hB(U+dFdx(U))-h0,hB(U+dFdy(U))-h0)*'+k+'*fa;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),qa=cross(sy,normal),qb=cross(normal,sx);float dt=dot(sx,qa);normal=normalize(abs(dt)*normal-sign(dt)*(db.x*qa+db.y*qb));}}';
// Legt een textuur op de plek in de wereld, met reliëf op hoge kwaliteit. long=1: nerf langs de langste kant.
const skinned=(m,tx,size,pow,long)=>{const old=m.onBeforeCompile,key=['skin',size,pow,long].join();m.customProgramCacheKey=()=>key;m.onBeforeCompile=(s,g)=>{old?.call(m,s,g);s.uniforms.tx={value:tx};
  s.vertexShader='varying vec3 xW,xN,xL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nxN=normal;xL=vec3(1.);\n#ifdef USE_INSTANCING\nxW=(instanceMatrix*vec4(position,1.)).xyz;xL=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#else\nxW=position;\n#endif');
  s.fragmentShader='varying vec3 xW,xN,xL;uniform sampler2D tx;'+GRAIN+'vec2 xU(){vec3 n=abs(xN);vec2 a,l;if(n.y>.6){a=xW.xz;l=xL.xz;}else if(n.x>n.z){a=xW.zy;l=xL.zy;}else{a=xW.xy;l=xL.xy;}'+(long?'if(l.y>l.x)a=a.yx;':'')+'return a/'+size.toFixed(1)+';}float hB(vec2 u){return texture2D(tx,u).g;}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),gr3(tx,xU()),'+pow.toFixed(2)+');');
  if(HIGH)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',BUMP('xU()',(pow*2.4).toFixed(2)))};return m};
// soortM: bij welke stof een materiaal hoort, met een witte versie waar elke kleur overheen kan.
const soortM=new Map(),soortW={},soort=(m,n,f)=>{soortM.set(m,[n,()=>soortW[n]??=f()]);return m};
const woodMs={},WOOD=new Set(['#b9874c','#8a5f33','#a5743d','#c69558','#7a5232','#6e4a2c']),woodMat=k=>woodMs[k]??=soort(skinned(mat(tone(k)).clone(),TX.hout,150,1,1),'h',()=>skinned(mat('#ffffff').clone(),TX.hout,150,1,1)),paintMs={},paintMat=k=>paintMs[k]??=soort(skinned(mat(tone(k)).clone(),TX.hout,150,.5,1),'v',()=>skinned(mat('#ffffff').clone(),TX.hout,150,.5,1)),stoneMs={},stoneMat=k=>stoneMs[k]??=soort(skinned(mat(tone(k)).clone(),TX.zand,120,.8,0),'z',()=>skinned(mat('#ffffff').clone(),TX.zand,120,.8,0));
const metalMs={},pijp=k=>metalMs['p'+k]??=mat(tone(k)).clone(),golfMat=k=>metalMs['g'+k]??=skinned(mat(k).clone(),TX.golf,130,1,0),deckMat=k=>metalMs['d'+k]??=skinned(mat(k).clone(),TX.plaat,90,.9,0),betonMat=k=>metalMs['b'+k]??=skinned(mat(k).clone(),TX.beton,260,.9,0),
  // Container: ribbels en roestplekken.
  boxMat=k=>metalMs['c'+k]??=(()=>{const m=mat(k).clone();m.customProgramCacheKey=()=>'container';m.onBeforeCompile=s=>{s.uniforms.tx={value:TX.roest};s.uniforms.nt={value:noiseT};
    s.vertexShader='varying vec3 vW;varying vec3 vN;varying float vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vN=normal;vL=step(length(instanceMatrix[2].xyz),length(instanceMatrix[0].xyz));\n#endif');
    s.fragmentShader='varying vec3 vW;varying vec3 vN;varying float vL;uniform sampler2D tx;vec2 wu=vec2(0.);float hB(vec2 u){return smoothstep(.16,.3,abs(fract(u.x/15.)-.5));}'+GRAIN+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 w=abs(vN.x)>.5?vW.zy:abs(vN.z)>.5?vW.xy:vL>.5?vW.xz:vW.zx;wu=w;float rb=hB(w),far=smoothstep(300.,1100.,1./gl_FragCoord.w),n=nq(w*.02)*.6+nq(w*.07)*.4;vec3 g=gr3(tx,w/250.);
    diffuseColor.rgb*=mix(vec3(1.),g,.35+.65*smoothstep(.45,.65,n))*mix(.72+.34*rb,.93,far)*(.84+.3*n);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.075,.035),smoothstep(.7,.78,n)*.75);if(abs(vN.y)<.5)diffuseColor.rgb*=.7+.3*smoothstep(0.,26.,vW.y);}`);
    if(HIGH)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',BUMP('wu','2.2'))};return m})();
const podM=skinned(mat('#a89a82').clone(),TX.straat,230,1,0);
// Grond: kasseien, met zand dat er in vlekken overheen ligt. Muren: pleister, met natuursteen onderaan en waar het is afgebrokkeld.
// Vlekken komen uit een klein ruisplaatje: veel goedkoper voor een telefoon dan ze per beeldpunt uit te rekenen.
const noiseT=canvasTex(128,128,x=>{const d=x.createImageData(128,128);let q=7;for(let i=0;i<d.data.length;i+=4){q=(q*16807+11)%2147483647;d.data[i]=d.data[i+1]=d.data[i+2]=q/2147483647*255;d.data[i+3]=255}x.putImageData(d,0,0)});noiseT.encoding=T.LinearEncoding;noiseT.wrapS=noiseT.wrapT=T.RepeatWrapping;noiseT.minFilter=T.LinearFilter;noiseT.generateMipmaps=false;
const NOISE='uniform sampler2D nt;float nq(vec2 p){return texture2D(nt,p/128.).r;}\n';
const groundU={tx:{value:TX.straat},zw:{value:1}};
const groundDetail=m=>{m.onBeforeCompile=s=>{s.uniforms.tx=groundU.tx;s.uniforms.zw=groundU.zw;s.uniforms.t2={value:TX.zand};s.uniforms.nt={value:noiseT};s.vertexShader='varying vec2 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position.xy;');
  s.fragmentShader='varying vec2 vQ;uniform float zw;uniform sampler2D tx,t2;float pv=0.,sd=0.;float hB(vec2 u){return mix(texture2D(t2,u/190.).g*.5,texture2D(tx,u/230.).g,pv*(1.-sd));}'+GRAIN+NOISE+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{pv=smoothstep(.0,.04,diffuseColor.r-diffuseColor.g)*step(abs(vQ.x),1230.)*step(abs(vQ.y),1002.);float n=nq(vQ*.006)*.65+nq(vQ*.027)*.35;vec3 c=gr3(tx,vQ/230.),z=gr3(t2,vQ/190.);sd=zw*smoothstep(.5,.72,n+(.5-texture2D(tx,vQ/230.).g)*.45);diffuseColor.rgb*=.86+.26*n;diffuseColor.rgb*=mix(mix(vec3(1.),z,.6),mix(c,z*vec3(1.1,1.03,.92),sd*.85),pv);}');
  if(HIGH)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',BUMP('vQ','3.'))}};
const wallMs={},wallMat=(k,st=0)=>wallMs[k+st]??=(()=>{const m=mat(k).clone();m.customProgramCacheKey=()=>'muur';m.onBeforeCompile=s=>{s.uniforms.tx={value:TX.muur};s.uniforms.t2={value:TX.steen};s.uniforms.nt={value:noiseT};s.uniforms.fs={value:st};
  s.vertexShader='varying vec3 vW;varying vec3 vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vN=normal;\n#endif');
  s.fragmentShader='varying vec3 vW;varying vec3 vN;uniform sampler2D tx,t2;uniform float fs;vec2 wu=vec2(0.);float wb=0.;float hB(vec2 u){return mix(texture2D(tx,u/240.).g*.8,texture2D(t2,u/170.).g,wb);}'+GRAIN+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 w=abs(vN.x)>.5?vW.zy:abs(vN.z)>.5?vW.xy:vW.xz;float n=nq(w*.013)*.66+nq(w*.05)*.34,side=1.-step(.5,abs(vN.y));
  float pl=texture2D(tx,w/240.).g,br=max(fs,side*max(smoothstep(.69,.73,n+(pl-.5)*.12),1.-smoothstep(20.,27.,vW.y+(n-.5)*34.)));
  diffuseColor.rgb*=mix(gr3(tx,w/240.),gr3(t2,w/170.)*vec3(.98,.95,.9),br);wu=w;wb=br;
  float drip=nq(vec2(w.x*.11,w.y*.012));diffuseColor.rgb*=mix(.95,(.66+.36*smoothstep(0.,90.,vW.y))*(.86+.2*n)*(1.-.17*smoothstep(.55,.9,drip)*smoothstep(60.,190.,vW.y)),side);}`);
  if(HIGH)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',BUMP('wu','3.'))};return k==='#ffffff'?m:soort(m,'w'+st,()=>wallMat('#ffffff',st))})();
// Stof op de poppetjes: cl 1 is camouflage in drie tinten van de eigen kleur, cl 2 is stevig geweven band.
const CLOTH='{float fw=nq(oP.xy*2.9+oP.z*vec2(2.3,1.7));if(vCl>.5&&vCl<1.5){vec2 a=oP.xy+oP.z*vec2(.7,-.55);vec3 b=diffuseColor.rgb;float n1=nq(a*.21),n2=nq(a*.17+41.),n3=nq(a*.3+83.);b=mix(b,b*.46,smoothstep(.5,.55,n1));b=mix(b,b*1.3+vec3(.035,.03,.02),smoothstep(.58,.63,n2));b=mix(b,b*.3,smoothstep(.68,.72,n3));diffuseColor.rgb=b;}if(vCl>.5)diffuseColor.rgb*=.84+.32*fw;}',
  cloth=(s,f)=>{s.uniforms.nt={value:noiseT};s.vertexShader=(f?'':'attribute float cl;')+'varying float vCl;varying vec3 oP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(f?'vCl=1.;oP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));':'vCl=cl;oP=position;'));s.fragmentShader='varying float vCl;varying vec3 oP;'+NOISE+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+CLOTH)};
const sleeveMs={},sleeve=k=>sleeveMs[k]??=(()=>{const m=mat(k).clone();m.customProgramCacheKey=()=>'mouw';m.onBeforeCompile=s=>cloth(s,1);return m})();
const heroV=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.93}),metalV=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.42,metalness:HIGH?.35:.1}),hitM=new T.MeshBasicMaterial({color:glow('#ffffff',1.15)});
for(const m of[heroV,metalV])m.onBeforeCompile=s=>{if(!s.vertexShader.includes('vCl'))cloth(s);s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);gl_FragColor.rgb+=rm*(.35+.65*clamp(normal.y,0.,1.))*(diffuseColor.rgb*.8+vec3(.32,.42,.62))*.28;\n#include <tonemapping_fragment>')};
// Geraakt: het lijf licht kort op, maar vorm en kleur blijven zichtbaar.
const litMs=new Map(),lit=m=>{let q=litMs.get(m);if(!q){q=m.clone();q.emissive?.set('#ffb9a0').multiplyScalar(POST?.62:.42);litMs.set(m,q)}return q};
const fuse=L=>{const P=[],N=[],C=[],I=[],S=[],v=new T.Vector3(),n3=new T.Matrix3();for(const m of L){m.updateMatrix();n3.getNormalMatrix(m.matrix);const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,o=P.length/3,c=m.material.color;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);C.push(c.r,c.g,c.b);S.push(m.userData.cl||0)}
    if(g.index)for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));else for(let i=0;i<p.count;i++)I.push(o+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('cl',new T.Float32BufferAttribute(S,1));g.setIndex(I);return g};
const solo=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=SHAD&&HIGH;o.receiveShadow=SHAD;return o};
const melt=(g,m=heroV)=>{const L=g.children.filter(o=>o.isMesh);if(!L.length)return;const f=fuse(L);f.userData.own=true;g.remove(...L);g.add(solo(f,m))};
const metal=k=>mats['m'+k]??=HIGH?new T.MeshStandardMaterial({color:rgb(k),roughness:.42,metalness:.35}):new T.MeshLambertMaterial({color:rgb(k)});
// vormen
const lump=(g,a,seed)=>{const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=Math.sin(v.x*4.1+seed)*Math.sin(v.y*3.7+seed*2)*Math.sin(v.z*4.3+seed*3);v.multiplyScalar(1+a*n);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g};
const lathe=(pts,n=14)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),n);
const pill=(()=>{const p=[];for(let i=0;i<=5;i++){const a=-Math.PI/2+i/5*Math.PI/2;p.push([Math.cos(a),-.5+Math.sin(a)*.22+.0])}for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push([Math.cos(a),.5+Math.sin(a)*.22])}return lathe(p,10)})();
// Bladerdek: losse bladkaarten rond een bol, met de belichting van die bol. Zo oogt een boom vol en zacht.
const leaves=(n,z,sd)=>{let s=sd;const q=()=>(s=(s*16807+11)%2147483647)/2147483647,P=[],N=[],U=[],C=[],I=[],d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,f=i*2.39996,w=Math.sqrt(1-y*y);d.set(Math.cos(f)*w,y,Math.sin(f)*w);a.set(q()-.5,q()-.5,q()-.5).cross(d).normalize();b.crossVectors(d,a).addScaledVector(d,(q()-.5)*1.3).normalize();const e=z*(.75+q()*.5);c.copy(d).multiplyScalar(.8+q()*.22);
    const o=P.length/3,l=(.5+.55*(y*.5+.5))*(.88+q()*.24);for(const[x,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.copy(c).addScaledVector(a,x*e).addScaledVector(b,t*e);P.push(v.x,v.y,v.z);N.push(d.x,d.y,d.z);U.push(x/2+.5,t/2+.5);C.push(l,l,l*.92)}I.push(o,o+1,o+2,o,o+2,o+3,o+2,o+1,o,o+3,o+2,o)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g};
const GEO={kbal:new T.SphereGeometry(1,7,4),buis:new T.CylinderGeometry(1,1,1,6,1),fluff:leaves(HIGH?170:70,HIGH?.31:.44,5),fluff2:leaves(HIGH?160:64,HIGH?.32:.46,77),box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,HIGH?18:10,HIGH?14:7),blob:lump(new T.IcosahedronGeometry(1,HIGH?3:2),.42,1.3),blob2:lump(new T.IcosahedronGeometry(1,HIGH?3:2),.42,4.1),
  rock:lump(new T.IcosahedronGeometry(1,1),.55,2.2),cone:new T.ConeGeometry(1,1,11),ring:new T.CylinderGeometry(.97,.88,1,12),tube:new T.CylinderGeometry(1,1,1,14),trunk:new T.CylinderGeometry(.62,1,1,9),disc:new T.CylinderGeometry(1,1,1,28),pill,
  chest:lathe([[0,0],[9.5,0],[10,3],[9.6,12],[11.5,22],[11,27],[7,31],[0,32]],16),
  roof:(()=>{const g=new T.BufferGeometry(),A=[-.5,0,-.5],B=[.5,0,-.5],C=[.5,0,.5],D=[-.5,0,.5],E=[-.5,1,0],F=[.5,1,0];g.setAttribute('position',new T.Float32BufferAttribute([D,C,F,D,F,E,B,A,E,B,E,F,A,D,E,C,B,F,A,B,C,A,C,D].flat(),3));g.computeVertexNormals();return g})(),
  leaf:(()=>{const p=[],n=7;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,w=t=>.17*Math.sin(Math.PI*Math.min(1,t*.92+.08)),y=t=>.3*t-.85*t*t;for(const s of[-1,1])p.push(a,y(a),0,b,y(b),0,b,y(b)-.09,s*w(b),a,y(a),0,b,y(b)-.09,s*w(b),a,y(a)-.09,s*w(a))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})(),
  tuft:(()=>{const p=[];for(let i=0;i<5;i++){const a=i*1.26,x=Math.cos(a)*3,z=Math.sin(a)*3,h=9+i%3*4;p.push(x-1.2,0,z,x+1.2,0,z,x*1.8,h*.8,z*1.8,x+1.2,0,z,x-1.2,0,z,x*1.8,h*.8,z*1.8)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(30).fill([0,1,0]).flat(),3));return g})()};
// Blok met afgeronde randen: die vangen het licht en dat oogt direct veel rijker.
const rbox=(x,y,z,r=Math.min(x,y,z)*.24)=>{const g=new T.BoxGeometry(x,y,z,3,3,3),p=g.attributes.position,n=g.attributes.normal,H=[x/2,y/2,z/2],v=[0,0,0],q=[0,0,0];for(let i=0;i<p.count;i++){v[0]=p.getX(i);v[1]=p.getY(i);v[2]=p.getZ(i);let l=0;for(let a=0;a<3;a++){const h=H[a]-r,e=Math.abs(v[a])>H[a]*.9;q[a]=e?Math.sign(v[a]):0;v[a]=Math.sign(v[a])*h;l+=q[a]*q[a]}l=Math.sqrt(l)||1;p.setXYZ(i,...v.map((c,a)=>c+q[a]/l*r));n.setXYZ(i,...q.map(c=>c/l))}return g};
const round=(k,x,y,z,sx,sy,sz,m,r)=>{if(!HIGH&&Math.min(sx,sy,sz)<4.3)return mesh('box',k,x,y,z,sx,sy,sz,m);const o=mesh('box',k,x,y,z,1,1,1,m);o.geometry=rbox(sx,sy,sz,r);return o};
const mesh=(g,k,x,y,z,sx,sy,sz,m)=>{const o=new T.Mesh(GEO[g],m||mat(k));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=SHAD&&HIGH;o.receiveShadow=SHAD;return o};
// lucht
const SUN=new T.Vector3(500,820,350).normalize(),ENDS='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
const sky=new T.Mesh(new T.SphereGeometry(6200,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{s:storming,t:clock},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:(HIGH?'#define WOLK\n':'')+`varying vec3 d;uniform float s,t;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*9.1+1.)*.08;}
void main(){float h=max(0.,d.y);vec3 c=mix(vec3(.68,.87,.96),vec3(.1,.43,.84),pow(h,.5));float u=max(0.,dot(normalize(d),normalize(vec3(500.,820.,350.))));c=mix(c,mix(vec3(.4,.38,.6),vec3(.2,.19,.38),h),s);c=pow(c,vec3(2.2))*1.25;
#ifdef WOLK
if(d.y>.02){vec2 p=normalize(d).xz/(h+.16)*1.5+t*.006;float n=fb(p),m=fb(p+vec2(.16,.11)),k=smoothstep(.52,.74,n)*smoothstep(.03,.22,h)*(1.-s*.6);vec3 w=mix(vec3(.62,.74,.95),vec3(1.5,1.42,1.3),clamp(.55+(n-m)*3.2,0.,1.))*(1.-s*.7);c=mix(c,w,k*.85);}
#endif
c+=(1.-s*.9)*vec3(1.,.8,.5)*(smoothstep(.9988,.9994,u)*45.+pow(u,350.)*2.2+pow(u,24.)*.28);gl_FragColor=vec4(c,1.);`+ENDS}));sky.renderOrder=-2;scene.add(sky);
if(POST){const e=new T.Scene(),m=sky.clone(),g=new T.Mesh(new T.CircleGeometry(5000,24),new T.MeshBasicMaterial({color:rgb('#c98f5a').multiplyScalar(.5)}));m.scale.setScalar(.01);g.rotation.x=-Math.PI/2;g.position.y=-6;g.scale.setScalar(.01);e.add(m,g);const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(e,.04,.1,200).texture;pm.dispose();hemi.intensity=.3}
const clouds=new T.Group();{const m=new T.MeshLambertMaterial({color:rgb('#ffffff'),emissive:rgb('#8fb4d6'),emissiveIntensity:.55,fog:false});for(let i=0;i<13;i++){const a=i*2.4,d=2700+i%5*330,z=1+i%3*.35;for(let j=0;j<11;j++){const o=new T.Mesh(GEO.ball,m),f=j/10*2-1,s=(150*(1-f*f*.72)*(.72+.42*Math.abs(Math.sin(j*5.3+i))))*z,u=f*330*z;o.position.set(Math.cos(a)*d-Math.sin(a)*u,800+i%4*150+s*.62,Math.sin(a)*d+Math.cos(a)*u+(j%2?40:-30));o.scale.set(s,s*.82,s);clouds.add(o)}}}scene.add(clouds);
// zee
const sea=new T.Mesh(new T.RingGeometry(1500,6400,96,1),new T.ShaderMaterial({uniforms:{t:clock,s:storming,eil:{value:1}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform float t,s,eil;void main(){float r=length(w.xz)/eil,a=atan(w.z,w.x);float e=r-1700.*(1.+.012*sin(5.*a)+.008*sin(11.*a+1.));
  vec3 c=mix(vec3(.36,.83,.8),vec3(.07,.5,.66),smoothstep(0.,330.,e));c=mix(c,vec3(.05,.36,.56),smoothstep(300.,1500.,e));
  float v=sin(w.x*.021+t*.8+sin(w.z*.013+t*.5)*2.)*sin(w.z*.024-t*.7+sin(w.x*.011)*2.);float fade=1.-smoothstep(700.,3200.,distance(w,cameraPosition));c+=smoothstep(.78,.96,v)*.22*fade;
  float f=sin(e*.05-t*1.1+sin(a*40.)*.5);c=mix(c,vec3(1.),smoothstep(.75,1.,f)*(1.-smoothstep(10.,150.,e))*.75);c=mix(c,vec3(1.),1.-smoothstep(4.,16.+5.*sin(a*70.+t),e));
  c=mix(c,vec3(.75,.89,.93),smoothstep(2200.,6000.,distance(w,cameraPosition)));c=mix(c,c*vec3(.45,.42,.65),s);c=pow(c,vec3(2.2))*1.2;vec3 V=normalize(cameraPosition-w),R=normalize(V+normalize(vec3(500.,820.,350.)));vec3 n=normalize(vec3(sin(w.x*.09+t*1.7+sin(w.z*.05))*.09,1.,sin(w.z*.11-t*1.4+sin(w.x*.06)*2.)*.09));c+=vec3(1.,.86,.62)*pow(max(0.,dot(n,R)),420.)*9.*(1.-s);gl_FragColor=vec4(c,1.);`+ENDS}));sea.rotation.x=-Math.PI/2;sea.position.y=-3;scene.add(sea);
const water=new T.Mesh(new T.PlaneGeometry(4200,1000),sea.material.clone());water.material.uniforms.t=clock;water.material.uniforms.s=storming;water.material.fragmentShader=water.material.fragmentShader.replace(/float e=r-[^;]*;/,'float e=700.;').replace(/float f=sin/,'float f=0.*sin');water.rotation.x=-Math.PI/2;water.position.set(0,4,-1420);water.visible=false;scene.add(water);
// verre eilandjes
for(let i=0;i<7;i++){const a=i*.93+.4,d=3300+i%3*420,o=mesh('rock',i%2?'#7f9b78':'#8c9a8e',Math.cos(a)*d,-20,Math.sin(a)*d,300+i%3*130,170+i%4*90,240);o.castShadow=false;scene.add(o)}
// grond: per eiland een geschilderde kaart
const GS=1800;let ground=new T.Mesh(new T.CircleGeometry(1760,96),HIGH?new T.MeshStandardMaterial({color:'#ffffff',roughness:.82,metalness:0}):new T.MeshLambertMaterial({color:'#ffffff'}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);groundDetail(ground.material);
{const u=ground.geometry.attributes.uv,p=ground.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/GS/2+.5,p.getY(i)/GS/2+.5)}
function paint(){
  ground.scale.set(EIL,EIL,1);sea.scale.set(EIL,EIL,1);sea.material.uniforms.eil.value=lawnU.eil.value=EIL;
  water.position.z=M.hv?-1420:-1890;groundU.tx.value=M.hv?TX.beton:TX.straat;groundU.zw.value=M.hv?.25:1;
  let s=M.seed+7;const q=()=>(s=(s*16807+11)%2147483647)/2147483647,N=HIGH?2048:1024;
  const t=canvasTex(N,N,x=>{x.scale(N/GS/2/EIL,N/GS/2/EIL);x.translate(GS*EIL,GS*EIL);x.fillStyle='#cdb791';x.fillRect(-GS*EIL,-GS*EIL,2*GS*EIL,2*GS*EIL);
    const spot=(n,r1,r2,lim,cs,al)=>{x.globalAlpha=al;for(let i=0;i<n;i++){const a=q()*TAU,d=Math.sqrt(q())*lim,r=r1+q()*r2;x.fillStyle=cs[Math.floor(q()*cs.length)];x.beginPath();x.ellipse(Math.cos(a)*d,Math.sin(a)*d,r,r*(.5+q()*.5),q()*3,0,TAU);x.fill()}x.globalAlpha=1};
    spot(700,4,16,1750*EIL,['#dfc182','#f6e2b4'],.5);
    const edge=k=>{x.beginPath();for(let i=0;i<=200;i++){const a=i/200*TAU,r=1545*EIL*k*(1+.022*Math.sin(5*a+M.seed)+.014*Math.sin(13*a)+.006*Math.sin(37*a));x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}};
    edge(1.015);x.fillStyle='#b9b560';x.fill();edge(1);x.fillStyle='#7dab45';x.fill();x.save();edge(.995);x.clip();
    spot(260,60,150,1500*EIL,['#88b64c','#6f9f3d','#94bd55','#76a641'],.35);spot(1500,5,22,1500*EIL,['#8fbe52','#668f37','#a3c961'],.4);
    x.globalAlpha=1;x.restore();
    // straten, tegels en tuinen
    const cell=(f)=>{for(let r=0;r<TR;r++)for(let c=0;c<TC;c++)f(TOWN[r][c],tx0(c)-40,ty0(r)-40,c,r)};
    x.fillStyle='#a89a84';x.fillRect(-TC*40-35,-TR*40-35,TC*80+70,TR*80+70);
    cell((k,a,b,c,r)=>{if(k==='#')return;if(M.hv){x.fillStyle=(c*7+r*13)%5?'#a59b8b':'#9c9283';x.fillRect(a-.5,b-.5,81,81);return}x.fillStyle='gst'.includes(k)&&TOWN[r].slice(Math.max(0,c-1),c+2).includes('g')?'#6f8a48':k==='T'?'#98866c':TC<=30?'#ada08a':r<6?'#c4b9a4':r>19?'#a8977e':'#b5a387';x.fillRect(a-.5,b-.5,81,81)});
    // boulevard: strand, golvende banen in de tegels en een rand langs de zee. Op het marktplein een ring om elke fontein.
    if(TC>30){x.fillStyle='#e0cb9c';x.fillRect(-2000,-1440,4000,164);x.fillStyle='#c2a877';x.fillRect(-2000,-1440,4000,62);x.lineWidth=15;x.strokeStyle='#8d8474';for(const z of[-1128,-1040,-952,-864]){x.beginPath();for(let i=-1430;i<=1430;i+=12)x.lineTo(i,z+Math.sin(i*.045)*15);x.stroke()}
      cell((k,a,b)=>{if(k==='f')for(const[R,K]of[[112,'#a5795c'],[92,'#cdbfa6'],[72,'#8c98a0'],[56,'#cdbfa6']]){x.fillStyle=K;x.beginPath();x.arc(a+40,b+40,R,0,TAU);x.fill()}});x.fillStyle='#a89a84';cell((k,a,b)=>{if(k==='#')x.fillRect(a,b,80,80)})}
    // belijning op de kade
    if(M.hv){x.globalAlpha=.75;x.strokeStyle='#c9a23a';x.lineWidth=7;for(const b of M.box)if('CD'.includes(b[6]))x.strokeRect(b[0]-b[2]-12,b[1]-b[3]-12,2*b[2]+24,2*b[3]+24);x.beginPath();x.moveTo(-1120,-618);x.lineTo(1120,-618);x.stroke();for(let i=-28;i<28;i++){x.fillStyle=i%2?'#c9a23a':'#4a4640';x.fillRect(i*40,-640,40,13)}
      x.strokeStyle='#d8d2c4';x.lineWidth=6;x.setLineDash([46,34]);for(const z of[-160,160,480]){x.beginPath();x.moveTo(-1100,z);x.lineTo(1100,z);x.stroke()}x.setLineDash([]);x.globalAlpha=1}
    for(const o of M.bush){x.fillStyle='#6f9f3d';x.beginPath();x.arc(o[0],o[1],50,0,TAU);x.fill()}
    // zachte schaduw langs muren en voorwerpen
    x.fillStyle='#4a3216';for(const[g,al]of[[30,.07],[20,.09],[10,.13]]){x.globalAlpha=al;for(const b of M.box)if(!b[5])x.fillRect(b[0]-b[2]-g,b[1]-b[3]-g,2*b[2]+2*g,2*b[3]+2*g)}x.globalAlpha=1;
    x.globalAlpha=.16;x.fillStyle='#1d3a1a';for(const o of M.tree)x.beginPath(),x.arc(o[0],o[1],o[3]*1.05,0,TAU),x.fill();for(const o of M.rock)x.beginPath(),x.arc(o[0],o[1],o[2]*1.4,0,TAU),x.fill();x.globalAlpha=1});
  t.anisotropy=HIGH?8:2;ground.material.map?.dispose();ground.material.map=t;lawnU.gt.value=t;ground.material.needsUpdate=true}
// Bladeren vlak voor de camera lossen op in een fijn patroon, zodat je altijd blijft zien wat er gebeurt.
const clearNear=m=>{const old=m.onBeforeCompile;m.onBeforeCompile=(s,g)=>{old?.call(m,s,g);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','{float vd=1./gl_FragCoord.w,dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(smoothstep(110.,225.,vd)<dn*.98+.01)discard;}\n#include <clipping_planes_fragment>')};return m};
const leafy={},leafMat=(k,flat)=>leafy[k]??=clearNear(mat(k,flat).clone());
const swayMat=k=>{const m=new T.MeshLambertMaterial({color:rgb(k)});m.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.02+instanceMatrix[3].z*.03;transformed.x+=sin(t*1.8+ph)*position.y*.14;transformed.z+=cos(t*1.4+ph)*position.y*.08;\n#endif')};return m};
const leafT=canvasTex(128,128,x=>{for(let i=0;i<26;i++){const a=i*2.4,d=i?8+i*1.75:0;x.save();x.translate(64+Math.cos(a)*d,64+Math.sin(a)*d);x.rotate(a+.6);const l=205+i%4*16;x.fillStyle=`rgb(${l},${l},${l})`;x.beginPath();x.moveTo(-19,0);x.quadraticCurveTo(0,-15,21,0);x.quadraticCurveTo(0,15,-19,0);x.fill();x.strokeStyle='rgba(150,160,140,.45)';x.lineWidth=2;x.beginPath();x.moveTo(-14,0);x.lineTo(16,0);x.stroke();x.restore()}});
const fluffM={},fluffMat=k=>fluffM[k]??=(()=>{const m=new T.MeshLambertMaterial({color:rgb(k),map:leafT,alphaTest:.45,vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.02+instanceMatrix[3].z*.03+position.x*3.+position.y*2.;transformed+=vec3(sin(t*1.9+ph),cos(t*1.5+ph)*.5,cos(t*1.7+ph))*.028;\n#endif');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vUv);diffuseColor.a*=tx.a;diffuseColor.rgb*=pow(tx.rgb/max(tx.a,.25),vec3(1.6))*1.35;')};return clearNear(m)})();
// Grastapijt: sprieten rond de camera die hun kleur uit de geschilderde grond halen en opzij buigen voor spelers.
let lawn;const lawnU={t:clock,eil:{value:1},gt:{value:null},ctr:{value:new T.Vector2()},pl:{value:new T.Vector2()},D:{value:HIGH?1500:700}};
{const n=HIGH?34000:5000,g=new T.InstancedBufferGeometry(),P=[],o=new Float32Array(n*4);for(let i=0;i<3;i++){const a=i*2.1,x=Math.cos(a)*2.6,z=Math.sin(a)*2.6,c=Math.cos(a*1.7)*1.5,e=Math.sin(a*1.7)*1.5;P.push(x-c,0,z-e,x+c,0,z+e,x*1.7,9+i*2,z*1.7,x+c,0,z+e,x-c,0,z-e,x*1.7,9+i*2,z*1.7)}
  for(let i=0;i<n;i++){o[i*4]=Math.random();o[i*4+1]=Math.random();o[i*4+2]=.65+Math.random()*.75;o[i*4+3]=Math.random()*TAU}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(P.length/3).fill([0,1,0]).flat(),3));g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=n;
  const m=new T.MeshLambertMaterial({color:'#ffffff'});m.onBeforeCompile=s=>{Object.assign(s.uniforms,lawnU);s.vertexShader='attribute vec4 off;uniform float t,D,eil;uniform vec2 ctr,pl;uniform sampler2D gt;varying vec3 vG;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec2 w=mod(off.xy*D-ctr+D*.5,D)-D*.5+ctr;vec3 gc=pow(texture2D(gt,vec2(w.x,-w.y)/(3600.*eil)+.5).rgb,vec3(2.2));
    float far=1.-smoothstep(D*.3,D*.5,distance(w,ctr)),k=far*smoothstep(.04,.13,gc.g-max(gc.r,gc.b))*step(length(w),1560.*eil)*off.z;float ca=cos(off.w),sa=sin(off.w);vec3 transformed=position*k;transformed.xz=mat2(ca,-sa,sa,ca)*transformed.xz;
    float hy=position.y*.09;transformed.x+=sin(t*1.7+w.x*.018+w.y*.011)*hy*hy*3.2*k;transformed.z+=cos(t*1.3+w.y*.02)*hy*hy*1.8*k;vec2 aw=w-pl;float al=length(aw);float bn=1.-smoothstep(8.,34.,al);transformed.xz+=aw/max(al,1.)*bn*hy*11.*k;transformed.y*=1.-bn*.6;
    transformed.x+=w.x;transformed.z+=w.y;vG=gc*mix(.62,1.55,clamp(hy,0.,1.))*(.9+.2*fract(off.w*7.));`);
    s.fragmentShader='varying vec3 vG;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vG;')};
  const l=lawn=new T.Mesh(g,m);l.frustumCulled=false;l.receiveShadow=SHAD;scene.add(l)}
const grassM=['#8fc04f','#6d9c3a','#a6cc62'].map(swayMat),leafM=new T.MeshLambertMaterial({color:rgb('#62b347'),side:T.DoubleSide}),leafM2=new T.MeshLambertMaterial({color:rgb('#86cc58'),side:T.DoubleSide});
clearNear(leafM);clearNear(leafM2);
const wall=new T.Mesh(new T.CylinderGeometry(1,1,1,96,1,true),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{t:clock},vertexShader:'varying vec2 u;varying float y;void main(){u=uv;y=position.y+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;varying float y;uniform float t;void main(){float a=u.x*6.2831853;float n=sin(a*22.+y*9.+t*1.3)*sin(a*13.-y*14.-t*.9)+.5*sin(a*57.+y*30.-t*2.);float al=.24+.13*n+.4*pow(1.-y,14.);vec3 c=mix(vec3(.3,.22,.72),vec3(.68,.6,1.),smoothstep(.3,1.3,n)+pow(1.-y,20.));c=pow(c,vec3(2.2));gl_FragColor=vec4(c,al*(1.-smoothstep(.55,1.,y)));`+ENDS}));wall.position.y=440;scene.add(wall);
let world=null,built=null,loots=[];
// De haven: loodsen van golfplaat, containers, het schip met zijn twee dekken, en kranen op de achtergrond.
const CONT=['#80503f','#4c6272','#5b6a55','#98804f','#767879','#6c484c','#4a6667'];
function haven(b,i,add,addM,q){const[x,z,w,d,h,y0,k]=b,V=(key,m,...v)=>addM('box',key,m,...v);
  if(k==='C'||k==='D'){for(let j=0;j<(k==='D'?2:1);j++){const K=CONT[Math.floor(q(3+j)*7)],y=j*118;V('ct'+K,boxMat(K),x,y+59,z,2*w-4,112,2*d-4);const E='#3c4043';for(const e of[3,115]){for(const g of[-1,1]){add('box',E,x,y+e,z+g*(d-2),2*w,6,4);add('box',E,x+g*(w-2),y+e,z,4,6,2*d)}}for(const e of[-1,1])for(const g of[-1,1])add('box',E,x+e*(w-3),y+59,z+g*(d-3),6,118,6);
    // deuren met stangen aan de korte kant
    const a=w>d;for(const g of[-26,-12,12,26])for(const e of[-1,1])addM('tube','p#9a9c98',pijp('#9a9c98'),x+(a?e*(w+1):g),y+59,z+(a?g:e*(d+1)),1.3,100,1.3)}return 1}
  if(k==='~'){if(h<60&&z<-900)for(let v=-w+20;v<w;v+=40)addM('tube','p#c9a23a',pijp('#c9a23a'),x+v,24,z+d-8,2,48,2),V('rl',golfMat('#c9a23a'),x+v,46,z+d-8,40,3,3);return 1}
  if(k==='u'){V('ct#98804f',boxMat('#98804f'),x,y0+28,z,66,54,66);for(const g of[-1,1]){add('box','#3c4043',x,y0+53,z+g*33,68,5,4);add('box','#3c4043',x+g*33,y0+53,z,4,5,68)}return 1}
  if(k==='P'){if(z<-500){V('romp',golfMat(h>CRATE?'#8f9490':'#6b4239'),x,h/2-2,z,2*w,h-4,2*d);V('dek',deckMat('#767a72'),x,h-1,z,2*w,2.4,2*d);add('box','#d6d2c6',x,h-6,z+d,2*w,5,3)}else{V('kade',betonMat('#a39a8b'),x,h/2,z,2*w,h-2,2*d);V('dek2',betonMat('#b3aa9a'),x,h-.6,z,2*w+4,2.4,2*d+4);for(let v=-w+10;v<w;v+=20)add('box',Math.round(v/20)%2?'#c9a23a':'#2c2c2a',x+v,h-7,z-d-1,20,9,3)}return 1}
  if(k==='T'){V('dak',golfMat('#7d8482'),x,(h+y0)/2,z,2*w+8,h-y0,2*d+8);for(let v=-w+40;v<w;v+=80)add('box','#4a5052',x+v,y0-5,z,8,10,2*d);for(const v of[-w*.5,w*.5])add('disc','#33383a',x+v,y0-14,z,12,6,12),addM('disc','lg',glowM[6],x+v,y0-18,z,9,2,9);return 1}
  if(k==='#'){const ship=z<-700&&Math.abs(x)<400,K=ship?'#d3d0c6':['#6f7a7c','#8a6f58','#77806f','#8b8d89'][Math.floor(q(1)*4)];V('ld'+K,golfMat(K),x,h/2,z,2*w,h,2*d);V('pl',betonMat('#8f887b'),x,14,z,2*w+4,28,2*d+4);V('rand',golfMat('#4a5052'),x,h+3,z,2*w+8,8,2*d+8);
    if(ship){for(const e of[150,205])for(let v=-w+24;v<w;v+=32)add('box','#27414d',x+v,e,z+d+1,22,26,3);V('ld'+K,golfMat(K),x,h+40,z-10,2*w-60,76,2*d-50);add('box','#27414d',x,h+52,z+d-34,2*w-76,24,3);V('sch',golfMat('#80503f'),x+30,h+110,z-20,46,80,46);addM('tube','p#4a5052',pijp('#4a5052'),x-40,h+130,z,2.5,110,2.5)}
    else for(const[a,c,l]of[[1,0,d],[-1,0,d],[0,1,w],[0,-1,w]]){const X=x+a*(w+1.5),Z=z+c*(d+1.5),t=TOWN[Math.floor((Z+c*30)/CELL+12.5)]?.[Math.floor((X+a*30)/CELL+15)];if(!t||'#T~'.includes(t)||l<70)continue;
      // roldeur met lamp
      V('rol',golfMat('#59615f'),X,55,Z,a?4:76,110,a?76:4);V('rolr',golfMat('#c9a23a'),X,113,Z,a?6:86,7,a?86:6);add('box','#33383a',X+a*8,136,Z+c*8,a?18:14,5,a?14:18);addM('box','lg',glowM[6],X+a*11,132.5,Z+c*11,10,2,10)}return 1}
  return 0}
function havenDecor(add,addM,rn){const V=(key,m,...v)=>addM('box',key,m,...v);
  // romp van het schip loopt door achter de reling, met lading aan dek
  V('romp2',golfMat('#6b4239'),0,30,-1010,1620,60,180);V('dek',deckMat('#767a72'),0,61,-1010,1620,3,180);V('rompw',golfMat('#d6d2c6'),0,58,-1101,1630,10,4);
  for(let c=-9;c<10;c++)for(let j=0;j<2;j++){const n=1+Math.floor(rn()*3);if(Math.abs(c)<2)continue;for(let y=0;y<n;y++){const K=CONT[Math.floor(rn()*7)];V('ct'+K,boxMat(K),c*82,62+59+y*118,-1000-j*82,78,116,78)}}
  // boeg en achtersteven
  for(const e of[-1,1])for(let j=0;j<6;j++)V('romp2',golfMat('#6b4239'),e*(820+j*24),34+j*3,-1010,26,68+j*6,180-j*28);
  // havenkranen aan de overkant
  for(const[X,Z,K]of[[-900,-1500,'#9a5140'],[250,-1620,'#3a5f7d'],[1150,-1480,'#9a5140']]){for(const a of[-1,1])for(const g of[-1,1])V('kr'+K,betonMat(K),X+a*80,210,Z+g*60,16,420,16);for(const y of[130,300,420])for(const g of[-1,1]){V('kr'+K,betonMat(K),X,y,Z+g*60,176,12,12);V('kr'+K,betonMat(K),X+g*80,y,Z,12,12,120)}
    V('kr'+K,betonMat(K),X,440,Z+150,34,22,720);V('kr'+K,betonMat(K),X,560,Z,18,240,18);V('krc',golfMat('#d3d0c6'),X,412,Z+120,44,44,50);for(const g of[130,300,470])addM('tube','p#33383a',pijp('#33383a'),X,380,Z+g,1.5,110,1.5);V('ct'+CONT[3],boxMat(CONT[3]),X,310,Z+300,78,40,150)}
  V('kade2',betonMat('#8f887b'),0,8,-1760,3600,16,260)}
function build(){
  built=M;paint();if(world){scene.remove(world);world.traverse(o=>o.isInstancedMesh&&o.dispose())}for(const l of loots)scene.remove(l.g);
  let s=M.seed+99;const rn=()=>(s=(s*16807+11)%2147483647)/2147483647;
  world=new T.Group();const Q={},addM=(g,key,m,...v)=>(Q[g+key]??={g,m,v:[]}).v.push(v),add=(g,k,...v)=>g==='box'?WOOD.has(k)?addM(g,'h'+k,woodMat(k),...v):addM(g,'v'+k,paintMat(k),...v):g==='tube'||g==='disc'?addM(g,'z'+k,stoneMat(k),...v):addM(g,k,mat(tone(k)),...v),rough=(g,k,...v)=>addM(g,k+'f',mat(k,true),...v);
  const hs=(c,r,n=0)=>{let h=Math.imul(c*73+r*151+n*37+11,0x2c1b3c6d);h^=h>>>13;h=Math.imul(h,0x297a2d39);return((h^h>>>16)>>>0)/4294967296},SANDS=['#cdbb9d','#bfa684','#d3c9b4','#b8a08a','#c4b8a4'],TRIM=['#8a5f33','#7a5232','#a5743d'],SHUT=TC>30?['#3a6c8c','#417c77','#b5754f','#c09b4a']:['#3d7377','#41688c','#567a52','#94503f'],
    // elke route zijn eigen gevels: wit en zachtblauw aan de boulevard, oker en terracotta op de markt, dieper van kleur bij de bazaar
    ZON=z=>z<-700?0:z>380?2:1,GEV=[['#ece6da','#e4e2da','#e9dcc3','#bccfd6'],['#dcb780','#e6d9c0','#d6b08f','#d9c2ae','#bccab4'],['#a9bdc4','#cdb594','#d8be93','#cdb3a2']],GEVS=new Set([...SANDS,...GEV.flat()]);
  const crate=(x,z,y0,c=68)=>{const y=y0+CRATE/2;add('box','#b9874c',x,y,z,c-6,CRATE-6,c-6);for(const i of[-1,1]){for(const j of[-1,1]){add('box','#8a5f33',x+i*(c/2-4),y,z+j*(c/2-4),9,CRATE,9);add('box','#8a5f33',x,y0+(i<0?5:CRATE-5),z+j*(c/2-3),c-12,9,7);add('box','#8a5f33',x+j*(c/2-3),y0+(i<0?5:CRATE-5),z,7,9,c-12)}add('box','#a5743d',x+i*(c/2-2),y,z,3.4,CRATE-14,9);add('box','#a5743d',x,y,z+i*(c/2-2),9,CRATE-14,3.4)}for(let i=-1;i<2;i++)add('box','#c69558',x+i*19,y0+CRATE-2.4,z,16,3,c-16)};
  const wbox=(k,...v)=>{const st=k===SANDS[1]?1:0;addM('box','w'+k+st,wallMat(k[0]==='#'&&!GEVS.has(k)&&!'#49b46a#f0b429#e07a4a'.includes(k)?tone(k):k,st),...v)};
  M.box.forEach((b,i)=>{const[x,z,w,d,h,b0,k]=b,c=Math.round(x/40),e=Math.round(z/40),q=n=>hs(c,e,n);
    if(M.hv&&haven(b,i,add,addM,q))return;
    if(k==='#'){const kust=TC>30,zo=ZON(z),G0=GEV[zo],K=kust?G0[Math.floor(q(1)*G0.length)]:SANDS[Math.floor(q(1)*5)],tr=kust?zo?TRIM[Math.floor(q(2)*3)]:'#efe7d6':TRIM[Math.floor(q(2)*3)];wbox(K,x,h/2,z,2*w,h,2*d);
      if(kust&&q(3)<[.25,.8,.6][zo]){const v=d>w,a=v?d:w,e=v?w:d,H=Math.min(46,e*.62+8);add('roof','#a8674a',x,h+1,z,2*a+14,H,2*e+18,v?Math.PI/2:0);add('box','#85503a',x,h+H,z,v?9:2*a+15,6,v?2*a+15:9);add('box','#efe7d6',x,h-6,z,2*w+7,9,2*d+7);return}add('box',tr,x,h+3,z,2*w+9,9,2*d+9);add('box','#8a7a63',x,5,z,2*w+5,10,2*d+7);
      wbox(K,x,h+16,z-d+5,2*w,20,10);wbox(K,x,h+16,z+d-5,2*w,20,10);wbox(K,x-w+5,h+16,z,10,20,2*d);wbox(K,x+w-5,h+16,z,10,20,2*d);
      if(w>75&&d>75&&q(3)<.6){const R=Math.min(w,d)*.62;add('tube','#f3e6c8',x,h+18,z,R*1.04,30,R*1.04);add('ball',kust?'#3a6c8c':q(4)<.5?'#3a9aa6':'#f6eedb',x,h+30,z,R,R*.85,R);add('ball','#f0b93a',x,h+36+R*.85,z,6,10,6)}
      else if(q(5)<.5){add('tube','#a8623c',x+w*.3,h+34,z-d*.2,16,46,16);add('tube','#8a4d2c',x+w*.3,h+58,z-d*.2,18,5,18)}else if(q(6)<.7){wbox(SANDS[Math.floor(q(7)*5)],x-w*.25,h+34,z,Math.min(70,w),62,Math.min(70,d));add('box',tr,x-w*.25,h+66,z,Math.min(70,w)+8,6,Math.min(70,d)+8)}}
    else if(k==='~'){/* balustrade met lantaarns, daarachter het strand */add('box','#efe7d6',x,6,z+d-12,2*w,12,24);add('box','#efe7d6',x,43,z+d-12,2*w,7,22);for(let v=-w+10;v<w;v+=20)add('tube','#efe7d6',x+v,26,z+d-12,4,30,4);for(let v=-w+40;v<w;v+=320){add('tube','#4a4038',x+v,92,z+d-12,3,100,3);add('ball','#ffd98a',x+v,148,z+d-12,9,11,9)}}
    else if(k==='P'){wbox('#e2c795',x,h/2,z,2*w,h,2*d);add('box','#c49a63',x,h-2,z,2*w+5,5,2*d+5);addM('box','podium',podM,x,h+.4,z,2*w-10,1.2,2*d-10)}
    else if(k==='T'){wbox('#b8a08a',x,(h+b0)/2,z,2*w,h-b0,2*d);add('box','#6a5340',x,b0+1,z,2*w-1,3,2*d-1);add('box','#a87646',x,h+2,z,2*w+6,6,2*d+6);for(let v=-d+30;v<d;v+=60)add('box','#7a5232',x,b0-4,z+v,2*w,8,10);for(let v=-d+90;v<d;v+=150)add('ball','#ffd98a',x,b0-16,z+v,7,8,7),addM('ball','lg',glowM[6],x,b0-16,z+v,8,9,8)}
    else if(k==='W'){wbox('#e07a4a',x,h/2,z,2*w,h,2*d);add('box','#fff6df',x,h-7,z,2*w+4,10,2*d+4);add('box','#fff6df',x,h*.5,z,2*w+2,8,2*d+2)}
    else if(k==='H'){const v=d>w;for(let j=0;j<4;j++)add('box',j%2?'#fff6df':'#d9402c',x+(v?0:(j-1.5)*20),95,z+(v?(j-1.5)*20:0),v?2*w:20,66,v?20:2*d);for(const g of[-1,1])add('tube','#6e4a2c',x+(v?0:g*38),64,z+(v?g*38:0),4,128,4)}
    else if(b[7]){wbox(b[7]==='S'?'#49b46a':'#f0b429',x,(h+b0)/2,z,26,h-b0,2*d);add('box','#fff6df',x,b0+2,z,31,6,2*d);for(let j=0;j<4;j++)for(let g=0;g<2;g++)add('box',(j+g)%2?'#2b2b33':'#ffffff',x+(g-.5)*16,1.2,z+(j-1.5)*20,16,1.6,20)}
    else if(k==='A'){const v=d>w;wbox('#e9cd97',x,(h+b0)/2,z,v?26:2*w,h-b0,v?2*d:26);add('box','#b98a55',x,b0+2,z,v?31:2*w,6,v?2*d:31);add('box','#b98a55',x,h+3,z,v?34:2*w,8,v?2*d:34)}
    else if(k==='o')crate(x,z,0);else if(k==='O'){crate(x,z,0);crate(x,z,CRATE)}
    else if(k==='b')[[-13,-11,'#c4553f'],[13,-9,'#3f7f8c'],[0,13,'#d79a3c']].forEach(([a,g,K],j)=>{const K2=j===i%3?'#8a5f33':K;add('tube',K2,x+a,24,z+g,13,48,13);for(const y of[8,24,40])add('tube','#4a4038',x+a,y,z+g,13.6,3,13.6);add('tube','#2f2a26',x+a,48.4,z+g,11.4,1.4,11.4)});
    else if(k==='-'||k==='|'){wbox('#e0c491',x,20,z,2*w,40,2*d);add('box','#b98a55',x,42,z,2*w+5,8,2*d+5)}
    else if(k==='m'){add('box','#8a5f33',x,20,z,2*w,40,2*d);add('box','#c69558',x,42,z,2*w+8,4,2*d+8);const K=SHUT[i%4];for(const a of[-1,1])for(const g of[-1,1])add('tube','#6e4a2c',x+a*w,64,z+g*(d+6),2.4,128,2.4);for(let j=0;j<6;j++)add('box',j%2?'#fbf3df':K,x-w-6+(j+.5)*(2*w+12)/6,130,z,(2*w+12)/6,5,2*d+34);for(const g of[-1,1])for(let j=0;j<6;j++)add('box',j%2?'#fbf3df':K,x-w-6+(j+.5)*(2*w+12)/6,122,z+g*(d+17),(2*w+12)/6-1,14,2);
      for(let j=0;j<12;j++)add('ball',['#e2604a','#f4b63a','#7cb342'][Math.floor(j/4)],x-w+9+(j%6)*13,49,z-7+Math.floor(j/6)*14,6.4,6.4,6.4)}
    else if(k==='f'){add('disc','#cdb78f',x,14,z,38,28,38);add('disc','#e6d3ac',x,29,z,41,5,41);add('disc','#49b4c9',x,31.8,z,33,1.4,33);add('tube','#d9c49a',x,48,z,6,40,6);add('disc','#e6d3ac',x,66,z,17,5,17);add('disc','#7fd4e3',x,69,z,13,1.5,13);add('ball','#f0b93a',x,78,z,6,8,6)}});
  for(const[x,z,a,b,y0=0]of M.ramp)for(let i=0;i<7;i++){const h=(i+1)*CRATE/7;if(M.hv){addM('box','dek1',deckMat('#6d7069'),x+a*(i-3)*CELL/7,y0+h-2,z+b*(i-3)*CELL/7,a?CELL/7+.3:78,4,b?CELL/7+.3:78);if(i===3)for(const g of[-1,1]){const o=new T.Vector3(a?0:g*39,0,a?g*39:0);for(const e of[-1,1])addM('tube','p#c9a23a',pijp('#c9a23a'),x+o.x+a*e*36,y0+(e>0?CRATE:0)+18,z+o.z+b*e*36,1.5,36,1.5);/* leuning loopt schuin mee */addM('box','p#c9a23a',pijp('#c9a23a'),x+o.x,y0+CRATE/2+36,z+o.z,hyp(CELL,CRATE)*.96,3.4,3.4,Math.atan2(-b,a),Math.atan2(CRATE,CELL))}continue}wbox('#ddc08b',x+a*(i-3)*CELL/7,h/2-1,z+b*(i-3)*CELL/7,a?CELL/7+.3:78,h,b?CELL/7+.3:78);add('box','#f0dcae',x+a*((i-3)*CELL/7-4.5),h-1.5,z+b*((i-3)*CELL/7-4.5),a?3:79,3.2,b?3:79)}
  // gevels: ramen, deuren, lantaarns en balken aan de straatkant
  if(!M.hv)for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){if(TOWN[r][c]!=='#')continue;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=TOWN[r+dz]?.[c+dx];if(!n||n==='#')continue;
      const X=tx0(c)+dx*41,Z=ty0(r)+dz*41,v=hs(c*2+dx,r*2+dz,5),bx=(k,o,y,w,h,t)=>add('box',k,X+dz*o,y,Z+dx*o,dx?t:w,h,dx?w:t),K=SHUT[Math.floor(hs(c,r,8)*4)];
      if(n==='T'&&v<.17){/* bazaar: kleden aan de muur */bx(K,0,88,46,74,3);bx('#efe7d6',0,88,34,60,4);bx('#6c4451',0,88,26,50,5);bx('#c09b4a',0,88,10,26,6)}if(n==='T'||n==='A')continue;
      if(TC>30&&r>5&&r<20&&hs(c*3+dx,r*3+dz,31)<.3&&!'OmP'.includes(n))for(let i=-2;i<3;i++){/* gestreepte luifel */const Q=i%2?'#efe7d6':K;bx(Q,i*15,146,15,4,40);add('box',Q,X+dz*i*15+dx*20,140,Z+dx*i*15+dz*20,dx?2:15,11,dx?15:2)}
      if(v<.3){bx('#fbf3df',0,112,38,48,6);bx('#4f7f96',0,112,29,39,8);bx('#fbf3df',0,112,3,39,9);bx('#fbf3df',0,112,29,3,9);bx(K,-25,112,13,44,8);bx(K,25,112,13,44,8);bx('#b98a55',0,86,46,5,14);if(v<.06)for(let i=-1;i<2;i++)add('ball',['#e2604a','#f4c244','#e98bb0'][i+1],X+dz*i*13+dx*6,93,Z+dx*i*13+dz*6,6,6,6)}
      else if(v<.4&&!'oOmPc'.includes(n)){bx('#8a5f33',0,46,58,92,7);bx(K,0,43,46,84,10);bx('#2b2320',0,43,2,84,11);add('ball','#f0b93a',X+dz*6+dx*6,42,Z+dx*6+dz*6,2.4,2.4,2.4);bx('#b98a55',0,96,70,8,16)}
      else if(v<.47){bx('#4a4038',0,164,4,4,20);add('ball','#ffd98a',X+dx*13,156,Z+dz*13,7,9,7);addM('ball','lg',glowM[6],X+dx*13,156,Z+dz*13,8,10,8)}
      else if(v<.5){bx(K,0,104,34,62,3);bx('#fbf3df',0,104,18,18,4);bx('#6e4a2c',0,137,42,4,8)}
      if(hs(c,r,9)<.13)for(let i=-1;i<2;i++)add('box','#7a5232',X+dz*i*24+dx*7,158,Z+dx*i*24+dz*7,dx?18:8,8,dx?8:18)}}
  if(TC>30&&!M.hv){
    // vlaggetjes over de straten rond de markt
    for(let r=7;r<20;r+=4)for(let c=1;c<TC-1;c++){if(TOWN[r][c-1]!=='#'||TOWN[r][c]==='#')continue;let n=0;while(TOWN[r][c+n]&&TOWN[r][c+n]!=='#')n++;if(n<2||n>9)continue;const a=tx0(c)-40,L=n*80,z=ty0(r),N=n*4;for(let i=0;i<N;i++){const u=(i+.5)/N,y=176-Math.sin(u*Math.PI)*16;add('box','#4a4038',a+u*L,y,z,L/N+1,1.5,1.5);add('box',['#b5754f','#efe7d6','#3a6c8c','#c09b4a','#417c77'][i%5],a+u*L,y-8,z,11,15,1)}}
    // bazaar: doeken onder het dak en gekleurde lampjes
    for(let r=20;r<TR;r++)for(let c=0;c<TC;c++){if(TOWN[r][c]!=='T')continue;const v=hs(c,r,41),x=tx0(c),z=ty0(r);if(v<.34){const Q=['#b5754f','#417c77','#6c4451','#c09b4a'][Math.floor(v*11.7)];for(let i=-2;i<3;i++)add('box',i%2?'#efe7d6':Q,x+i*15,142-Math.abs(i)*-2,z,15,2,74)}else if(v<.6){const Q=['#c09b4a','#b5754f','#417c77'][Math.floor((v-.34)*11.5)];add('tube','#4a4038',x,147,z,1,8,1);add('ball',Q,x,139,z,7,8,7);addM('ball','lg',glowM[6],x,131,z,3.5,3.5,3.5)}}}
  M.rock.forEach((o,i)=>{rough('rock',i%2?'#a6a79b':'#94998f',o[0],o[2]*.28,o[1],o[2]*1.08,o[2]*.76,o[2]*1.08,i);rough('rock','#8a9087',o[0]+o[2]*.95,3,o[1]+o[2]*.5,o[2]*.3,o[2]*.22,o[2]*.3,i*2);add('blob','#7ea64a',o[0]-o[2]*.2,o[2]*.93,o[1],o[2]*.5,o[2]*.09,o[2]*.45,i)});
  M.tree.forEach((o,i)=>{const r=o[3],far=!!o[4];
    if(far){for(let j=0;j<7;j++)add('ring',j%2?'#b08a5c':'#a27c50',o[0]+j*j*.55,14+j*27,o[1],10.5-j*.55,28,10.5-j*.55);const x=o[0]+27,h=205;for(let j=0;j<9;j++)addM('leaf',j%2?'a':'b',j%2?leafM:leafM2,x,h,o[1],r*1.75,r*1.35,r*1.75,j*.7+i);for(let j=0;j<3;j++)add('ball','#6e4a2c',x+Math.cos(j*2.1)*9,h-8,o[1]+Math.sin(j*2.1)*9,7,7,7)}
    else if(i%3===0){add('trunk','#74503a',o[0],50,o[1],15,100,15);['#2f6f43','#37804a','#429254','#4ea55e'].forEach((k,j)=>addM('cone',k+'f',leafMat(k,true),o[0],95+j*42,o[1],r*(1.02-j*.21),78-j*6,r*(1.02-j*.21),j+i))}
    else{const k=i%3===1?['#5aa83c','#74bf48','#96d65a']:['#7aae3a','#97c647','#bbdc5e'];add('trunk','#7a5539',o[0],75,o[1],16,150,16);for(const[a,h,b,w,v,c,j]of[[0,162,0,1.02,.7,0,0],[-.38,184,.32,.72,.56,1,1],[.47,180,-.27,.68,.52,1,2],[0,212,-.05,.66,.5,2,3]]){addM('blob','ka',leafMat('#5a9a3e'),o[0]+a*r,h,o[1]+b*r,r*w*.84,r*v*.84,r*w*.84,i+j);addM(j%2?'fluff2':'fluff',k[c],fluffMat(k[c]),o[0]+a*r,h,o[1]+b*r,r*w,r*v,r*w,i*1.7+j)}}});
  M.bush.forEach((o,i)=>{const r=o[2],k=i%2?['#58a83e','#7cc64f']:['#6fae3c','#98cb52'];for(const[a,b,c,h]of[[-.38,-.3,.66,72],[.42,.05,.62,62],[-.1,.45,.62,78],[.1,-.45,.5,56]]){addM('blob','kb',leafMat('#569639'),o[0]+a*r,h*.4,o[1]+b*r,r*c*.86,h*.5,r*c*.86,i+a);addM('fluff',k[0],fluffMat(k[0]),o[0]+a*r,h*.42,o[1]+b*r,r*c,h*.6,r*c,i+a*4)}addM('fluff2',k[1],fluffMat(k[1]),o[0],58,o[1],r*.58,30,r*.58,i);for(let j=0;j<4;j++)add('ball',i%2?'#e98bb0':'#fff3d8',o[0]+Math.cos(j*1.7+i)*r*.6,66-j*6,o[1]+Math.sin(j*1.7+i)*r*.6,4,4,4)});
  if(M.hv)havenDecor(add,addM,rn);water.visible=M.zee;
  // gras en bloemen, alleen voor het oog
  for(let i=0;i<(HIGH?900:500);i++){const a=rn()*TAU,d=Math.sqrt(rn())*1500*EIL,x=Math.cos(a)*d,z=Math.sin(a)*d,f=1+rn()*1.1;if(Math.abs(x)<TC*40+50&&Math.abs(z)<TR*40+50&&cellAt(x,z)!=='g'||M.hv&&z<-900)continue;addM('tuft','g'+i%3,grassM[i%3],x,0,z,f,f,f,a*9);if(i%23===0)add('ball',['#fff6df','#f2c744','#e27fa4'][i%3],x+5,9,z,2.8,2.4,2.8)}
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),P=new T.Vector3(),V=new T.Vector3();
  // Zuinig tekenen: alle kleuren van dezelfde stof gaan in een keer, en kleine bolletjes en dunne stangen krijgen minder vlakken.
  const QQ={};for(const e of Object.values(Q)){const s=soortM.get(e.m);for(const v of e.v){const klein=!HIGH&&(e.g==='ball'&&Math.max(v[3],v[4],v[5])<12?'kbal':e.g==='tube'&&v[3]<6?'buis':0),g=klein||e.g,k=g+(s?s[0]:e.m.uuid),o=QQ[k]??={g,m:s?s[1]():e.m,v:[],c:s?[]:null};o.v.push(v);o.c?.push(e.m.color)}}
  for(const e of Object.values(QQ)){const I=new T.InstancedMesh(GEO[e.g],e.m,e.v.length);if(e.c)e.c.forEach((c,i)=>I.setColorAt(i,c));e.v.forEach(([x,y,z,a,b,c,r=0,hel=0],i)=>I.setMatrixAt(i,m.compose(P.set(x,y,z),hel?q.setFromAxisAngle(up,r).multiply(new T.Quaternion().setFromAxisAngle(V.set(0,0,1),hel)):q.setFromAxisAngle(up,r),V.set(a,b,c))));I.castShadow=SHAD&&e.g!=='tuft'&&e.g!=='kbal'&&!e.g.startsWith('fluff');I.receiveShadow=SHAD&&!e.g.startsWith('fluff');I.frustumCulled=false;world.add(I)}
  scene.add(world);{/* ook wat pas later in beeld komt alvast klaarzetten, anders hapert het bij de eerste treffer */const w=[hitM,lit(heroV),lit(metalV)].map(m=>{const o=new T.Mesh(GEO.ball,m);o.castShadow=o.receiveShadow=true;scene.add(o);return o});post?.aim();gl.compile(scene,camera);gl.setRenderTarget(null);scene.remove(...w)}loots=M.loot.map(l=>{const g=new T.Group();g.position.set(l[0],l[2]||0,l[1]);scene.add(g);return{g,k:''}});
}
// Veer: waarde v met snelheid sv loopt naar doel; een lage demping veert na.
const spring=(o,k,to,st,da,dt)=>{const v='_'+k,n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){o[v]=(o[v]||0)+((to-(o[k]||0))*st-(o[v]||0)*da)*h;o[k]=(o[k]||0)+o[v]*h}return o[k]};
const soft=(o,k,to,sp,dt)=>o[k]=mix(o[k]??to,to,1-Math.exp(-sp*dt));
// Lichaam in beweging: benen volgen de looprichting, romp en wapen volgen het mikken, en alles heeft gewicht.
function moveDoll(o,p,id,t,dt,sp,turn){
  const fl=floor(p),airN=p.h>fl+5,run=Math.min(1,sp/210),A=o.aim,cr=Math.cos(o.r),sr=Math.sin(o.r),h=Math.min(dt,.05)||.016;
  // versnelling en draaisnelheid geven het overhellen
  const ax=(p.vx-(o.vx??p.vx))/h,ay=(p.vy-(o.vy??p.vy))/h;o.vx=p.vx;o.vy=p.vy;
  const fw=spring(o,'lf',clamp((ax*cr+ay*sr)/5200,-1,1)*.3,170,15,dt),sd=spring(o,'ls',clamp((-ax*sr+ay*cr)/5200,-1,1)*.3,170,15,dt);
  const tw=spring(o,'tw',clamp(turn/h*.035,-.32,.32),210,17,dt);
  const gnd=soft(o,'gr',airN?0:1,airN?16:22,dt),C0=soft(o,'cr',p.cr?1:0,14,dt),Z=soft(o,'sl',p.sl>0?1:0,16,dt),fast=soft(o,'fs',sp>240&&!p.sl?1:0,9,dt);
  // landing: inzakken en terugveren
  const y=p.rh??p.h,vy=((o.py??y)-y)/h;o.py=y;if(airN)o.dv=mix(o.dv||0,vy,.35);else if(o.was){o._ld=(o._ld||0)+clamp((o.dv||0)/60,0,9);o.dv=0}o.was=airN;const ld=clamp(spring(o,'ld',0,190,17,dt),-.12,.9),C=Math.min(1,C0+Math.max(0,ld)*.75);
  // heupen draaien naar de looprichting, bij achteruit lopen omgekeerd
  let m=sp>25?wrap(Math.atan2(p.vy,p.vx)-o.r):0;if(Math.abs(m)>(o.bk?1.45:1.85)){o.bk=1;m=wrap(m-Math.PI)}else o.bk=0;const dir=o.bk?-1:1,hip=soft(o,'hy',clamp(m,-1.25,1.25)*(1-Z),14,dt);
  o.ph+=dir*dt*(sp*.034+3.6*Math.min(1,sp/90));const S=Math.sin(o.ph),K0=Math.cos(o.ph)*dir,str=run*(.56+.2*fast)*(1-C*.25)*(o.bk?.75:1);
  const leg=(l,q,s,side)=>{const sw=Math.max(0,s),st=Math.max(0,-s);
    let a=q*str+(.17+.08*fast)*run+sw*sw*.22*run,k=-(.1+.14*run)-sw*(1.2+.55*fast)*run*(.75-.35*q)-st*.1*run,f=0;
    // stilstaan: voet voor de ander, klaar om te bewegen
    a+=(1-run)*(side<0?.2:-.16)*(.45+.55*A);k-=(1-run)*.1;
    a=mix(a,a*.6+.95,C);k=mix(k,k*.55-1.72,C);
    // lucht: knieën op bij omhoog, benen strekken voor de landing
    const up=clamp((p.vh||0)/300,-1,1)*.5+.5;a=mix(side<0?.18+.95*up:-.22-.12*up,a,gnd);k=mix(side<0?-.35-1.05*up:-.45-.5*up,k,gnd);
    f=-(a+k)*mix(.9,.45,sw*run)-Math.max(0,-q)*.35*run*st;f=mix(-.55,f,gnd);
    if(side<0){a=mix(a,1.42,Z);k=mix(k,-.08,Z);f=mix(f,.1,Z)}else{a=mix(a,1.02,Z);k=mix(k,-1.5,Z);f=mix(f,.3,Z)}
    const e=soft(o,'mt',p.mt>0?1:0,22,side<0?dt:0);if(side<0&&e>.02){a=mix(a,1.5,e);k=mix(k,-1.7,e)}
    l.h.rotation.set(side*(.05+.07*(1-run)),0,a);l.kn.rotation.z=k;l.an.rotation.z=clamp(f,-.75,.75);return 17*Math.cos(a)+20.3*Math.cos(a+k)};
  const y1=leg(o.l1,S,K0,-1),y2=leg(o.l2,-S,-K0,1),hop=run*(1-C)*Math.abs(S)*(2+3.5*fast);
  // heuphoogte volgt uit het langste been: zo staat de voet echt op de grond
  const H=mix(mix(37,Math.max(y1,y2)+hop,gnd),14,Z),br=Math.sin(t*1.9+(o.seed??=Math.random()*6))*.5*(1-run);
  o.hp.position.y=H;o.hp.rotation.set(0,-hip-S*.2*run,0);
  o.g.position.set(p.x,y,p.y);o.g.rotation.set(-sd*(1-.5*A)*(1-Z),-o.r,-fw*(1-.6*A)*(1-Z));
  const ki=p.cd>GUN[p.w].r-.05&&p.seen>.5?1:0,rl=p.rl>0;if(ki&&!o.k0)o.k=1;o.k0=ki;if(p.kn>0&&!o.kn0)o.k=.6;o.kn0=p.kn>0;o.k=(o.k||0)*Math.exp(-(p.w>1?9:20)*dt);const K=o.k;
  if((p.nc||0)>(o.nc||0)+.2)o.th=1;o.nc=p.nc||0;o.th=Math.max(0,(o.th||0)-dt*2.6);o.sw=Math.max(0,(o.sw||0)-dt*4);
  const hi=p.hitT>0?p.hitT*1.8:0,kn=p.kn>0?Math.sin(Math.min(1,p.kn/.22)*Math.PI):0,thr=o.th>0?Math.sin((1-o.th)*Math.PI):0,e=o.mt||0;
  const pitch=-(.12*run+.17*fast)*(1-A*.75)-C*.2*(1-Z)+Z*.4+K*[.05,.03,.14,.14][p.w]+hi-e*.35-(1-gnd)*.07+Math.max(0,ld)*-.18;
  o.b.position.set(mix(0,-2,Z),H-1+br,0);o.b.rotation.set(Math.cos(o.ph)*.045*run*(1-A*.7),S*(.2+.12*fast)*run*(1-A)-hip*.22*(1-A)+tw-kn*.55+thr*.5*(o.th>.5?-1:1),pitch);
  // hoofd blijft rustig en kijkt waar je mikt
  o.head.position.x=1-hi*12;o.head.rotation.set(-o.b.rotation.x*.9,-o.b.rotation.y*.75+tw*.8,-pitch*.72+A*p.b*.6-.02);
  // wapen: bij rennen schuin voor de borst, bij mikken strak vooruit, met naslepen bij draaien
  const u=rl?clamp(1-p.rl/GUN[p.w].l,0,1):1,rk=rl?Math.min(1,u*7,(1-u)*7):0,sway=Math.sin(o.ph*2)*.8*run*(1-A),q=o.sw*o.sw;
  o.gm.position.set(mix(10,p.w?15:21,A)-K*[5,3.5,9,9][p.w]+kn*20,mix(11,20,A)+sway-rk*2-q*12-Math.max(0,ld)*3+e*4,mix(6,7,A)+S*1.8*run*(1-A));
  o.gm.rotation.set(rk*.5,mix(.8+.15*fast,0,A)+tw*-.5,mix(.34+.1*fast-run*.1,p.b-pitch*A,A)+K*[.22,.05,.3,.26][p.w]+rk*.38-q*1.1);o.gm.updateMatrix();
  // linkerhand: voorgrip, of herladen (magazijn eruit, naar de riem, nieuwe erin), of gooien
  const fo=o.gm.userData.fore;H1.set(-1,-5,1.5).applyMatrix4(o.gm.matrix);H2.set(fo,-3.5,-2).applyMatrix4(o.gm.matrix);
  if(rl){const grab=V1.set(9,-10,0).applyMatrix4(o.gm.matrix),w=u<.5?clamp((u-.22)/.18,0,1):clamp((.76-u)/.18,0,1),ww=w*w*(3-2*w);H2.lerp(grab,Math.min(1,rk*1.5)).lerp(V2.set(5,1,-13),ww)}
  if(e>.02)H2.lerp(V1.set(19,46,-9),e);if(o.th>0){const w=1-o.th;V1.set(w<.4?-12:26,w<.4?44:38-w*16,-15);H2.lerp(V1,Math.min(1,w*9,o.th*5))}
  reach(o.a2,0,26,14,H1,1);reach(o.a1,0,26,-14,H2,-1)}
// wapens wijzen langs +x, greep in de oorsprong
const DARK='#2b3238',along=(k,x,y,z,r,l,m)=>{const o=mesh('tube',k,x,y,z,r,l,r,m||metal(k));o.rotation.z=Math.PI/2;return o};
const gunGeo={};function gunModel(w){const c=gunGeo[w]??=(()=>{const g=gunParts(w);return{g:fuse(g.children),u:g.userData}})(),g=new T.Group();g.add(solo(c.g,metalV));g.userData={...c.u};return g}
function gunParts(w){const g=new T.Group(),a=(...m)=>g.add(...m),b=(k,x,y,z,sx,sy,sz,t=0,r)=>{const o=round(k,x,y,z,sx,sy,sz,metal(k),r);o.rotation.z=t;a(o)},pipe=(k,x,y,r,l)=>a(along(k,x,y,0,r,l)),BK='#1d2328',ST='#4b5358',GD='#55544a';
  b(DARK,-1.5,-5.2,0,5.2,11.5,4.6,-.28,1.5);b(BK,4.6,-3.4,0,7,1.2,2);b(BK,7.6,-1.6,0,1.2,4,2);
  if(w===0){b(ST,8,2.4,0,23,5.4,5.2,0,1.4);b(DARK,7,-1.2,0,18,3.6,4.6);b(BK,19,-1,0,5,2.6,3.6);pipe(BK,20.5,2.6,1.5,3);for(let i=0;i<4;i++)b(BK,-1.6+i*1.7,2.6,0,.7,4,5.5,-.15,.2);b(GD,17.6,5.6,0,1.6,1.4,1.4);b(BK,-1.6,5.5,0,2,1.4,3.6);b('#3a4043',8,2.4,0,5,1.5,5.6)}
  if(w===1){b('#4a4f3f',6,2.2,0,21,7.6,6.2,0,1.7);b(DARK,7,-2,0,19,3,5);b(DARK,21,2,0,13,5.8,5.6,0,1.5);for(let i=0;i<4;i++)b(BK,16.6+i*3,2,0,1.3,3.4,6.2,0,.3);pipe(BK,31,2.4,1.7,11);pipe(ST,35.4,2.4,2.5,5);b(DARK,9,-8,0,6.2,11,4.4,.22);b(DARK,11.6,-15,0,6.2,7.5,4.4,.5);b(GD,8.2,-11.6,0,6.7,1.6,4.8,.3);
    b(BK,-8,2.2,0,11,3.4,3.6);b(DARK,-16,.4,0,7,10,5,0,1.6);b('#4a4f3f',-12,4,0,9,2.6,4.2);b(BK,7,6.8,0,20,1.6,3.4);b(ST,6,9.4,0,9,4.4,4.6,0,1.3);a(along('#3f6a78',10.8,9.5,0,1.6,.8,mat('#3f6a78')));b(BK,25.5,7,0,1.4,3.4,1.4)}
  if(w===2){pipe(ST,22,4.2,2.3,31);pipe(ST,22,-.2,2,27);pipe(BK,37,4.2,3,3);b('#5f3f27',20,-.4,0,13,6.6,7.4,0,2.2);for(let i=0;i<4;i++)b('#41291a',15.6+i*3,-.4,0,1,5,7.8,0,.3);b(ST,3.5,2.4,0,17,8.6,6.6,0,1.9);b(BK,5,3.4,2.2,7,3,2.6);b(GD,35.5,7.4,0,1.8,2,1.8);
    b('#5f3f27',-9,-.4,0,12,6.4,5.2,.2,1.8);b('#5f3f27',-17,-3,0,9,9.6,5.6,.14,2);b('#3a2415',-21.6,-3.6,0,2,9.4,5.8,.14);for(let i=0;i<4;i++)a(along('#8a3024',-1+i*3.2,1.8,-4.3,1.25,2.6))}
  if(w===3){b('#5c5442',4,1.4,0,25,7.6,6.4,0,1.9);b(DARK,22,1.4,0,13,5.4,5.4,0,1.5);pipe(BK,38,2.4,1.8,24);b(ST,51,2.4,0,8,5,5,0,1.5);b(BK,51,2.4,0,2,2.6,5.6);pipe(BK,6,10,2.7,18);pipe(BK,15.4,10,3.8,6);pipe(BK,-3.6,10,3.4,4.5);a(along('#3f6a78',18.6,10,0,3,.7,mat('#3f6a78')));b(ST,2,6.6,0,3,3.4,4);b(ST,10,6.6,0,3,3.4,4);
    b('#5c5442',-11,-.4,0,13,5.4,5,.1,1.7);b(DARK,-19,-2,0,6,11,5.6,.08,1.8);b(GD,-11,3.2,0,8,1.6,4);b(DARK,9,-6,0,7.4,8,4.6);for(const q of[-1,1])b(BK,24,-4,q*3,1.5,8,1.5,.3)}
  g.userData.tip={0:22,1:38,2:39,3:55}[w];g.userData.fore={0:3,1:20,2:20,3:20}[w];return g}
const RAR=['#c9d2d6','#59c93b','#3b9dff','#ffb02e'],glowM=RAR.concat('#ffffff','#6ed3f5','#ffcb45').map(k=>new T.MeshBasicMaterial({color:glow(k,2.6),transparent:true,opacity:.75})),beamM=RAR.concat('#ffffff','#6ed3f5','#ffcb45').map(k=>new T.MeshBasicMaterial({color:glow(k,2),transparent:true,opacity:.07,depthWrite:false}));
function lootModel(l,k){l.k=k;l.g.clear();if(k==='.')return;const s=new T.Group(),n=k==='h'?4:k==='c'?6:5;l.fix=k==='c';
  if(k==='c')s.add(mesh('box','#7b4a26',0,-17,0,30,20,46),mesh('box','#925a2e',0,-3,0,26,11,46),...[-1,1].flatMap(j=>[mesh('box','#f0b93a',0,-12,j*16,32,32,5,metal('#f0b93a'))]),mesh('box','#f0b93a',16,-8,0,3,10,10,metal('#f0b93a')),(()=>{const o=mesh('box','',0,-7.4,0,31,1.6,47,glowM[6]);o.castShadow=false;return o})());
  else
  if(k==='h')s.add(mesh('box','#f7f7f2',0,0,0,32,22,16),mesh('box','#d8452f',0,0,0,6,15,17.5),mesh('box','#d8452f',0,0,0,15,6,17.5),mesh('box','#8d9599',0,13,0,12,4,4));
  else if(k==='a')s.add(mesh('tube','#3aa7d8',0,0,0,9,24,9,metal('#3aa7d8')),mesh('tube','#e9f7fc',0,-13,0,10,4,10),mesh('tube','#e9f7fc',0,13,0,10,4,10),mesh('tube','#2b3238',0,17,0,5,5,5));
  l.s=s;const r=mesh('disc','',0,3,0,22,1.2,22,glowM[n]),b=mesh('disc','',0,60,0,15,118,15,beamM[n]);r.castShadow=b.castShadow=r.receiveShadow=b.receiveShadow=false;l.b=b;l.g.add(s,r,b)}
// spelers
const SKIN=['#d3a07c','#bd855b','#8f5f3f','#67432d'],HAIR=['#2f231b','#5a3d24','#8a6a3f','#1d1f21'];
const V1=new T.Vector3(),V2=new T.Vector3(),V3=new T.Vector3(),UP=new T.Vector3(0,1,0);
const span=(o,a,b,r)=>{V3.subVectors(b,a);const l=V3.length();o.position.addVectors(a,b).multiplyScalar(.5);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(UP,V3.multiplyScalar(1/(l||1)))};
const pop={};
// Mondingsvuur: een ster met een lange punt naar voren.
const FLASH=(()=>{const p=[],t=(a,b,c)=>p.push(...a,...b,...c);for(let i=0;i<5;i++){const a=i/5*TAU,b=.16,c=Math.cos(a),s=Math.sin(a),l=i%2?.8:1.15;t([0,-s*b,c*b],[0,s*b,-c*b],[.15,c*l,s*l])}for(let i=0;i<3;i++){const a=i/3*Math.PI,c=Math.cos(a)*.3,s=Math.sin(a)*.3;t([-.1,-c,-s],[-.1,c,s],[2.3,0,0])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g})(),
  flashM=new T.MeshBasicMaterial({color:glow('#ffc65e',9),side:T.DoubleSide,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}),lamp=HIGH?new T.PointLight('#ffb45a',0,420,1.6):null;if(lamp)scene.add(lamp);
function doll(id,i,w){
  let n=0;for(const ch of id+i.n)n=(n*31+ch.charCodeAt(0))>>>0;
  const ht=i.ht||0,g=new T.Group(),tk=i.tk===undefined?-1:i.tk?0:1,k=tk<0?COL[i.c]:['#2166c4','#c4281b'][tk],sk=SKIN[n%4],hr=HAIR[(n>>>3)%4],pants=tk<0?['#55584f','#665c49','#474e55'][(n>>>5)%3]:['#3c5573','#4a2f2b'][tk],b=new T.Group(),head=new T.Group(),hp=new T.Group(),P=(g,k,x,y,z,a,b,c,m)=>g==='box'?round(k,x,y,z,a,b,c,m||hero(k)):mesh(g,k,x,y,z,a,b,c,m||hero(k)),[VS,VL]=tk>=0?[['#c3c9cc','#dfe3e4'],['#1f1c1d','#37302f']][tk]:[['#2f3437','#474e50'],['#5a4f3c','#73664c'],['#3d4435','#565e48']][(n>>>9)%3],LT='#3a2e25',BU='#4b4c47',cl=(v,o)=>{o.userData.cl=v;return o},K=(...a)=>cl(1,P(...a)),Wb=(...a)=>cl(2,P(...a));g.rotation.order='YXZ';g.add(hp);
  const leg=s=>{const h=new T.Group(),kn=new T.Group(),an=new T.Group();h.position.set(0,0,s*6.6);h.add(K('ball',pants,-.6,-1,0,7.2,6.6,6.9),K('pill',pants,.2,-8.6,0,6.3,14,6.4),Wb('box',VS,1,-7,s*5.8,6,7.4,3.2),Wb('box',VL,1,-4.6,s*6.2,6.4,2.2,3.4));kn.position.y=-17;kn.add(K('pill',pants,-.3,-7.6,0,5.1,13,5.2),Wb('box',VS,4.3,.2,0,3.6,8,7.4),Wb('box',VL,5.2,.6,0,2.8,4.4,5),P('tube',LT,0,-13,0,6,6.5,6));
    an.position.y=-15;an.add(P('box',LT,2.4,-1,0,15.6,6,9.4),P('ball',LT,7.6,-1,0,6,3.9,5.1),P('box','#1f1a18',2.8,-4.3,0,18,2.4,10.2),P('box',BU,2.6,2,0,6.4,1.5,6));melt(h);melt(kn);melt(an);kn.add(an);h.add(kn);hp.add(h);return{h,kn,an}};
  const l1=leg(-1),l2=leg(1);b.position.y=36;
  // romp: brede schouders, smalle taille, vest met vakken
  b.add(K('chest',k,0,0,0,.82,1,1.12),K('ball',k,1,21,-5.4,8.2,6.6,7),K('ball',k,1,21,5.4,8.2,6.6,7),K('ball',k,-1,26,-11.4,5.8,5.8,5.8),K('ball',k,-1,26,11.4,5.8,5.8,5.8),P('tube',LT,0,1.6,0,8.8,4,11.2),P('box',BU,8.6,1.6,0,1.6,3.4,4.6),Wb('box',VL,6.8,.6,-7.8,4.4,7,5),Wb('box',VL,6.8,.6,7.8,4.4,7,5),Wb('box',VL,-6,0,8.8,6,8,4),
    Wb('box',VS,.8,15.5,0,18.4,16,20),Wb('box',VS,.4,25.4,-7.2,16.4,7,4.2),Wb('box',VS,.4,25.4,7.2,16.4,7,4.2),Wb('box',VL,10,22,0,1.6,4,13),...[-5.8,0,5.8].flatMap(z=>[Wb('box',VL,10.6,12.6,z,3.8,8.6,4.8),P('box','#1f2324',11.2,17.2,z,2,1.6,3.2)]),...[10,14,18].map(y=>P('box','#25292a',-1,y,0,17.6,.8,20.6)),P('box','#22272a',5,24.5,8.4,3,6.5,3),P('tube','#15181a',5,32,8.6,.45,10,.45));
  for(const s of[-1,1]){const o=Wb('box',VL,-1,28.6,s*12.6,9,3.2,7.4);o.rotation.x=s*.42;b.add(o)}
  b.add(Wb('box',VS,-12.6,16,0,8,20,17),Wb('box',VL,-17.4,11.6,0,4,9,12.5),Wb('box',VL,-17,20.4,0,3.4,6,12.5),P('box','#1d2122',-19.6,13.6,0,.8,.9,12),...[-5,5].map(z=>P('box','#1d2122',-16.9,16,z,1.2,19,1.3)));
  // hoofd: smal gezicht met wenkbrauwen, neus en kaak; sommigen dragen een baard of een sjaal
  const dk=(k,f)=>'#'+new T.Color(k).multiplyScalar(f).getHexString(),s2=dk(sk,.72),face=(n>>>12)%3;
  head.position.y=34.5;head.add(P('tube',sk,-.4,-3,0,5,10,5),P('ball',sk,0,12.4,0,9.6,11,8.6),P('ball',sk,2.2,5.4,0,7.3,6.4,6.5),P('box',sk,6.6,2.4,0,4.6,4,6),P('box',sk,8,13.9,0,3.6,2,10.4),P('box',sk,8,7.9,0,3,3,8.6));
  {const q=P('box',sk,10,8.9,0,2.8,5.4,2.2);q.rotation.z=.24;head.add(q,P('box',s2,10.6,6.8,0,1.6,1,2.6))}
  for(const s of[-1,1])head.add(P('ball',sk,-.4,9.8,s*8.7,2.2,3.1,1.1),P('box',s2,8.7,11.5,s*3.4,1.6,2.3,4),P('ball','#cfccc4',9.1,11.4,s*3.3,.9,.9,1.5),P('ball','#16181a',9.7,11.4,s*3.2,.6,.85,.75),P('box',hr,9.9,13.5,s*3.5,1,.9,4.2));
  head.add(P('ball',hr,-1.5,13.8,0,9.6,10.3,9.1),P('box',dk(sk,.55),9,4.6,0,.8,.7,3.6));
  if(face===0)head.add(P('ball',hr,2.5,4,0,7.3,5.4,6.8),P('box',dk(sk,.5),9.8,4.7,0,.6,.7,3));
  else if(face===1)head.add(Wb('ball','#33383a',2.7,4.6,0,8,6.8,7.4),Wb('tube','#33383a',-.2,-2.4,0,6.2,8,6.2),Wb('box','#33383a',8,7.2,0,5,3.4,7));
  const hat=dk(k==='#dad7ce'?'#8f3a2e':k,.82),ear=()=>{for(const s of[-1,1]){const q=P('tube','#262b2d',-.6,9.6,s*9.5,3.9,2.8,4.4);q.rotation.x=Math.PI/2;head.add(q)}const m=P('tube','#1b1f21',5.4,5,8.4,.45,8,.45);m.rotation.z=1.1;head.add(m)},helm=(c,v=1)=>head.add(cl(v,P('ball',c,-.6,15,0,11.7,10.9,11)),cl(v,P('tube',c,-.6,12.6,0,11.6,4.6,10.9)),P('tube','#1f2325',-.6,10.6,0,11.3,1,10.6));
  if(ht===0){head.add(Wb('ball',hat,-.8,15.8,0,10.5,8.7,9.9));const v=Wb('box',hat,11,15.4,0,9,1.1,12.4);v.rotation.z=-.12;head.add(v);ear()}
  else if(ht===1){helm(hat);head.add(P('box','#16191b',9.4,17.6,0,4.4,5,13.4),P('box','#3f6a78',11.5,17.6,0,1,3.4,11.4,metal('#3f6a78')),P('tube','#16191b',-.6,16.6,0,11.9,2,11.2));ear()}
  else if(ht===2){head.add(K('tube',hat,-.5,15.4,0,10.3,3.8,9.6));for(const s of[-1,1]){const q=Wb('box',hat,-12.6,12.6,s*1.8,6,1.2,2.4);q.rotation.set(s*.3,0,.7);head.add(q)}}
  else if(ht===3){const c='#6a6350';head.add(K('disc',c,-.4,15.2,0,15.4,1.1,14.4),K('tube',c,-.6,19,0,9.9,7.4,9.3),K('ball',c,-.6,22.5,0,9.8,2.6,9.2),Wb('tube',hat,-.6,16.8,0,10.2,2,9.6))}
  else if(ht===4)head.add(Wb('ball',hat,-.8,15.6,0,10.7,10.2,10.1),Wb('tube',dk(hat,.75),-.5,13.8,0,11,4.2,10.4));
  else if(ht===5){helm(hat);head.add(P('box','#1a1d1f',11,18,0,2.4,5,5.4),P('box','#1a1d1f',11.5,22.5,0,4,2.4,3),...[-1,1].flatMap(s=>[along('#1a1d1f',13.6,24.6,s*2.6,2,7),along('#4c7a55',17.4,24.6,s*2.6,1.6,.8,metal('#4c7a55')),P('box','#1f2325',-.6,13.4,s*11.1,10,2.2,1.2)]),P('box','#1a1d1f',-12,15,0,3,5,7));ear()}
  else if(ht===6){helm('#24282b',2);head.add(Wb('ball','#1c2022',2.8,5,0,8.4,7.4,7.9),P('box','#15181a',9.6,5.4,0,3.4,6,7.4),...[-1,1].map(s=>along('#2b3033',10.4,4.2,s*4.4,2.3,3.6)),P('ball','#a8772c',4.2,12.2,0,7.2,3.7,8.3,metal('#a8772c')),P('tube',hat,-.6,18.6,0,11.3,1.8,10.6))}
  melt(head);head.scale.setScalar(.76);melt(b);b.add(head);const gm=gunModel(w);b.add(gm);
  const arm=()=>{const o=[P('pill',k,0,0,0,4.7,1,4.7,sleeve(k)),P('pill',k,0,0,0,3.9,1,3.9,sleeve(k)),P('ball','#24292b',0,0,0,4.3,4.1,4.2)];b.add(...o);return o},a1=arm(),a2=arm();g.add(b);
  const mz=new T.Mesh(FLASH,flashM);mz.position.x=gm.userData.tip+5;mz.position.y=2.5;gm.add(mz);
  const sh=new T.Mesh(new T.CircleGeometry(19,20),new T.MeshBasicMaterial({color:'#14260f',transparent:true,opacity:SHAD&&HIGH?.16:.42,depthWrite:false}));sh.rotation.x=-Math.PI/2;
  const t=canvasTex(256,96,x=>{/* teamgenoten krijgen een pijl boven hun hoofd */if(!tk){x.beginPath();x.moveTo(104,58);x.lineTo(152,58);x.lineTo(128,90);x.closePath();x.lineWidth=9;x.strokeStyle='#1c2b33';x.stroke();x.fillStyle='#fff';x.fill()}x.font='800 34px Nunito,sans-serif';x.textAlign='center';x.lineJoin='round';x.lineWidth=8;x.strokeStyle='#1c2b33';x.strokeText(i.n,128,42);x.fillStyle='#fff';x.fillText(i.n,128,42)});
  const tag=new T.Sprite(new T.SpriteMaterial({map:t,depthWrite:false,toneMapped:false}));tag.scale.set(92,34.5,1);tag.position.y=106;g.add(tag);scene.add(g,sh);
  const skin=[];g.traverse(o=>{if(o.isMesh&&o!==mz){o.userData.m=o.material;skin.push(o)}});
  return{skin,g,b,hp,head,l1,l2,a1,a2,gm,mz,tag,sh,t,key:i.n+i.c+'/'+(i.ht||0)+'/'+i.tk,w,r:0,ph:0,n:0,aim:0}}
const rimM=new T.MeshBasicMaterial({color:POST?rgb('#ff2a18').multiplyScalar(1.9):new T.Color('#ff3a26'),side:T.BackSide,fog:false,toneMapped:false});rimM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 q=modelViewMatrix*vec4(position,1.);transformed+=normal*(.55-q.z*.0021);}')};
// Maak in het menu alvast elk soort poppetje klaar (rand, flits bij een treffer, naam), zodat dat niet pas in een gevecht gebeurt.
function warm(i=0){if(playing||i>=HATS.length)return;const o=doll('~w',{n:'.',c:i%2,ht:i},i%4);o.g.visible=o.sh.visible=false;rim(o,true);post?.aim();gl.compile(scene,camera);for(const m of o.skin)m.material=lit(m.userData.m);gl.compile(scene,camera);gl.setRenderTarget(null);for(const m of o.skin)m.material=m.userData.m;pop['~w']=o;drop('~w');setTimeout(()=>warm(i+1),120)}
function rim(o,on){if(!o.ol){if(!on)return;o.ol=[];for(const m of o.skin)if(m.geometry.userData.own){const h=new T.Mesh(m.geometry,rimM);h.userData.rim=true;m.add(h);o.ol.push(h)}}for(const h of o.ol)h.visible=on}
function arm2(o,w){o.b.remove(o.gm);o.gm.remove(o.mz);o.gm=gunModel(w);o.gm.add(o.mz);o.mz.position.x=o.gm.userData.tip+5;o.b.add(o.gm);o.w=w;o.sw=1;o.skin=[];o.g.traverse(m=>{if(m.isMesh&&m!==o.mz&&!m.userData.rim){m.userData.m??=m.material;o.skin.push(m)}})}
function drop(id){const d=pop[id];scene.remove(d.g,d.sh);d.t.dispose();d.tag.material.dispose();d.g.traverse(o=>o.geometry?.userData.own&&o.geometry.dispose());d.sh.material.dispose();d.sh.geometry.dispose();delete pop[id]}
function reach(a,sx,sy,sz,hand,out){V1.set(sx,sy,sz);V2.addVectors(V1,hand).multiplyScalar(.5);V2.y-=6;V2.z+=out*6;const e=V2.clone();span(a[0],V1,e,5.1);span(a[1],e,hand,4);a[2].position.copy(hand)}
const tracer=new T.InstancedMesh(GEO.box,new T.MeshBasicMaterial({color:glow('#ffc85a',9)}),400),chips=new T.InstancedMesh(GEO.ball,new T.MeshBasicMaterial({color:'#ffffff'}),220);
for(const m of[tracer,chips]){m.frustumCulled=false;m.count=0;scene.add(m)}chips.count=220;chips.setColorAt(0,new T.Color('#fff'));chips.count=0;
function puff(x,y,n,col,h=40,big=1){if(calm.matches)return;for(let i=0;i<n&&bits.length<220;i++){const a=rnd(0,TAU),v=rnd(30,140);bits.push({x,y,h,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vh:rnd(20,170),l:.5*big,z:big,col:rgb(col)})}}
// zwevende schadecijfers
const popIn=e=>{if(!calm.matches)e.firstChild.animate?.([{transform:'scale(1.8)'},{transform:'none'}],{duration:130,easing:'ease-out'})};
const dmg=[];function hitText(x,y,h,n,hd,sd){if(dmg.length>24)dmg.shift().e.remove();const last=dmg[dmg.length-1];if(last&&last.t>.62&&hyp(last.x-x,last.y-y)<60){last.n+=n;last.e.firstChild.textContent=Math.round(last.n);last.t=.8;popIn(last.e);last.e.className=hd?'hd':sd?'sd':'';return}
  const e=document.createElement('b');e.append(document.createElement('span'));e.firstChild.textContent=Math.round(n);e.className=hd?'hd':sd?'sd':'';popIn(e);$('nums').append(e);dmg.push({x,y,h:h+22,n,t:.8,e})}
const tmp=new T.Object3D(),H1=new T.Vector3(),H2=new T.Vector3(),ZAX=new T.Vector3();let deaths={};
const nadeMs=Array.from({length:12},()=>{const g=new T.Group();g.add(mesh('ball','#3f5a35',0,0,0,7,8,7),mesh('tube','#c9c2ae',0,8,0,3,4,3));g.scale.setScalar(.001);scene.add(g);return g}),
  blastM=new T.MeshBasicMaterial({color:glow('#ffb04a',5),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}),blastO=mesh('ball','',0,0,0,1,1,1,blastM);blastO.castShadow=blastO.receiveShadow=blastO.visible=false;scene.add(blastO);let blastT=0;
function boom(n){const v=near(n.x,n.y),pan=panOf(n.x,n.y);if(!smp('boom',1.1*v,pan,.4,rnd(.94,1.06))){noise(.7,900,.75*v,'lowpass',pan,.8);noise(.12,3800,.4*v,'highpass',pan)}beep(95,.5,'sine',28,.8*v,pan);const d=hyp(n.x-cam.x,n.y-cam.y);if(d<700)shake=Math.min(1,shake+.9*(1-d/700));
  puff(n.x,n.y,26,glow('#ffb04a',4),n.h+12,1.5);puff(n.x,n.y,16,'#6b6257',n.h+20,2);blastT=.28;blastO.position.set(n.x,n.h+10,n.y);if(lamp){lamp.intensity=9;lamp.position.set(n.x,n.h+50,n.y)}}
const guardM=new T.MeshBasicMaterial({color:'#8fdcff',transparent:true,opacity:.24,depthWrite:false}),TCOL=['#3d9bff','#ff4a35'],tcol=t=>t<0?'#ffffff':TCOL[t===(G.p[me]?.tm||0)?0:1];
const SR=new T.Vector3().crossVectors(UP,SUN).normalize(),SU=new T.Vector3().crossVectors(SUN,SR);
// Schouder: schuift naar binnen als er een muur naast je staat.
// Hoe ver kun je vanaf een punt vrij een kant op? Traploos gemeten, zodat de camera niet in stapjes beweegt.
const vrijTot=(x,y,h,dx,dy,dh,max,r)=>{let a=0,b=0;for(;b<max;){a=b;b=Math.min(max,b+9);const z=h+dh*b;if(z<8||solid(x+dx*b,y+dy*b,r,z)){for(let i=0;i<5;i++){const m=(a+b)/2,q=h+dh*m;if(q<8||solid(x+dx*m,y+dy*m,r,q))b=m;else a=m}return a}}return max};
// Sta of kijk je onder een dak? Dan blijft de camera onder de balken.
const onderDak=(x,y,m)=>M.house.some(h=>Math.abs(x-h[0])<h[2]+m&&Math.abs(y-h[1])<h[3]+m);
// Startscherm: jouw poppetje op het strand, met de zon in het gezicht.
let stageM=null,stageV=null;
function stage(){if(stageM===M&&stageV)return stageV;stageM=M;const c=.95+(M.zee?Math.PI:0);let x=0,y=0;for(let i=0;i<80;i++){const a=c-Math.PI+.75+(i%2?1:-1)*i*.03;x=Math.cos(a)*1400*EIL;y=Math.sin(a)*1400*EIL;if([0,45,90,135,180,225,270,315].every(k=>!solid(x+Math.cos(c)*k,y+Math.sin(c)*k,58,6))&&[90,170,250,330,410].every(k=>!solid(x-Math.cos(c)*k,y-Math.sin(c)*k,46,6))&&M.bush.every(b=>hyp(b[0]-x-Math.cos(c)*110,b[1]-y-Math.sin(c)*110)>b[2]+110))break}
  const q=playing?null:G.p.me;if(q){q.x=x;q.y=y;q.h=0;q.px=undefined;q.vx=q.vy=0}
  return stageV={x,y,c,get fov(){return W<H?50:36},view(){const w=W<H,d=w?330:205,tv=Math.tan(this.fov*Math.PI/360),q=G.p.me;if(q&&hyp(q.x-x,q.y-y)>1){q.x=x;q.y=y;q.px=undefined}yaw=c+Math.PI;tilt=.1;kick=0;
    const cc=Math.cos(c),cs=Math.sin(c),off=0;camera.position.set(x+cc*d,62,y+cs*d);camera.lookAt(x-cs*off,w?46-d*tv*.16:50,y+cc*off)}}}
// Na het potje: de beste drie van de winnaars op het podium.
const podG=new T.Group(),PODH=[40,26,16],PODX=[0,-1,1];PODX.forEach((z,i)=>podG.add(mesh('box',['#ffc83a','#cfd8dc','#cd8a4b'][i],0,PODH[i]/2,z*66,58,PODH[i],60),mesh('box','#fff3d3',0,PODH[i]-3,z*66,62,5,64)));podG.visible=false;scene.add(podG);
const score=q=>q.k*2+q.cp*2-q.d*.5,ranked=()=>Object.entries(G.p).sort((a,b)=>G.m?score(b[1])-score(a[1]):a[1].pl-b[1].pl);
// Moment van het potje: elk toestel onthoudt de laatste seconden en bewaart de mooiste actie. Die zie je na afloop terug.
let rp=null,rec=[],shotL=[],kilL=[],clip=null,pendC=null,recT=0,endAt=0;
function film(now){if(!playing||G.ph!==1||G.t<0)return;if(now-recT>30){recT=now;const p={};for(const k in G.p){const q=G.p[k];p[k]=[q.x,q.y,q.h,q.a,q.b,q.w,q.hp>0?1:0,q.vx,q.vy,q.vh,q.cr?1:0,q.sl>0?1:0,q.seen,q.rl,q.sp?1:0,q.tu]}rec.push({t:now,p});while(rec[0].t<now-8500)rec.shift();while(shotL.length&&shotL[0].t<now-8500)shotL.shift()}if(pendC&&now>pendC.t1)cut()}
function cut(){if(!pendC)return;const{t0,t1}=pendC;clip={...pendC,fr:rec.filter(f=>f.t>=t0&&f.t<=t1+40),shots:shotL.filter(f=>f.t>=t0&&f.t<=t1),kills:kilL.filter(f=>f.t>=t0&&f.t<=t1)};pendC=null}
function moment(k,v,w,now){const a=G.p[k],b=G.p[v];if(!a||!b||k===v)return;kilL.push({t:now,k,v,w,d:hyp(a.x-b.x,a.y-b.y),f:!!fl0?.f.some(f=>f.s===1&&f.c===v),a:a.air?1:0});if(kilL.length>30)kilL.shift();
  const L=kilL.filter(e=>e.k===k&&e.t>now-5200),s=L.length**2*10+L.reduce((n,e)=>n+(e.w===3?7:e.w===5?9:e.w===4?4:0)+(e.w<4?e.d/160:0)+(e.f?6:0)+(e.a?6:0),0)+(isBot(k)?0:12);
  if(s>Math.max(clip?.s||0,pendC?.s||0)){if(pendC&&pendC.k!==k)cut();pendC={s,k,n:L.length,w,d:hyp(a.x-b.x,a.y-b.y),t0:L[0].t-1500,t1:now+1000}}}
// Zet de spelers even terug op hun plek van toen. Rond elke uitschakeling loopt de tijd langzaam.
function replay(now,dt,keep){if(!playing||G.ph!==2||endAt){rp=null;return}if(!rp){cut();if(!clip||clip.fr.length<12||calm.matches){endAt=now;return}const c=clip;rp={c,t:c.fr[0].t,sp:1,i:0,B:[],s:0};deaths={};for(const k in pop)pop[k].fall=0;const p=c.fr[0].p[c.k];if(!p){rp=null;endAt=now;return}yaw=p[3];tilt=.1;cam.x=p[0];cam.y=p[1];cam.h=p[2];cam.d=230;scope=false;mouse.z=false;
    put('rep',c.t0+'','<small>Moment van het potje</small><b></b><span></span>');$('rep').children[1].textContent=c.k===me?'Jij!':info(c.k).n;$('rep').children[2].textContent=(c.n>1?MULTI[Math.min(6,c.n)].replace('!','')+' met ':'Raak met ')+(c.w===4?'een granaat':c.w===5?'het mes':'de '+GUN[c.w]?.n)+(c.n<2&&c.w<4&&c.d>700?`, ${Math.round(c.d/25)} m`:'')}
  const c=rp.c,near1=c.kills.some(e=>e.k===c.k&&rp.t>e.t-170&&rp.t<e.t+330);rp.sp=mix(rp.sp,near1?.22:1,1-Math.exp(-(near1?16:7)*dt));rp.t+=dt*1000*rp.sp;while(rp.i<c.fr.length-2&&c.fr[rp.i+1].t<rp.t)rp.i++;
  if(rp.t>=c.fr[c.fr.length-1].t){rp=null;endAt=now;deaths={};return}
  const A=c.fr[rp.i],Z=c.fr[rp.i+1],u=clamp((rp.t-A.t)/(Z.t-A.t||1),0,1),d2=dt*rp.sp;
  while(rp.s<c.shots.length&&c.shots[rp.s].t<=rp.t){const q=c.shots[rp.s++],g=GUN[q.w];if(rp.t-q.t<120){muzzle(q.x,q.y,q.h,q.a,q.w,q.o===c.k?me:q.o);for(let i=0;i<g.b;i++){const e=q.a+(i-(g.b-1)/2)*.045,V=4200,h=Math.cos(q.u)*V;rp.B.push({x:q.x,y:q.y,h:q.h,vx:Math.cos(e)*h,vy:Math.sin(e)*h,vh:Math.sin(q.u)*V,l:g.far/V,w:q.w,o:q.o===c.k?me:'~r'})}rp[q.o]=q.t}}
  rp.B=rp.B.filter(b=>{b.x+=b.vx*d2;b.y+=b.vy*d2;b.h+=b.vh*d2;return(b.l-=d2)>0&&b.h>0&&!solid(b.x,b.y,2,b.h)});
  for(const k in G.p){const p=G.p[k],a=A.p[k],z=Z.p[k]||a,o={};for(const n of['x','y','h','hp','vx','vy','vh','a','b','f','seen','sl','cr','rl','rh','iv','w','cd','tu','sp','air','kn','nc','mt'])o[n]=p[n];keep.push([p,o]);if(!a){p.hp=0;continue}const jump=hyp(z[0]-a[0],z[1]-a[1])>120,m=jump?0:u;
    const h=mix(a[2],z[2],m);Object.assign(p,{x:mix(a[0],z[0],m),y:mix(a[1],z[1],m),h,rh:h,a:a[3]+wrap(z[3]-a[3])*u,b:mix(a[4],z[4],u),w:a[5],hp:a[6]?100:0,vx:a[7],vy:a[8],vh:a[9],cr:a[10],sl:a[11],seen:a[12],rl:a[13],sp:a[14],tu:a[15],iv:0,f:0,kn:0,nc:0,mt:0,air:h>0?1:0,cd:rp.t-(rp[k]||0)<45?GUN[a[5]].r:0})}
  const e=c.kills.find(e=>e.k===c.k&&e.d>420&&rp.t>e.t-170&&rp.t<e.t+620),v=e&&G.p[e.v];
  if(!e)rp.cut=null;else if(v&&rp.cut?.e!==e){const a=Math.atan2(v.y-G.p[c.k].y,v.x-G.p[c.k].x);rp.cut=null;for(const o of[.75,-.75,1.3,-1.3,2.2,-2.2]){const x=v.x+Math.cos(a+o)*215,y=v.y+Math.sin(a+o)*215;if([40,80,120,160,190,215].every(d=>!solid(v.x+Math.cos(a+o)*d,v.y+Math.sin(a+o)*d,12,v.h+34))){rp.cut={e,x,y,h:v.h+92,vx:v.x,vy:v.y,vh:v.h+50,id:e.v};break}}}
  const p=G.p[c.k];if(p){yaw+=wrap(p.a+.12-yaw)*(1-Math.exp(-5*dt));tilt=mix(tilt,clamp(-p.b*.7+.08,-.3,.5),1-Math.exp(-4*dt))}keep.b=B;B=rp.B}
let podL=null;function podium(t,keep){const on=playing&&G.ph===2&&built===M&&!!endAt;podG.visible=on;if(!on){podL=null;return}
  if(!podL){podL=ranked().filter(([,q])=>!G.m||q.pl===1).slice(0,3).map(e=>e[0]);cam.pt=t}
  const S=stage(),c=Math.cos(S.c),n=Math.sin(S.c);podG.position.set(S.x,0,S.y);podG.rotation.y=-S.c;
  podL.forEach((id,i)=>{const p=G.p[id];if(!p)return;const o={};for(const k of['x','y','h','hp','vx','vy','vh','a','b','f','seen','sl','cr','rl','rh','iv','kn','nc','mt','pd','w'])o[k]=p[k];keep.push([p,o]);const k=PODX[i]*66,j=calm.matches?0:Math.abs(Math.sin((t-cam.pt)*[5.2,4.3,3.7][i]))*[22,13,9][i];
    Object.assign(p,{x:S.x-n*k,y:S.y+c*k,pd:PODH[i],h:PODH[i]+j,rh:PODH[i]+j,vh:0,hp:100,vx:0,vy:0,a:S.c,b:0,f:0,seen:0,sl:0,cr:0,rl:0,iv:0,kn:0,nc:0,mt:0})});
  if(!calm.matches&&bits.length<150)for(let i=0;i<2;i++)bits.push({x:S.x+c*60+rnd(-240,240),y:S.y+n*60+rnd(-240,240),h:rnd(190,260),vx:rnd(-20,20),vy:rnd(-20,20),vh:0,l:2.2,z:1,k:2,slow:1,col:rgb(['#ffce3d','#e2412f','#3d9bff','#7dab45','#ffffff'][Math.random()*5|0])})}
function podView(t){const S=stage(),w=W<H,e=Math.min(1,(t-cam.pt)/2.2),z=1-(1-e)**3,d=Math.min(w?430:390,395)+(1-z)*40,a=S.c+(1-z)*.7+Math.sin((t-cam.pt)*.25)*.08;camera.position.set(S.x+Math.cos(a)*d,84+(1-z)*70,S.y+Math.sin(a)*d);camera.lookAt(S.x,w?96:92,S.y)}
// De vlaggen: een paal met een wapperend doek, een ring op de eigen plek.
const flagMs=[0,1].map(()=>{const g=new T.Group(),q=new T.Group(),geo=new T.PlaneGeometry(52,32,9,1),m=(HIGH?new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8}):new T.MeshLambertMaterial({side:T.DoubleSide}));geo.translate(26,0,0);const c=new T.Mesh(geo,m);c.castShadow=SHAD;c.position.y=100;q.add(mesh('tube','#efe6d0',0,58,0,2.2,120,2.2),mesh('ball','#ffc83a',0,119,0,4.5,4.5,4.5,metal('#ffc83a')),c);
    const ring=new T.Mesh(new T.CylinderGeometry(70,70,20,48,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false})),foot=mesh('disc','#d9c9a0',0,3,0,26,6,26),beam=new T.Mesh(new T.CylinderGeometry(9,9,620,12,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));ring.position.y=10;beam.position.y=310;g.add(q,beam);scene.add(g,ring,foot);return{g,q,c,m,geo,ring,foot,beam}});
function drawFlags(t){const on=G.m===2&&G.ph===1&&playing;flagMs.forEach((o,i)=>{o.g.visible=o.ring.visible=o.foot.visible=on;if(!on)return;const f=G.fl[i],p=f.s===1&&G.p[f.c],b=base(i),[x,y,h]=flagAt(i),k=tcol(i);o.ring.position.set(b[0],10,b[1]);o.foot.position.set(b[0],3,b[1]);o.m.color.copy(rgb(k));o.ring.material.color.set(k);o.beam.material.color.set(k);
  if(p){const d=pop[f.c],r=d?d.r:p.a;o.g.position.set(p.x-Math.cos(r)*20,(p.rh??p.h)+12,p.y-Math.sin(r)*20);o.g.rotation.y=-r;o.q.rotation.z=.28;o.q.scale.setScalar(.82);o.beam.visible=f.c!==me}else{o.g.position.set(x,f.s?h:5,y);o.g.rotation.y=.6;o.q.rotation.z=f.s===2?.35:0;o.q.scale.setScalar(1);o.beam.visible=true}
  if(!calm.matches){const a=o.geo.attributes.position;for(let j=0;j<a.count;j++){const u=a.getX(j);a.setZ(j,Math.sin(u*.13-t*(p?11:6))*u*.13)}a.needsUpdate=true}})}
function draw(t,dt){
  if(built!==M)build();clock.value=calm.matches?0:t%1000;
  const fx=rp?rp.sp:sloK(),dt0=dt,pod=podL&&playing;let f=playing&&!pod&&!rp?G.p[me]:null;const mine=f&&f.hp>0;drawFlags(t);
  if(rp)f=G.p[rp.c.k]||null;else if(!mine&&!pod){const mt=G.m===1&&G.p[me]?.tm,ok=i=>i&&G.p[i]?.hp>0&&(G.m!==1||G.p[i].tm===mt);if(!ok(follow)&&!(G.m===1&&G.ow[0]>=0&&G.p[follow])){const e=[...G.e].reverse().find(e=>e[2]===me);follow=[e?.[1],...Object.keys(G.p)].find(ok)||(G.m===1?me:'')}f=G.p[follow]||f;if(G.m===1&&f&&follow!==me&&performance.now()-lookT>1600&&playing){yaw+=wrap(f.a-yaw)*(1-Math.exp(-2.2*dt));tilt=mix(tilt,.12,1-Math.exp(-2*dt))}}
  for(const k in G.p){const p=G.p[k];p.rh=p.rh===undefined||Math.abs(p.rh-p.h)>70?p.h:p.air&&!p.mt?p.h+(p.rh-p.h)*Math.exp(-40*dt):p.h+(p.rh-p.h)*Math.exp(-20*dt)}
  const lob=playing?null:stage();if(lob){cam.x=lob.x;cam.y=lob.y;cam.h=0}if(pod){cam.x=stageV.x;cam.y=stageV.y;cam.h=0}
  const q=1-Math.exp(-(mine||rp?22:6)*dt);if(f){const far=hyp(f.x-cam.x,f.y-cam.y)>600?1:q;cam.x=mix(cam.x,f.x,far);cam.y=mix(cam.y,f.y,far);cam.h=mix(cam.h,f.rh??f.h,1-Math.exp(-16*dt))}
  slo=Math.max(0,slo-dt);const spd=mine?hyp(f.vx,f.vy):0,inAir=mine&&f.h>floor(f)+6;if(air0&&!inAir&&mine){cam._dp=(cam._dp||0)+clamp(fall0/230,0,2.4);noise(.09,500,.07);puff(f.x,f.y,7,'#e6d6a4',f.h+3)}air0=inAir;
  if(inAir)fall0=Math.max(0,-f.vh);dip=clamp(spring(cam,'dp',0,230,19,dt)*3.2,-.35,1.6);shake=Math.max(0,shake-dt*3.2);punch=Math.max(0,punch-dt*4);kick*=Math.exp(-(mine&&f.f?4:10)*dt);cam.c=mix(cam.c||0,mine&&f.sl>0?40:mine&&f.cr?26:0,1-Math.exp(-12*dt));for(const k in G.p){const p=G.p[k];if(p.tu>0&&p.hp>0&&G.ph===1&&bits.length<170&&Math.random()<dt*40){const a=rnd(0,TAU);bits.push({x:p.x+Math.cos(a)*20,y:p.y+Math.sin(a)*20,h:p.h+rnd(2,40),vx:-p.vx*.1,vy:-p.vy*.1,vh:rnd(60,130),l:rnd(.3,.55),z:1.3,col:glow(['#ffb02e','#ff6a2e','#ffe08a'][Math.random()*3|0],3)})}if(p.sl>0&&p.hp>0&&!p.air&&Math.random()<dt*34)puff(p.x-p.vx*.04,p.y-p.vy*.04,2,'#e2cfa0',p.h+3,1.1)}
  const zoom=mine&&(mouse.z||scope),ind=0,binnen=playing&&!pod&&cam.h<60&&(onderDak(cam.x,cam.y,46)||onderDak(camera.position.x,camera.position.z,30)),sd=playing?vrijTot(cam.x,cam.y,cam.h+80,-Math.sin(yaw),Math.cos(yaw),0,zoom?26:33,13):0,side=cam.s=Math.min(mix(cam.s||0,sd,1-Math.exp(-9*dt)),sd+3),cx=Math.cos(yaw),cy=Math.sin(yaw),tl=tilt-kick,st=Math.sin(tl),ct=Math.cos(tl),hx=cam.x-cy*side,hy=cam.y+cx*side,hh=cam.h+(zoom?84:96)-cam.c-dip*9,fly=playing&&waitT()&&!calm.matches?clamp(-G.t/LEAD,0,1)**1.6:0,want=(playing?zoom?W<H?190:168:W<H?285:265:520)+fly*420;cam.w=mix(cam.w||want,binnen?Math.min(want,190):want,1-Math.exp(-(fly>0?60:5)*dt));let d=cam.w;
  // Voelsprieten: twee stralen links en rechts zien een hoek aankomen, zodat de camera al rustig naar voren komt voordat hij er is.
  cam.top=mix(cam.top||400,binnen?120:400,1-Math.exp(-(binnen?16:3.5)*dt));
  if(playing&&!pod){const g0=vrijTot(hx,hy,hh,-cx*ct,-cy*ct,st+fly*.9,d,12);let doel=g0;if(!fly)for(const[a,k]of[[.2,.35],[-.2,.35],[.42,.7],[-.42,.7]]){const w=vrijTot(hx,hy,hh,-Math.cos(yaw+a)*ct,-Math.sin(yaw+a)*ct,st,d,12);doel=Math.min(doel,w+(d-w)*k)}
    if(binnen&&st>.02)doel=Math.min(doel,Math.max(80,(122-hh)/st));const nu=cam.d??doel;cam.d=Math.max(mix(nu,doel,1-Math.exp(-(nu>g0+1?17:nu>doel?8:3.6)*dt)),nu-950*dt)}else cam.d=d;
  d=cam.d;
  camera.position.set(hx-cx*ct*d,Math.min(hh+st*d+fly*d*.9,Math.max(cam.top,cam.h>=60?400:0)),hy-cy*ct*d);if(fly>.002)camera.lookAt(hx+cx*ct*90,hh-st*90,hy+cy*ct*90);else camera.lookAt(camera.position.x+cx*ct,camera.position.y-st,camera.position.z+cy*ct);if(lob)lob.view();else if(pod)podView(t);else if(rp?.cut){const q=rp.cut,g=pop[q.id]?.g.position,k=1-Math.exp(-7*dt);if(g&&hyp(g.x-q.vx,g.z-q.vy)<300){q.vx=mix(q.vx,g.x,k);q.vy=mix(q.vy,g.z,k);q.vh=mix(q.vh,g.y+44,k)}camera.position.set(q.x,q.h,q.y);camera.lookAt(q.vx,q.vh,q.vy)}sky.position.copy(camera.position);cam.r=mix(cam.r||0,mine?(f.sl>0?.015:0):0,1-Math.exp(-9*dt));if(Math.abs(cam.r)>.001&&!calm.matches)camera.rotateZ(cam.r);if(shake>.01&&!calm.matches){const k=shake*shake*.03;camera.rotateZ(Math.sin(t*71)*k*.6);camera.rotateX(Math.sin(t*83)*k*.35)}
  lawnU.ctr.value.set(camera.position.x+cx*lawnU.D.value*.28,camera.position.z+cy*lawnU.D.value*.28);lawnU.pl.value.set(cam.x,cam.y);
  const fov=zoom?G.p[me].w===3?22:lob?lob.fov:48:lob?lob.fov:pod?(W<H?74:46):(W<H?74:66)+(ind?8:0)+(f?.sl>0?6:spd>260?4:0)-punch*2.6;if(Math.abs(camera.fov-fov)>.05){camera.fov=mix(camera.fov,fov,1-Math.exp(-(zoom?16:9)*dt));camera.updateProjectionMatrix()}
  // Schaduw: op een computer elk beeld. Op een telefoon staat hij stil en verspringt hij pas mee als je een stuk verder bent: rustiger en zuiniger.
  if(HIGH||schV!==M||hyp(cam.x-schX,cam.y-schY)>70){schV=M;schX=cam.x;schY=cam.y;const q=HIGH?1500/2048:1160/1024,p=V1.set(cam.x,0,cam.y),a=p.dot(SR),b=p.dot(SU);p.addScaledVector(SR,Math.round(a/q)*q-a).addScaledVector(SU,Math.round(b/q)*q-b);sun.target.position.copy(p);sun.position.copy(p).addScaledVector(SUN,1100);if(!HIGH)sun.shadow.needsUpdate=true}
    lawn.visible=HIGH||!playing||Math.abs(camera.position.x)>TC*40-430||Math.abs(camera.position.z)>TR*40-430;
  loots.forEach((l,i)=>{if(l.k!==G.k[i]){if(l.k==='c'){const[x,y,h=0]=M.loot[i];puff(x,y,40,'#ffd45a',h+40,1.6);const v=near(x,y);[523,659,784,1047].forEach((f,j)=>setTimeout(()=>beep(f,.35,'triangle',f*1.01,.1*v),j*70))}lootModel(l,G.k[i])}if(l.b)l.b.visible=hyp(l.g.position.x-camera.position.x,l.g.position.z-camera.position.z)>330;if(l.fix)l.s.position.y=30;else if(l.k!=='.'){l.s.rotation.y=t*1.2+i;l.s.position.y=32+(calm.matches?0:Math.sin(t*2.2+i)*4)}});
  for(const id in pop)if(!G.p[id])drop(id);
  for(const id in G.p){const p=G.p[id],i=info(id);if(pop[id]&&pop[id].key!==i.n+i.c+'/'+(i.ht||0)+'/'+i.tk)drop(id);const o=pop[id]??=doll(id,i,p.w),on=p.hp>0;if(on)o.fall=0;
    if(!on&&deaths[id]===true){o.fall=1;{const e=rp?rp.c.kills.find(q=>q.v===id):[...G.e].reverse().find(q=>q[2]===id),k=G.p[rp?e?.k:e?.[1]],w=rp?e?.w:e?.[3];if(k&&k!==p){o.r=Math.atan2(k.y-p.y,k.x-p.x);o.g.rotation.y=-o.r}o.fp=[170,150,520,430,420,230][w]||110}puff(p.x,p.y,9,COL[i.c],p.h+45,1.3)}deaths[id]=on;
    if(!on&&o.fall>0){o.fall-=dt*.95*fx;const k=1-o.fall,e=Math.min(1,k*2.6);o.g.visible=o.fall>0;o.sh.visible=o.tag.visible=o.mz.visible=false;rim(o,false);o.g.rotation.z=e*e*1.5;o.g.position.y=p.h+Math.sin(e*Math.PI)*(8+(o.fp||110)*.05)+5*e-e*(37-o.hp.position.y)*.4;{const q=dt*fx*(o.fp||110)*(1-e);o.g.position.x-=Math.cos(o.r)*q;o.g.position.z-=Math.sin(o.r)*q}for(const l of[o.l1,o.l2]){l.h.rotation.z=mix(l.h.rotation.z,l===o.l1?.9:.35,dt*9);l.kn.rotation.z=mix(l.kn.rotation.z,l===o.l1?-1.3:-.6,dt*9)}o.b.rotation.z=mix(o.b.rotation.z,.3,dt*8);o.head.rotation.z=mix(o.head.rotation.z,-.5,dt*8);for(const m of o.skin)m.material=k<.07?lit(m.userData.m):m.userData.m;
      if(k>.6){o.g.scale.setScalar(.95*Math.max(.01,1-(k-.6)*2.5));if(Math.random()<dt*70)bits.push({x:p.x+rnd(-26,26),y:p.y+rnd(-26,26),h:rnd(4,20),vx:0,vy:0,vh:rnd(60,150),l:.5,z:1.2,col:glow('#7fdcff',3)})}continue}
    if(o.w!==p.w)arm2(o,p.w);const see=on&&hyp(p.x-camera.position.x,p.y-camera.position.z)<2700;o.g.visible=o.sh.visible=see;if(!see)continue;{const d=soft(o,'dq',p.dv>0?1:0,15,dt),a=d>.01?Math.atan2(p.vy,p.vx)-o.r:0;o.g.rotation.z=-1.15*d*Math.cos(a);o.g.rotation.x=1.05*d*Math.sin(a);o.g.position.y+=d*18}o.g.scale.setScalar(.95);{const f=p.hitT>.066;if(f!==!!o.fl){o.fl=f;for(const m of o.skin)m.material=f?lit(m.userData.m):m.userData.m}}if(lob)o.r=lob.c-.45;else if(pod&&podL.includes(id))o.r=stageV.c;
    const sp=hyp(p.vx,p.vy),aimed=!lob&&(p.seen>0||p.f||zoom&&id===me),to=aimed?p.a:sp>30?Math.atan2(p.vy,p.vx):o.r;
    if(p.iv>0&&!o.gd){o.gd=mesh('ball','',0,46,0,33,56,33,guardM);o.gd.castShadow=o.gd.receiveShadow=false;o.g.add(o.gd)}if(o.gd)o.gd.visible=p.iv>0&&(p.iv>.5||Math.sin(t*30)>0);
    const r0=o.r;o.r+=wrap(to-o.r)*(1-Math.exp(-(aimed?22:13)*dt));o.aim=mix(o.aim,aimed?1:0,1-Math.exp(-18*dt));
    moveDoll(o,p,id,t,dt,sp,wrap(o.r-r0));const fl=floor(p),air=p.h>fl+5,run=Math.min(1,sp/230),ki=o.k0;
    o.mz.visible=!!ki&&!calm.matches;if(o.mz.visible){const z=[8,9,14,15][p.w]*rnd(.8,1.2);o.mz.scale.set(z*rnd(.9,1.4),z,z);o.mz.rotation.x=rnd(0,6);if(lamp&&(id===me||lamp.intensity<1)){lamp.intensity=4;lamp.position.set(p.x+Math.cos(p.a)*46,p.h+58,p.y+Math.sin(p.a)*46)}}
    o.sh.position.set(p.x,fl+2.5,p.y);if(--o.n<0){o.n=12;const al=id!==me&&G.m&&G.p[me]?.tm===p.tm;if(o.al!==al){o.al=al;o.tag.material.depthTest=!al;o.tag.material.color.set(al?'#6db8ff':G.m?'#ff9384':'#ffffff')}const sz=pod?1:Math.min(1,Math.max(.34,hyp(p.x-camera.position.x,p.y-camera.position.z)/420));o.tag.scale.set(92*sz,34.5*sz,1);o.tag.position.y=98+14*sz;rim(o,playing&&id!==me&&G.ph<2&&foes(me,id)&&(inBush(p)<0||p.seen>0));o.tag.visible=pod?podL.includes(id):al||id!==me&&!!f&&hyp(p.x-f.x,p.y-f.y)<800&&(p.seen>0||inBush(p)<0)&&(f===p||sight(f,p))}
    if(id===me){o.g.visible=(lob||cam.d>58)&&!(zoom&&p.w===3);if(!air&&run>.5){const st=Math.floor(o.ph/Math.PI);if(st!==o.st){o.st=st;if(spd>250)puff(p.x-p.vx*.03,p.y-p.vy*.03,2,'#dcc698',p.h+3,.9);stepS(spd>250?.11:.06,0)}}else if(!lob&&!air&&spd>240&&!p.cr){const q=hyp(p.x-cam.x,p.y-cam.y);if(q<520){const st=Math.floor(o.ph/Math.PI);if(st!==o.st){o.st=st;stepS((foes(me,id)?.2:.06)*(1-q/520),panOf(p.x,p.y))}}}}}
  if(lamp)lamp.intensity*=Math.exp(-26*dt);
  arc();nadeMs.forEach((m,i)=>{const n=N[i];m.visible=!!n;if(n){m.scale.setScalar(1);m.position.set(n.x,n.h+2,n.y);m.rotation.set(n.l*11,0,n.l*8);const e=n.l<.6&&Math.sin(n.l*60)>0;m.children[0].material=e?hitM:mat('#3f5a35')}});
  blastT=Math.max(0,blastT-dt);blastO.visible=blastT>0&&!calm.matches;if(blastT>0){const k=1-blastT/.28;blastO.scale.setScalar(30+110*Math.sqrt(k));blastM.opacity=.8*(1-k)}
  tracer.count=Math.min(400,B.length);for(let i=0;i<tracer.count;i++){const b=B[i];tmp.position.set(b.x,b.h,b.y);{const l=b.o===me?1.5:1.9;tmp.scale.set(l,l,(b.w===2?46:110)*(isBot(b.o)?1:1.6))}tmp.lookAt(b.x+b.vx,b.h+b.vh,b.y+b.vy);tmp.updateMatrix();tracer.setMatrixAt(i,tmp.matrix)}tracer.instanceMatrix.needsUpdate=true;
  dt*=fx;bits=bits.filter(b=>(b.l-=dt)>0);chips.count=bits.length;bits.forEach((b,i)=>{b.vh-=(b.k===0?-14:b.k===2?b.slow?40:620:b.z>1?-20:420)*dt;if(b.k===0){b.vx*=1-dt*3;b.vy*=1-dt*3}b.x+=b.vx*dt;b.y+=b.vy*dt;b.h=Math.max(2,b.h+b.vh*dt);tmp.position.set(b.x,b.h,b.y);tmp.rotation.set(0,0,0);
    if(b.k===1){tmp.lookAt(b.x+b.vx,b.h+b.vh,b.y+b.vy);tmp.scale.set(.9,.9,Math.min(16,b.l*52))}else if(b.k===2){tmp.rotation.set(b.l*22,b.l*15,0);tmp.scale.set(1.1,1.1,2.6)}else if(b.k===0)tmp.scale.setScalar(5*(1.3-b.l*1.8)*Math.min(1,b.l*8));else tmp.scale.setScalar(5*b.l*b.z*b.z+.6);
    tmp.updateMatrix();chips.setMatrixAt(i,tmp.matrix);chips.setColorAt(i,b.col)});tmp.rotation.set(0,0,0);chips.instanceMatrix.needsUpdate=true;chips.instanceColor.needsUpdate=true;
  dt=dt0;const z=storm(G.t),out=G.ph===1&&hyp(camera.position.x-z.x,camera.position.z-z.y)>z.r;wall.visible=G.ph===1&&!G.m;wall.position.x=z.x;wall.position.z=z.y;wall.scale.set(Math.max(.1,z.r),900,Math.max(.1,z.r));
  storming.value=mix(storming.value,out?1:0,1-Math.exp(-4*dt));const u=storming.value;scene.fog.color.copy(HAZE).lerp(STORMC,u);scene.fog.near=mix(1000,150,u);scene.fog.far=mix(3600,1500,u);sun.intensity=mix(HIGH?2.25:1.95,.7,u);clouds.rotation.y=calm.matches?0:t*.003;
  flash=Math.max(0,flash-dt*2);{const lo=mine&&f.hp<30?.3+Math.sin(t*6)*.12:0;$('flash').style.opacity=Math.max(flash*.5,lo)}comboT-=dt;streakT-=dt;mark=Math.max(0,mark-dt*4.5);$('aim').style.setProperty('--m',(1+Math.max(0,mark-.55)*1.5).toFixed(2));$('aim').classList.toggle('foe',!!onFoe&&!!mine);marks(dt,mine?f:null);$('aim').classList.toggle('hit',mark>0);if(mine)$('aim').style.setProperty('--g',clamp(5+GUN[f.w].sp*calmAim(f)*(W<H?520:720),3,40)+'px');compass();$('scope').hidden=!(zoom&&G.p[me].w===3);
  for(let i=dmg.length;i--;){const n=dmg[i];n.t-=dt;if(n.t<=0){n.e.remove();dmg.splice(i,1);continue}V1.set(n.x,n.h+(.8-n.t)*45,n.y).project(camera);n.e.style.transform=`translate(${(V1.x+1)/2*W}px,${(1-V1.y)/2*H}px) translate(-50%,-50%)`;n.e.style.opacity=V1.z<1?Math.min(1,n.t*3):0}
  const s=$('stick');s.hidden=!(playing&&touch&&mine&&G.ph<2);if(!s.hidden){s.classList.toggle('go',!!L);s.classList.toggle('run',autoRun||!!(L&&f.sp));const k=L?Math.min(1,50/(hyp(L.x-L.ox,L.y-L.oy)||1)):0;s.style.cssText=L?`left:${L.ox-56}px;top:${L.oy-56}px;bottom:auto;transform:none`:'';s.lastChild.style.transform=L?`translate(${(L.x-L.ox)*k}px,${(L.y-L.oy)*k}px)`:autoRun?'translateY(-40px)':''}
  expo=mix(expo,inHouse(cam)>=0?1.3:POST?.84:.8,1-Math.exp(-2.5*dt));if(post)post.draw(SUN,expo);else{gl.toneMappingExposure=expo;gl.render(scene,camera)}
}
const arcs=[0,1,2].map(()=>{const e=document.createElement('div');e.innerHTML='<svg viewBox="-130 -130 260 260"><path d="M-40-113A120 120 0 0 1 40-113L25-94A97 97 0 0 0-25-94Z"/><path d="M-9-120L0-129 9-120Z"/></svg>';e.hidden=true;$('hurt').append(e);return e});
let ring=-1;function marks(dt,p){
  hurts=hurts.filter(h=>(h.t-=dt)>0);arcs.forEach((e,i)=>{const h=hurts[i];e.hidden=!h||!p;if(h){e.style.transform=`rotate(${h.a-yaw}rad)`;e.style.opacity=Math.min(1,h.t*2)}});
  const k=p&&p.rl>0?Math.round(100*(1-p.rl/GUN[p.w].l)):-1;if(k!==ring){ring=k;$('ring').hidden=k<0;$('ring').style.setProperty('--p',k+'%')}
  if(last1&&(last1.t-=dt)<=0)last1=null;const q=last1&&p&&G.p[last1.id],e=$('foe');let on=q&&q.hp>0;if(on){V1.set(q.x,q.h+108,q.y).project(camera);on=V1.z<1}e.hidden=!on;if(on){e.style.transform=`translate(${(V1.x+1)/2*W}px,${(1-V1.y)/2*H}px) translate(-50%,-50%)`;e.children[0].style.width=q.sh+'%';e.children[1].style.width=q.hp+'%'}}
const cc=$('comp').getContext('2d');function compass(){$('comp').hidden=!!G.m;if(!playing||W<760||G.m)return;const w=640,h=52;cc.clearRect(0,0,w,h);cc.textAlign='center';for(let d=0;d<360;d+=15){const x=wrap(d*Math.PI/180-yaw)*260;if(Math.abs(x)>310)continue;cc.globalAlpha=1-Math.abs(x)/320;const n={0:'O',45:'ZO',90:'Z',135:'ZW',180:'W',225:'NW',270:'N',315:'NO'}[d];cc.fillStyle='#fff';if(n){cc.font=(n.length<2?'400 32px':'400 23px')+' "Lilita One",sans-serif';cc.fillText(n,w/2+x,34)}else cc.fillRect(w/2+x-1.5,16,3,14)}
  cc.globalAlpha=1;if(G.ph===1&&!G.m){const z=storm(G.t),p=G.p[me];if(p){const x=clamp(wrap(Math.atan2(z.ny-p.y,z.nx-p.x)-yaw)*260,-300,300);cc.fillStyle='#ffce3d';cc.beginPath();cc.moveTo(w/2+x,52);cc.lineTo(w/2+x-9,40);cc.lineTo(w/2+x+9,40);cc.fill()}}}
const mc=$('map').getContext('2d');
// Draaiende radar: jij in het midden, kijkrichting boven. Wie schiet licht rood op.
let radarM=null;const radarC=document.createElement('canvas');radarC.width=750;radarC.height=750;
function radarMap(){radarM=M;const x=radarC.getContext('2d'),k=750/(TC*CELL);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,750,750);x.setTransform(k,0,0,k,375,k*TR*40);x.fillStyle='#22414c';x.fillRect(-TC*40,-TR*40,TC*80,TR*80);
  for(let r=0;r<TR;r++)for(let c=0;c<TC;c++){const h=TOWN[r][c];if(h==='#')continue;x.fillStyle=h==='Q'?'#fff0cc':h==='P'||h==='u'||'<>^v'.includes(h)?'#f3dfae':'gs'.includes(h)?'#94b45c':h==='T'?'#a58c62':'#d3b77f';x.fillRect(tx0(c)-41,ty0(r)-41,82,82)}
  for(const b of M.box)if('oObmf-|CDu~'.includes(b[6])){x.fillStyle=b[6]==='~'?'#3f7f9c':b[6]==='D'?'#5d3a2c':b[6]==='C'?'#a5633f':'#8a5f33';x.fillRect(b[0]-b[2],b[1]-b[3],2*b[2],2*b[3])}}
function minimap(){
  if(radarM!==M)radarMap();const S=264,k=S/2/640,p=G.p[me]?.hp>0?G.p[me]:{x:cam.x,y:cam.y},a=-yaw-Math.PI/2;
  mc.setTransform(1,0,0,1,0,0);mc.fillStyle='#4f8f6a';mc.fillRect(0,0,S,S);mc.translate(S/2,S/2);mc.rotate(a);mc.scale(k,k);mc.translate(-p.x,-p.y);mc.drawImage(radarC,0,0,750,750*TR/TC,-TC*40,-TR*40,TC*80,TR*80);
  if(G.ph===1&&!G.m){const z=storm(G.t);mc.fillStyle='#4a2f9c8c';mc.beginPath();mc.rect(-4e3,-4e3,8e3,8e3);mc.arc(z.x,z.y,Math.max(0,z.r),0,TAU,true);mc.fill();mc.strokeStyle='#fff';mc.lineWidth=16;mc.beginPath();mc.arc(z.nx,z.ny,Math.max(0,z.nr),0,TAU);mc.stroke()}
  M.loot.forEach((l,i)=>{if(G.k[i]!=='c')return;mc.fillStyle='#ffb02e';mc.fillRect(l[0]-26,l[1]-20,52,40)});
  for(const i in G.p){const o=G.p[i];if(i!==me&&o.hp>0&&(o.seen>.2||!foes(me,i)||hasFlag(i)||o.st>=5)){mc.fillStyle=foes(me,i)?'#ff3b28':'#3d9bff';mc.beginPath();mc.arc(o.x,o.y,30,0,TAU);mc.fill()}}
  mc.setTransform(1,0,0,1,S/2,S/2);const lab=(t,x,y,c)=>{const u=(x-p.x)*k,v=(y-p.y)*k;let X=u*Math.cos(a)-v*Math.sin(a),Y=u*Math.sin(a)+v*Math.cos(a);const d=hyp(X,Y),m=S/2-26;if(d>m){X*=m/d;Y*=m/d}mc.fillStyle=c;mc.beginPath();mc.arc(X,Y,19,0,TAU);mc.fill();mc.fillStyle='#fff';mc.font='400 27px "Lilita One",sans-serif';mc.textAlign='center';mc.fillText(t,X,Y+9)};if(G.m===2&&G.ph===1)for(const i of[0,1]){const[x,y]=flagAt(i);if(G.fl[i].s)lab('',...base(i),tcol(i)+'70');lab('⚑',x,y,tcol(i))};
  mc.fillStyle='#ffffff30';mc.beginPath();mc.moveTo(0,0);mc.arc(0,0,130,-Math.PI/2-.55,-Math.PI/2+.55);mc.fill();mc.fillStyle='#fff';mc.strokeStyle='#10242d';mc.lineWidth=4;mc.beginPath();mc.moveTo(0,-17);mc.lineTo(12,13);mc.lineTo(0,6);mc.lineTo(-12,13);mc.closePath();mc.stroke();mc.fill()
}
function toast(s,now,d=2400){$('toast').textContent=s;toastT=now+d}
// Aftellen voor het begin, met het doel van het potje eronder.
let cnt0=9,fl0=null;const GOAL=['Blijf als laatste over','Schakel het andere team uit','Pak de rode vlag en breng hem naar jullie basis'],MODE=['Laatste over','Teamgevecht','Verover de vlag','Oefenbaan'];
function counting(){if(playing&&G.ph===1&&G.m===1&&G.ow[0]>=0){const t=G.p[me]?.tm||0,w=G.ow[0],n='r'+G.cp[0];$('cnt').hidden=false;$('hud').classList.remove('wait');if($('cnt').dataset.n!==n){$('cnt').dataset.n=n;$('cm').textContent=w===2?'Gelijk':w===t?'Ronde gewonnen!':'Ronde verloren';$('cn').textContent=G.sc[t]+' - '+G.sc[1-t];$('cg').textContent=Math.max(...G.sc)>=WIN?'Potje afgelopen':`Wie het eerst ${WIN} rondes heeft, wint`}return}
  const on=playing&&G.ph===1&&G.t<.9&&cnt0>0;$('cnt').hidden=!on;$('hud').classList.toggle('wait',on&&waitT());if(!on){if(G.ph===1)cnt0=0;return}const n=waitT()?Math.min(3,Math.ceil(-G.t)):0;if(n===cnt0)return;cnt0=n||.5;if(n===0&&$('cnt').dataset.n==='0')return;$('cnt').dataset.n=n;$('cn').textContent=n||'GO!';$('cm').textContent=G.m===1?`Ronde ${G.cp[0]}`:MODE[G.m];$('cg').textContent=GOAL[G.m];$('cn').animate?.([{transform:'scale(2.2)',opacity:0},{transform:'none',opacity:1}],{duration:calm.matches?1:240,easing:'cubic-bezier(.2,1.4,.4,1)'});
  if(n){beep(440,.16,'triangle',440,.16);speak(''+n)}else{speak('go',2);[[880,.5],[1320,.4]].forEach(([f,d])=>beep(f,d,'triangle',f,.14,0,.3));noise(.25,2400,.16)}}
// Nieuws over de vlaggen: wie pakt hem, wie brengt hem terug, wie scoort.
function flagNews(now,p){if(G.m!==2||G.ph!==1||!p){fl0=null;return}const t=p.tm,cur={f:G.fl.map(f=>({...f})),sc:G.sc.map(Math.floor),tm:t},o=fl0;fl0=cur;if(!o||o.tm!==t)return;const nm=c=>c===me?'Jij':info(c).n,snd=(...f)=>f.forEach((q,j)=>setTimeout(()=>beep(q,.28,'triangle',q,.13,0,.25),j*120));
  for(const i of[0,1]){const a=o.f[i],b=cur.f[i],our=i===t,sc=cur.sc[1-i]>o.sc[1-i];
    if(sc){const w=a.c;if(w===me){gain(50,'vlag binnen');toast('Jij scoort voor je team!',now,3000)}else toast(our?`${w?nm(w):'De tegenstander'} bracht jullie vlag weg`:`${w?nm(w):'Je team'} scoort!`,now,3000);our?snd(392,330,262):snd(523,659,784,1047);if(!our)speak('score',3);if(!our)punch=1;continue}
    if(b.s===1&&(a.s!==1||a.c!==b.c)){if(b.c===me){gain(20,'vlag gepakt');toast('Jij hebt de vlag! Ren naar huis',now,3000);snd(659,880)}else if(our){toast('Ze hebben jullie vlag!',now,2400);snd(330,277)}else{toast(nm(b.c)+' heeft de vlag, help mee',now,2200);snd(523,659)}}
    else if(a.s===1&&b.s===2){toast(our?'Jullie vlag ligt op de grond, raak hem aan':'De vlag is gevallen, raap hem op',now,2400);snd(440)}
    else if(a.s===2&&b.s===0){if(our&&p.hp>0&&hyp(p.x-a.x,p.y-a.y)<110)gain(20,'vlag gered');toast(our?'Jullie vlag is weer veilig':'Hun vlag is terug op zijn plek',now,2000);snd(our?587:392)}}}
// ---------- oefenbaan ----------
let dr=null;const beste=()=>{const v=+(()=>{try{return localStorage['storm-baan']}catch{}})();return v>0?v:0},tijd=t=>t.toFixed(1).replace('.',','),MED=[[37,'Goud'],[46,'Zilver'],[60,'Brons']];let rival=0;
function drill(){G=fresh(1,3);dr={s:-1,e:0};cookT=0;const me0=G.p[me]={...born(),x:tx0(1.6),y:ty0(4),h:0,a:0,w:set.lw,am:GUN[set.lw].m,o:0,oa:12,ng:3,tm:0};me0.px=undefined;
  DUMMY.forEach(([c,r],i)=>{G.p['~'+i]={...born(),x:tx0(c),y:ty0(r),h:0,a:i===3||i>6?Math.PI:i<3?Math.PI:0,w:1,o:-1,hp:30,tm:1,sway:i%3===2}});
  spawn0=G.sd+G.cp[0]/99;yaw=0;tilt=.12;pend[0]=pend[1]=0;rc=[0,0];cam.x=me0.x;cam.y=me0.y;cam.h=0;scope=duck=autoRun=false;foot=[-1,-1];slot=0;lastHp=100;deaths={};lastH=null;streak=streakT=0;foe1='';$('bt2').hidden=true;$('kill').hidden=true}
function course(){const p=G.p[me];if(!dr||!p)return;if(dr.s<0){if(p.x>tx0(4))dr.s=G.t;return}
  if(!dr.e&&p.x>tx0(24)&&p.y>ty0(18)){const mis=Object.keys(G.p).filter(k=>isBot(k)&&G.p[k].hp>0).length,t=Math.round((G.t-dr.s+mis*2)*10)/10;dr.e=t;dr.mis=mis;dr.old=beste();if(!dr.old||t<dr.old)try{localStorage['storm-baan']=t.toFixed(2)}catch{}}}
let drK='';function courseHud(now){const on=G.m===3&&!!dr;$('run').hidden=!on;if(!on){if(!$('bt2').hidden)$('bt2').hidden=true;return}
  const n=Object.keys(G.p).filter(k=>isBot(k)&&G.p[k].hp<=0).length,t=dr.e||(dr.s<0?0:G.t-dr.s);$('rt').textContent=tijd(t);const k=[n,dr.s<0,beste(),rival].join();if(k!==drK){drK=k;$('rn').textContent=dr.s<0?'Ren door de groene poort':`Doelen ${n} van ${DUMMY.length}`+(rival?`, te kloppen ${tijd(rival)}`:beste()?`, beste ${tijd(beste())}`:'')}
  if(dr.e&&!dr.show){dr.show=1;const rec=!dr.old||dr.e<dr.old,m=MED.find(m=>dr.e<=m[0]),win=rival&&dr.e<rival;[523,659,784,1047].slice(0,rec?4:2).forEach((f,i)=>setTimeout(()=>beep(f,.3,'triangle',f,.1),i*120));if(rec)speak('win',4);
    $('bw').textContent=win?'Uitdaging gewonnen!':rec?'Nieuwe beste tijd!':'Klaar!';$('bd').textContent=tijd(dr.e)+' s';$('bm').textContent=[m?m[1]:'Nog geen medaille',dr.mis?`${dr.mis} ${dr.mis>1?'doelen':'doel'} gemist, ${dr.mis*2} s straf`:'Alle doelen geraakt',!rec?`Beste tijd ${tijd(dr.old)} s`:'',!m||m!==MED[0]?`${m?MED[MED.indexOf(m)-1][1]:'Brons'} is ${m?MED[MED.indexOf(m)-1][0]:55} s`:''].filter(Boolean).join('. ')+'.';$('bt2').hidden=false;document.exitPointerLock?.()}}
// Boog van de granaat terwijl je hem vasthoudt.
const arcM=new T.MeshBasicMaterial({color:rgb('#ff4a1c')}),arcO=Array.from({length:16},()=>{const o=new T.Mesh(GEO.ball,arcM);o.scale.setScalar(3.2);o.visible=false;o.frustumCulled=false;scene.add(o);return o});
function arc(){const p=G.p[me],c=cookT?performance.now()-cookT:0,on=playing&&p?.hp>0&&c>130;$('nade').style.setProperty('--f',on?clamp((c-150)/1200,0,1):0);if(!on){if(arcO[0].visible||arcO.on){arcO.on=0;for(const o of arcO)o.visible=false}return}arcO.on=1;
  const v=clamp((p.ad||500)*1.02,170,900),n={x:p.x+Math.cos(p.a)*20,y:p.y+Math.sin(p.a)*20,h:p.h+62,vx:Math.cos(p.a)*Math.cos(p.b)*v,vy:Math.sin(p.a)*Math.cos(p.b)*v,vh:Math.sin(p.b)*v+210},l=1.5-Math.max(0,c-150)/1000,dt=1/40;let t=0,i=0;
  for(const o of arcO){if(t>l){o.visible=false;continue}o.visible=true;o.position.set(n.x,n.h,n.y);o.scale.setScalar(clamp(hyp(n.x-camera.position.x,n.y-camera.position.z)*.011,1.6,8));for(let j=0;j<4&&t<=l;j++,t+=dt){n.vh-=1050*dt;if(solid(n.x+n.vx*dt,n.y,5,n.h))n.vx*=-.45;else n.x+=n.vx*dt;if(solid(n.x,n.y+n.vy*dt,5,n.h))n.vy*=-.45;else n.y+=n.vy*dt;const h=n.h+n.vh*dt;if(h<5||solid(n.x,n.y,5,h)){n.vh*=-.38;n.vx*=.68;n.vy*=.68;if(h<5)n.h=5}else n.h=h}}}
let hudT=0,spawn0=-1,ow0=[-1,-1],solo1=0,vs={},life=0,best=0;
const marksZ=[0,1].map(()=>{const e=document.createElement('div');e.className='zm';$('zones').append(e);return e});
// Letters boven de pleinen, zodat je altijd weet waar je heen moet.
function flagMarks(){const t=G.p[me]?.tm||0,c=hasFlag(me),o=camera.position;marksZ.forEach((e,i)=>{const n=i?1-t:t,p=G.p[me];let q=flagAt(n),ic='flag',col=tcol(n);if(i&&c){q=[...base(t),0];ic='home';col='#ffce3d'}
    const d=hyp(q[0]-(p?.x||0),q[1]-(p?.y||0)),a=wrap(Math.atan2(q[1]-o.z,q[0]-o.x)-yaw),far=Math.abs(a)>1,key=ic+Math.round(d/50);e.hidden=d<110;if(e.hidden)return;if(e.dataset.k!==key){e.dataset.k=key;e.innerHTML=icon(ic)+`<small>${Math.round(d/25)} m</small>`}
    V1.set(q[0],q[2]+150,q[1]).project(camera);const x=far?a>0?W-36:36:clamp((V1.x+1)/2*W,36,W-36),y=far?H*.34:clamp((1-V1.y)/2*H,H*.2,H*.55);e.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;e.style.setProperty('--c',col);e.classList.toggle('hot',!!(i&&c)||G.fl[n].s>0)})}
function zoneMarks(){const on=G.m===2&&G.ph===1&&!waitT();$('zones').hidden=!on;if(on)flagMarks()}
lastPh=-1,lastMv=0;
function hud(now){
  counting();  const p=G.p[me],up=p?.hp>0;track();{const l=p?.rl>0;if(l!==rl0){rl0=l;if(up){if(l){if(!smp('out',.4)){noise(.05,2400,.2,'bandpass');setTimeout(()=>noise(.06,1100,.22),130)}}else if(!smp('in',.45)){noise(.05,1500,.22);setTimeout(()=>noise(.04,3400,.2,'bandpass'),80)}}}}if(killT&&now>killT){killT=0;$('kill').hidden=true}$('aim').hidden=!up||G.ph===2;$('pads').hidden=!up||!touch;$('dir').hidden=!(up&&G.ph===1);if(up&&G.ph===1){const z=storm(G.t),o=hyp(p.x-z.nx,p.y-z.ny)>z.nr;$('dir').hidden=!o;if(o){$('dir').firstChild.style.transform=`rotate(${Math.atan2(z.ny-p.y,z.nx-p.x)-yaw}rad)`;$('dir').lastChild.textContent=Math.round((hyp(p.x-z.nx,p.y-z.ny)-z.nr)/25)+' m'}}if(G.ph===2&&locked())document.exitPointerLock();
  if(p){if(p.hp>lastHp+9&&lastHp>0||p.sh>lastSh+1)beep(520,.22,'sine',1040,.07);lastSh=p.sh;if(lastHp<=0&&p.hp>0&&G.m||p.hp>0&&spawn0!==G.sd+G.cp[0]/99&&G.ph===1){spawn0=G.sd+G.cp[0]/99;const z=G.m===2?flagAt(1-p.tm):HOME[1^p.tm^(G.sd&1)],w=route(p,...z);if(G.m){yaw=Math.atan2(w[1]-p.y,w[0]-p.x);tilt=.12;pend[0]=pend[1]=0;cam.x=p.x;cam.y=p.y;cam.h=p.h;scope=duck=autoRun=false;foot=[-1,-1];slot=0}}if(p.hp<lastHp){flash=1;shake=Math.min(1,shake+.5);beep(130,.13,'sine',50,.4);noise(.05,1400,.16);buzz(35)}lastHp=p.hp}
  if(evN!==null)for(const[n,k,v,w]of G.e)if(n>evN){const V=info(v).n;feed.push([now,k?info(k).n:'',V,w,k===me||v===me,n]);
    if(k)(vs[k]??={})[v]=(vs[k][v]||0)+1;if(k===me){if(v!==me)killed(V,v,w);life++;best=Math.max(best,life);}if(v===me){life=0;foe1=k}if(k)moment(k,v,w,now);if(v===me&&G.m)toast(k?`${info(k).n} schakelde je uit`:'Je bent uitgeschakeld',now,2600);else if(v===me)toast(k?`${info(k).n} schakelde je uit, je werd ${p?.pl||''}e`:`De storm kreeg je, je werd ${p?.pl||''}e`,now,5000)}
  sprees(now);evN=G.en;feed=feed.filter(f=>now-f[0]<6000).slice(-4);
  if(now-hudT<120)return;hudT=now;$('fps').hidden=!set.f;if(set.f)$('fps').textContent=Math.round(fps)+' fps, '+Math.round(scale*100)+'%';if(toastT&&now>toastT){toastT=0;$('toast').textContent=''}
  if(G.ph!==lastPh){if(G.ph===2&&lastPh===1&&p){tot.n++;tot.k+=p.k;if(p.pl===1)tot.w++;gain(20,'meegespeeld');if(p.pl===1)gain(50,'gewonnen');speak(p.pl===1?'win':'lose',4);if(p.pl===1)[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.3,'triangle',f,.09),i*130))}lastPh=G.ph;if(G.ph===1){vs={};life=best=0;ow0=[-1,-1];solo1=0;fl0=null;gained=0;rec=[];shotL=[];kilL=[];clip=pendC=rp=null;endAt=0;slo=0;st0={};cnt0=9;again=false;if(!waitT())cnt0=0}if(G.ph!==2)again=false}
  flagNews(now,p);if(G.m===1&&G.ph===1){const w=G.ow[0],t=p?.tm||0,n=G.cp[0];
    if(w!==ow0[0]){if(w>=0){const mine=w===t;if(mine)gain(15,'ronde gewonnen');[mine?523:330,mine?784:247].forEach((f,j)=>setTimeout(()=>beep(f,.3,'triangle',f,.13),j*140));speak('score',2)}else if(ow0[1]>0&&ow0[1]!==n){cnt0=9;solo1=0;streak=streakT=0;deaths={}}ow0=[w,n]}
    ow0[1]=n;if(up&&w<0&&!waitT()&&!solo1&&alive(t).length===1&&alive(1-t).length){solo1=1;const v=alive(1-t).length;toast(v>1?`Jij alleen tegen ${v}!`:'Een tegen een!',now,2200);beep(392,.3,'triangle',392,.12)}}
  {const on=!!G.m&&G.ph>0;$('tb').hidden=!on||G.m===3;$('stat').classList.toggle('tm',!!G.m);if(on){const t=p?.tm||0,LM=G.m===1?RLIM:LIM,l=Math.max(0,Math.ceil(LM-G.t));$('t0').textContent=Math.floor(G.sc[t]);$('t1').textContent=Math.floor(G.sc[1-t]);{const w=G.m===2?CAPS:WIN;$('b0').style.width=G.sc[t]/w*100+'%';$('b1').style.width=G.sc[1-t]/w*100+'%'}{const q=Math.min(LM,l);$('tt').textContent=G.ph!==1?'':G.m===2&&G.t>=LIM?'Extra '+Math.max(0,Math.ceil(LIM+60-G.t)):Math.floor(q/60)+':'+String(q%60).padStart(2,'0')}
    if(G.m===2)[0,1].forEach(i=>{const e=$('z'+i),n=i?1-t:t,f=G.fl[n];put('z'+i,'f'+f.s,icon('flag'),(i?'Hun':'Jullie')+' vlag '+['op zijn plek','gepakt','gevallen'][f.s]);e.style.setProperty('--c',tcol(n));e.style.setProperty('--f',tcol(n));e.style.setProperty('--p',f.s===2?f.t/15*100+'%':f.s?'0%':'100%');e.classList.toggle('in',f.s>0)});
    else[0,1].forEach(i=>{const n=alive(i?1-t:t).length,e=$('z'+i);put('z'+i,'n'+n,n,(i?'Tegenstanders':'Teamgenoten')+' over: '+n);e.style.setProperty('--c','#fff');e.style.setProperty('--f',TCOL[i]);e.style.setProperty('--p',n*20+'%');e.classList.toggle('in',n===1)})}
    const dead=G.m&&G.ph===1&&p&&!up;$('back').hidden=!dead||G.m===1&&G.ow[0]>=0;$('back').classList.toggle('kijk',G.m===1);if(dead)$('bt').textContent=G.m===1?`Wacht op de volgende ronde${G.p[follow]?.hp>0?'. Je kijkt mee met '+info(follow).n:''}`:'Terug over '+Math.max(1,Math.ceil(p.rs))}$('hud').classList.toggle('over',G.ph===2)
  $('team').hidden=!(G.m&&p&&G.ph<2);{const n=G.m===3?'Opnieuw beginnen':'Wissel van team';if($('team').title!==n){$('team').title=n;$('team').setAttribute('aria-label',n);$('team').innerHTML=icon(G.m===3?'rel':'swap')}}
  const z=storm(G.t),live=Object.values(G.p).filter(o=>o.hp>0).length;
  if(G.ph===1&&z.mv!==lastMv){lastMv=z.mv;if(z.mv&&z.left)toast('De storm komt dichterbij',now)}
  $('alive').textContent=live;$('kills').textContent=p?.k||0;$('zone').textContent=G.ph===1?Math.ceil(z.left):'';{const k=G.ph!==1?'wait':z.mv?'storm':'clock';put('zt',k,icon(k),{wait:'wachten',storm:'storm krimpt',clock:'tot storm'}[k])}
  const fk=feed.map(f=>f[5]).join();if(fk!==$('feed').dataset.k){$('feed').dataset.k=fk;$('feed').replaceChildren(...feed.map(f=>{const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span'),g=document.createElement('i');a.textContent=f[1];b.textContent=f[2];g.innerHTML=f[1]?gunIcon(f[3]<0?0:f[3]):icon('storm');l.append(a,g,b);if(f[4])l.className='me';return l}))}
  $('start').hidden=!(room&&hosting&&G.ph===0);if(room)$('code').hidden=G.ph===1;if(room&&G.ph===0)toast(hosting?`${Object.keys(who).length} in de kamer. Nodig vrienden uit met de link`:'Wachten tot het potje start',now,300);
  else if(room&&!p)toast('Je kijkt mee en speelt het volgende potje',now,300);
  $('self').hidden=!(p?.hp>0);
  if(p){$('hp').style.width=p.hp+'%';$('sh').style.width=p.sh+'%';$('hn').textContent=Math.ceil(p.hp);$('sn').textContent=Math.ceil(p.sh);$('hp').parentNode.classList.toggle('low',p.hp<30);
    for(const n of[0,1]){const e=$('s'+n),w=foot[n],on=n===slot,am=on?p.am:p.oa;e.classList.toggle('on',on);e.classList.toggle('no',!(w>=0));if(w>=0){put('s'+n,w+'/'+am,gunIcon(w)+`<b>${am}</b>`,GUN[w].n);e.style.setProperty('--r',RAR[w]);e.classList.toggle('few',am<=GUN[w].m*.25)}else put('s'+n,'-','','Leeg vak')}
    const i=itemAt(p);$('take').hidden=!(i>=0&&G.ph<2);if(i>=0){put('take','c'+touch,(touch?'':'<b>E</b>')+icon('chest'),'Open kist');$('take').style.setProperty('--r','#ffce3d')}put('nade','n'+p.ng,icon('nade')+`<b>${p.ng}</b>`,'Granaat gooien');$('nade').classList.toggle('no',!(p.ng>0));$('knife').hidden=!(up&&G.ph===1&&stabAt(p,me));$('ngc').hidden=touch||!up;if(!touch)put('ngc','g'+p.ng,icon('nade')+`<b>${p.ng}</b>`);$('rel').classList.toggle('on',p.rl>0);$('zoom').classList.toggle('on',scope);$('duck').classList.toggle('on',duck);{const k=up&&(p.sp||p.sl>0||p.air)?'slide':'duck';put('duck',k,icon(k),k==='slide'?'Sliden':'Bukken')}const cd=M.loot.reduce((a,l,i)=>G.k[i]==='c'?Math.min(a,hyp(l[0]-p.x,l[1]-p.y)):a,999);if(cd<420&&Math.random()<.3)beep(1400+Math.random()*1200,.5,'sine',1900,.03*(1-cd/420))}
  {const e=endAt?now-endAt:-1,late=G.ph===2&&G.t>PAUSE-9;$('rep').hidden=!rp;$('hud').classList.toggle('kino',!!rp);$('end').hidden=G.ph!==2||e<SHOW*1000&&!late;$('fin').hidden=G.ph!==2||!endAt||!$('end').hidden}
  if(G.ph===2){
    // Eindscherm: uitslag, beste speler, lijst per team, en wie jou het vaakst te pakken had.
    const r=ranked(),t=p?.tm||0,li=(id,q)=>{const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('b'),c=document.createElement('b');a.textContent=info(id).n;b.textContent=q.k;c.textContent=G.m?q.d:q.pl+'e';l.append(a,b,c);if(id===me)l.className='me';return l};
    if(r[0])$('win').textContent=G.m?p?.pl===1?'Gewonnen!':'Verloren':r[0][0]===me?'#1 Jij wint!':info(r[0][0]).n+' wint!';{const g=p?.pl===1;$('end').classList.toggle('gold',g);put('fin',G.sd+'/'+g,`<b>${G.m?g?'Gewonnen!':'Verloren':g?'Jij wint!':'Einde'}</b><span>${G.m?`${Math.floor(G.sc[t])} - ${Math.floor(G.sc[1-t])}`:r[0]?'':''}</span>`);$('fin').classList.toggle('gold',g);const[lv,x,n]=level();put('xp',tot.x+'',`<b class="lv">${lv}</b><div class="xb"><i style="width:${x/n*100}%"></i></div><span>+${gained}</span>`)}
    $('score').hidden=!G.m;$('score').innerHTML=`<b>${Math.floor(G.sc[t])}</b> - <b>${Math.floor(G.sc[1-t])}</b>`;
    const top=(o,f)=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0],mv=G.m?r[0]:[...r].sort((a,b)=>b[1].k-a[1].k)[0],prey=top(vs[me]||{}),nem=top(Object.fromEntries(Object.entries(vs).filter(([k])=>k!==me&&vs[k][me]).map(([k,o])=>[k,o[me]]))),L=[];
    if(mv)L.push(['Beste speler',mv[0]===me?'Jij!':info(mv[0]).n]);if(prey)L.push(['Jouw favoriete doelwit',info(prey[0]).n+' '+prey[1]+'x']);if(nem&&G.m)L.push(['Had jou te pakken',info(nem[0]).n+' '+nem[1]+'x']);if(best>1)L.push(['Beste reeks',best+' op rij']);
    $('facts').replaceChildren(...L.map(([a,b])=>{const d=document.createElement('div'),x=document.createElement('span'),y=document.createElement('b');x.textContent=a;y.textContent=b;d.append(x,y);return d}));
    $('rank').className=G.m?'two':'';$('rank').replaceChildren(...(G.m?[t,1-t].map((g,i)=>{const o=document.createElement('ol');o.className='t'+i;o.append(...r.filter(e=>e[1].tm===g).slice(0,6).map(e=>li(...e)));return o}):[(()=>{const o=document.createElement('ol');o.append(...r.slice(0,5).map(e=>li(...e)));return o})()]));
    const hum=Object.keys(who),yes=hum.filter(k=>k===me?again:who[k].ag).length;$('again').textContent=again&&hum.length>1?`Wachten op ${hum.length-yes}`:'Nog een keer';$('again').disabled=again;$('next').textContent='Gaat vanzelf verder over '+Math.max(0,Math.ceil(PAUSE-G.t));
    if(hosting&&hum.length&&yes===hum.length&&G.t>.5){again=false;restart()}}
}
let mapT=0,last=performance.now(),acc=0;
// De regels lopen op 60 stappen per seconde. Het beeld tekent er vloeiend tussenin, ook op 120 of 144 Hz.
// Correcties van de host worden uitgesmeerd in plaats van dat een speler verspringt.
function tween(t,dt){
  const al=clamp(acc*60,0,1),fade=Math.exp(-11*dt),keep=[];
  for(const k in G.p){const p=G.p[k];keep.push([p,p.x,p.y,p.h]);if(p.px!==undefined&&hyp(p.x-p.px,p.y-p.py)<60){p.x=mix(p.px,p.x,al);p.y=mix(p.py,p.y,al);p.h=mix(p.pz,p.h,al)}
    if(p.ox!==undefined){p.ox*=fade;p.oy*=fade;p.oh*=fade;p.x+=p.ox;p.y+=p.oy;p.h=Math.max(0,p.h+p.oh)}}
  const b=(1-al)/60;for(const o of B){o.x-=o.vx*b;o.y-=o.vy*b;o.h-=o.vh*b}
  const kp=[];replay(t*1000,dt,kp);podium(t,kp);try{draw(t,dt)}finally{if(kp.b)B=kp.b;for(const[p,o]of kp)Object.assign(p,o);for(const[p,x,y,h]of keep){p.x=x;p.y=y;p.h=h}for(const o of B){o.x+=o.vx*b;o.y+=o.vy*b;o.h+=o.vh*b}}
}
function tick(now){
  const rdt=(now-last)/1000,dt=clamp(rdt,0,.25);last=now;net(now);roster();readInput(dt);
  {acc+=dt*(room?1:sloK());while(acc>=1/60){acc-=1/60;for(const k in G.p){const p=G.p[k];p.px=p.x;p.py=p.y;p.pz=p.h;}step(1/60,hosting)}}
  if(playing)zoneMarks();if(playing&&now-mapT>(coarse?80:45)){mapT=now;minimap()}
  film(now);if(playing){hud(now);courseHud(now)}else if(G.p.me)G.p.me.sh=0;/* eerst de scherpte, dan tekenen: andersom flitst het beeld zwart */pace(rdt,now);tween(now/1000,dt);
}
// Telefoons blijven koel, maar wel gelijkmatig: bij 120 Hz tekent het spel elk tweede beeld, bij 60 en 90 Hz elk beeld. Nooit om en om wel en niet, want dat ziet eruit als haperen.
let tel=0,vorig=0,schermHz=60;const gaten=[];function loop(now){requestAnimationFrame(loop);const g=now-vorig;vorig=now;if(g>3&&g<60){gaten.push(g);if(gaten.length>=50){schermHz=1000/gaten.sort((a,b)=>a-b)[15];gaten.length=0}}
  const c=maxFps(),n=c?Math.max(1,Math.floor(schermHz/(c-3))):1;stand=c?Math.min(c,schermHz/n):60;if(++tel<n)return;tel=0;tick(now)}

/* ---------- menu ---------- */
let color=Math.floor(Math.random()*8);
const myName=()=>$('name').value.trim()||'Speler',keep=()=>{try{localStorage.storm=JSON.stringify({n:$('name').value,c:color})}catch{}};
try{const s=JSON.parse(localStorage.storm||'{}');$('name').value=s.n||'';if(s.c>=0&&s.c<8)color=s.c}catch{}
const NAMES=['Rood','Geel','Blauw','Paars','Roze','Bruin','Wit','Grijs'];
$('colors').innerHTML=COL.map((x,i)=>`<button style="background:${x}" aria-label="${NAMES[i]}" aria-pressed="${i===color}"></button>`).join('');
[...$('colors').children].forEach((b,i)=>b.onclick=()=>{color=i;[...$('colors').children].forEach((o,j)=>o.setAttribute('aria-pressed',i===j));keep()});
$('name').oninput=keep;
const mk=()=>{lay();enter(Array.from({length:4},()=>'BCDFGHJKLMNPRSTVWXZ'[Math.floor(Math.random()*19)]).join(''),set.op&&!inClaude)};
// Op Android kan de browser echt draaien en het hele scherm gebruiken. Andere telefoons krijgen de gedraaide pagina.
async function lay(){if(!coarse||inClaude||!/Android/.test(navigator.userAgent)||!document.fullscreenEnabled||document.fullscreenElement)return;try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation?.lock?.('landscape')}catch{}}
const MODEI=['crown','zones','flag'];
function roomList(all){if($('rooms').hidden)return;const seen=new Set(),L=(all||[]).map(r=>({c:String(r?.c),n:String(r?.n||'').slice(0,14)||'Speler',p:clamp(num(r?.p)|0,1,MAX),m:clamp(num(r?.m)|0,0,2),h:num(r?.h)})).filter(r=>/^[BCDFGHJKLMNPRSTVWXZ]{4}$/.test(r.c)&&!seen.has(r.c)&&seen.add(r.c)).sort((a,b)=>(a.p>=MAX)-(b.p>=MAX)||b.p-a.p).slice(0,30);
  $('lmsg').textContent=all===null?'De lijst laden lukt nu niet. Je kunt wel zelf een kamer maken.':all===undefined?'Kamers zoeken…':L.length?'':'Er is nu geen open kamer. Maak er zelf een!';
  $('list').replaceChildren(...L.map(r=>{const l=document.createElement('li'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small'),k=document.createElement('button');l.innerHTML=icon(MODEI[r.m]);b.textContent='Kamer van '+r.n;s.textContent=`${MODE[r.m]}, ${r.p} van ${MAX}`+(r.h===0?', wacht op start':'');k.textContent=r.p>=MAX?'Vol':'Meedoen';k.disabled=r.p>=MAX;k.onclick=()=>{lay();enter(r.c)};d.append(b,s);l.append(d,k);return l}))}
const watching=on=>{$('rooms').hidden=!on;$('lmsg').hidden=inClaude;if(on&&!inClaude){roomList();window.stormNet?window.stormNet.watch(roomList):roomList(null)}else window.stormNet?.watch?.(null)};
$('online').onclick=()=>watching(true);$('rd').onclick=()=>watching(false);$('opn').checked=!!set.op;$('opn').onchange=e=>{set.op=e.target.checked;store('storm-set',set)};$('codes').hidden=!inClaude;$('opl').hidden=inClaude;
$('make').onclick=mk;
const joinIt=()=>{const v=$('join').value.trim().toUpperCase();if(/^[A-Z]{4}$/.test(v))enter(v);else $('lmsg').hidden=false,$('lmsg').textContent='Een kamercode heeft vier letters.'};
$('go').onclick=joinIt;$('join').onkeydown=e=>{if(e.key==='Enter')joinIt()};
$('solo').onclick=()=>{lay();begin()};const oefen=()=>{lay();begin(3)};$('baan').onclick=oefen;$('bo').onclick=e=>{e.target.blur();drill()};$('bx').onclick=()=>leave();$('bs').onclick=async e=>{e.target.blur();const url=location.href.split('#')[0]+'#baan-'+Math.round(dr.e*10),text=`Ik deed de Rushtown-baan in ${tijd(dr.e)} seconden. Ben jij sneller?`;if(touch&&navigator.share&&!inClaude){try{await navigator.share({title:'Rushtown',text,url});return}catch(x){if(x.name==='AbortError')return}}try{await navigator.clipboard.writeText(text+(inClaude?'':' '+url));e.target.textContent='Gekopieerd!';setTimeout(()=>e.target.textContent='Daag uit',1600)}catch{toast('Delen lukt hier niet',performance.now())}};
$('out').onclick=leave;$('take').onclick=e=>{e.target.blur();grab()};
$('again').onclick=e=>{e.target.blur();again=true};$('team').onclick=e=>{e.currentTarget.blur();if(G.m===3){drill();return}cT++;if(hosting)other(me);toast('Je wisselt van team',performance.now(),1500)};
const KAART=['Wisselt','Stad','Haven'],kaart=()=>{$('kaart').lastChild.textContent='Kaart: '+KAART[set.mp].toLowerCase();$('kaart').title='Kaart: '+KAART[set.mp]};$('kaart').onclick=e=>{set.mp=(set.mp+1)%3;store('storm-set',set);kaart();e.currentTarget.blur()};kaart();
const modes=()=>{for(const n of[0,1,2])$('m'+n).setAttribute('aria-pressed',set.gm===n);};for(const n of[0,1,2])$('m'+n).onclick=()=>{set.gm=n;store('storm-set',set);modes()};modes();
// Wapen kiezen: in het menu en terwijl je wacht tot je terugkomt.
const arms=()=>{for(const b of document.querySelectorAll('.arm'))b.setAttribute('aria-pressed',+b.dataset.w===set.lw)},pick=w=>{set.lw=w;store('storm-set',set);say({lw:w});arms();buzz(8)};
for(const box of[$('ba'),$('sa2')])for(const w of[1,2,3]){const b=document.createElement('button');b.className='arm';b.dataset.w=w;b.innerHTML=gunIcon(w)+`<span>${GUN[w].n}</span>`;b.style.setProperty('--r',RAR[w]);b.onclick=()=>{pick(w);b.blur()};box.append(b)}arms();
addEventListener('keydown',e=>{const m=/^Digit([123])$/.exec(e.code);if(playing&&m&&G.m&&!(G.p[me]?.hp>0))pick(+m[1])});
// Hoeden: je verdient ze met niveaus.
function hats(){const l=level()[0];$('hats').replaceChildren(...HATS.map(([n,q],i)=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',set.ht===i);if(q>l){b.disabled=true;b.innerHTML=icon('lock')+`<span>${n}<br>niveau ${q}</span>`}b.onclick=()=>{set.ht=i;store('storm-set',set);who.me&&(who.me.ht=i);hats()};return b}))}
const sheet=(id,o)=>{$(id).hidden=!o};$('look').onclick=()=>{hats();arms();sheet('dress',true)};$('dd').onclick=()=>sheet('dress',false);$('how').onclick=()=>sheet('help',true);$('hd').onclick=()=>sheet('help',false);
$('start').onclick=e=>{e.target.blur();if(hosting&&G.ph===0)restart()};
const openSet=o=>{$('sets').hidden=!o;if(o){document.exitPointerLock?.();keys.clear();mouse.d=false}};$('gear').onclick=e=>{e.target.blur();openSet(true)};$('gear2').onclick=()=>openSet(true);$('done').onclick=()=>openSet(false);
$('sm').value=set.m;$('sv').value=set.v;$('sq').value=set.q;$('sb').value=set.b;$('sf').checked=!!set.f;$('szu').checked=!!set.zu;$('szu').onchange=e=>{set.zu=e.target.checked;store('storm-set',set)};$('sf').onchange=e=>{set.f=e.target.checked;store('storm-set',set)};
$('sm').oninput=e=>{set.m=+e.target.value;store('storm-set',set)};$('sv').oninput=e=>{set.v=+e.target.value;store('storm-set',set)};$('sb').onchange=e=>{set.b=+e.target.value;store('storm-set',set)};
for(const[id,k]of[['sa','a'],['st','af'],['smu','mu'],['scm','cm']]){$(id).checked=!!set[k];$(id).onchange=e=>{set[k]=e.target.checked;store('storm-set',set)}}
big();$('sz').value=set.z;$('sz').oninput=e=>{set.z=+e.target.value;big();store('storm-set',set)};
$('sq').onchange=e=>{set.q=e.target.value;store('storm-set',set);$('qn').hidden=false};
// Volledig scherm en liggend, waar het toestel dat toelaat (iPhone kent dit niet).
$('full').onclick=async e=>{e.target.blur();try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation?.lock?.('landscape')}}catch{}};
addEventListener('fullscreenchange',()=>{$('full').hidden=!!document.fullscreenElement||!touch||!document.fullscreenEnabled});
const stat=()=>{const[l,x,n]=level();$('lv').textContent=l;$('lx').style.width=x/n*100+'%';$('tot').textContent=tot.n?`${tot.w} gewonnen, ${tot.k} uitgeschakeld`:'Win potjes en verdien hoeden'};stat();
const linkTo=()=>location.href.split('#')[0]+'#kamer-'+code.toLowerCase();
$('code').onclick=async e=>{e.target.blur();const now=()=>performance.now();
  if(!inClaude&&touch&&navigator.share){try{await navigator.share({title:'Rushtown',text:'Speel mee in Rushtown!',url:linkTo()});return}catch(x){if(x.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(inClaude?code:linkTo());toast(inClaude?'Code gekopieerd':'Link gekopieerd, stuur hem naar je vrienden',now())}catch{toast('Kamercode: '+code,now(),6000)}};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({code,n:$('name').value,j:$('join').value}));
const boot=d=>{if(d?.n)$('name').value=d.n;const h=/^#kamer-([a-z]{4})$/.exec(location.hash);$('join').value=d?.j||(h?h[1].toUpperCase():'');if(h&&!inClaude){$('inv').hidden=false;$('inv').onclick=()=>{lay();enter(h[1].toUpperCase())}}if(d?.code)enter(d.code);const b=/^#baan-(\d{2,4})$/.exec(location.hash);if(b){rival=+b[1]/10;$('msg').textContent=`Uitdaging: doe de oefenbaan sneller dan ${tijd(rival)} seconden`;$('baan').classList.add('hot')}};
hot?.ready?hot.ready(boot):boot(hot?.data);
setTimeout(warm,700);
window.__g=()=>({jump,G,me,hosting,M,step,B,look:(y,t)=>{yaw=y;tilt=t;pend[0]=pend[1]=0},cam:()=>({x:camera.position.x,y:camera.position.z,h:camera.position.y,d:cam.d,yaw,tilt}),dbg:()=>({foe,onFoe:!!onFoe,fire,scope,duck,autoRun,slot,foot,scale,ac:ac?.state}),gl,room,post:POST,scene,GEO});
requestAnimationFrame(loop);
}
