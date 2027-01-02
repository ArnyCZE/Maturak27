// simulace: dojde se všude? uhýbají hosté? zasekne se hráč?
const fs = require("fs"), s = fs.readFileSync("pohled.mjs", "utf8");
if (!s.includes("/* POHYB v29 */")) { console.log("sim: bez v29"); return; }
const part = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error("chybi " + a); return s.slice(i, j); };
global.window = {}; (0, eval)(fs.readFileSync("plan.js", "utf8")); const plan = global.window.IDEON_PLAN;
const src = "const S=0.1525,X=(x)=>(x-631)*S,Z=(y)=>(y-422)*S,FG=3.5,HS=3.2,GL=-3.6,P=plan;" + part("const tables = {}", "const ids = Object.keys(tables)") + part("/*WALK-A*/", "/*WALK-B*/") + part("/*CROWD-A*/", "/*CROWD-B*/") + `
const out=[]; const T=Object.keys(tables);
// 1) dosažitelnost pro hráče
const seen=new Map(), key=(x,y,h)=>x+","+y+","+Math.round(h), q=[[631,520,0]]; seen.set(key(631,520,0),1);
for(let i=0;i<q.length;i++){const [x,y,h]=q[i]; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const f=canStand(x+a*0.5,y+b*0.5,h,PR,true); if(f===null)continue; const k=key(x+a*0.5,y+b*0.5,f); if(!seen.has(k)){seen.set(k,1);q.push([x+a*0.5,y+b*0.5,f]);}}}
const nd={}; T.forEach((id)=>{const t=tables[id],tx=t.x/S+631,ty=t.z/S+422; let d=99; for(const n of q) if(Math.abs(n[2]-t.base)<0.6) d=Math.min(d,Math.hypot(n[0]-tx,n[1]-ty)*S); nd[id]=d;});
out.push("stolu "+T.length+", nedosazitelne (>2,1 m): "+T.filter((i)=>nd[i]>2.1).join(", ")+" | bodu "+q.length);
out.push("POI "+POI.map((p)=>canStand(p[0],p[1],p[2])===null?"X":q.some((n)=>Math.hypot(n[0]-p[0],n[1]-p[1])<1&&Math.abs(n[2]-p[2])<1)?"ok":"nedojde").join(" ")+" | NAV uzlu "+NAV.nodes.length);
out.push("cesty hostu "+POI.map((p,i)=>{const f=NAV.field(i);return POI.map((r)=>f[NAV.near(r)[0]]).filter((v)=>v>=1e6).length;}).join(" ")+" (0 = vse propojeno)");
// 2) dav 8 minut s hráčem, který stojí v uličce a potom chodí
const W=Array.from({length:34},(_,i)=>newWalker(i)); let over=0,meOver=0,inB=0,steps=0,stuck=0,minMe=9; const me=[566,430,0];
for(let t=0;t<480;t+=1/30){ me[0]=590+45*Math.sin(t/9); me[1]=428; const mh=canStand(me[0],me[1],0,PR); PPL.length=0; W.forEach((w)=>PPL.push({x:w.x,y:w.y,h:w.h,r:0.19/S,w})); W.forEach((w)=>stepWalker(w,1/30,mh===null?null:me));
 if(t>20&&Math.round(t*30)%10===0){steps++; for(let i=0;i<34;i++){const a=W[i]; if(canStand(a.x,a.y,a.h,RAD*0.7)===null)inB++; const d=Math.hypot(a.x-me[0],a.y-me[1])*S; if(Math.abs(a.h)<1&&mh!==null){minMe=Math.min(minMe,d); if(d<0.3)meOver++;} for(let j=i+1;j<34;j++) if(Math.abs(a.h-W[j].h)<1&&Math.hypot(a.x-W[j].x,a.y-W[j].y)*S<0.3)over++;}}}
out.push("dav: dosazene cile "+W.reduce((a,w)=>a+w.got,0)+", min na hosta "+Math.min(...W.map((w)=>w.got))+", prekryv hostu "+(over/steps).toFixed(3)+" dvojic, s hracem "+(meOver/steps).toFixed(3)+" (nejbliz "+minMe.toFixed(2)+" m), v prekazce "+inB);
// 3) hráč jde šikmo do stolu: sklouzne se?
let sl=0,all=0; T.slice(0,60).forEach((id)=>{const t=tables[id],tx=t.x/S+631,ty=t.z/S+422; for(let a=0;a<12;a++){const g=a*Math.PI/6; let x=tx+Math.cos(g)*12,y=ty+Math.sin(g)*12; if(canStand(x,y,t.base,PR,true)===null)continue; const dir=g+Math.PI+0.5,x0=x,y0=y; let st=0; for(let i=0;i<60;i++){pushOut(x+Math.cos(dir)*0.45,y+Math.sin(dir)*0.45,t.base,PR,true); if(canStand(OUT[0],OUT[1],t.base,PR*0.94,true)===null){st++;continue;} if(Math.hypot(OUT[0]-x,OUT[1]-y)<0.05)st++; x=OUT[0];y=OUT[1];} all++; if(st>25)sl++;}});
out.push("klouzani: uvizlo "+sl+" z "+all); return out;`;
new Function("plan", src)(plan).forEach((l) => console.log("SIM", l));

if (fs.existsSync("show-svetla.cjs")) require("./show-svetla.cjs");
