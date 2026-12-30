// Festival themes: index.html-ഉം admin.html-ഉം ഇത് ഉപയോഗിക്കുന്നു
(()=>{
// name: [[ആശംസ, ചെറുവരി], banner art, effect നിറങ്ങൾ, ink, panel, red, gold]
const T={
christmas:[["Merry Christmas","ക്രിസ്മസ് ആശംസകൾ"],["🎅","🎄","🎁"],["#ffffff","#d6ecff"],"#07170f","#0d2418","#c8102e","#f2c566"],
onam:[["ഓണാശംസകൾ","Happy Onam"],["🌼","🛶","🌺"],["#ffd23f","#ff7a1a","#ffffff","#e8344e","#c43bd1"],"#14200c","#1f2f12","#c2560c","#ffd23f"],
vishu:[["വിഷു ആശംസകൾ","Happy Vishu"],["🌼","🪔","🎆"],["#ffdd2d","#ffc400","#fff07a"],"#161004","#241b08","#8a6a00","#ffdd2d"],
eid:[["ഈദ് മുബാറക്","Eid Mubarak"],["🏮","🌙","🕌"],["#e8cf8a","#ffffff"],"#041a1c","#08282b","#0f7a63","#e8cf8a"],
diwali:[["ദീപാവലി ആശംസകൾ","Happy Diwali"],["🪔","🎆","🪔"],["#ffb627","#ff5a1f","#ff3ea5","#6be36b","#35d6e8"],"#160a1f","#241233","#b83b00","#ffb627"],
holi:[["ഹോളി ആശംസകൾ","Happy Holi"],["🎨","🥳","💦"],["#ff3ea5","#35d6e8","#ffd23f","#6be36b","#9d4bff"],"#120b22","#1d1236","#c2187a","#35d6e8"],
independence:[["സ്വാതന്ത്ര്യദിനാശംസകൾ","Jai Hind"],["🕊️","🇮🇳","🕊️"],["#ff9933","#ffffff","#138808"],"#0a1024","#121b3a","#c65d00","#5fd07a"],
newyear:[["Happy New Year","പുതുവത്സരാശംസകൾ"],["🎉","🎆","🥳"],["#ffd86b","#ffffff","#9d86ff","#ff5a8a","#35d6e8"],"#07071a","#10102b","#5b3fd6","#ffd86b"]};

const css=document.createElement("style");
const deco={christmas:["🎄","🎅 🎄 ☃️ 🎁 🔔"],onam:["🌼","🌺 🌼 🛶 🌼 🌺"],vishu:["🌻","🌻 🪔 🌾 🪔 🌻"],eid:["🌙","🕌 🌙 ✨ 🌙 🏮"],diwali:["🪔","🪔 🪔 🪔 🪔 🪔"],holi:["🎨","🎨 💦 🥳 💦 🎨"],independence:["🇮🇳","🕊️ 🇮🇳 🕊️"],newyear:["✨","🎉 🎆 🥂 🎆 🎉"]};
css.textContent=Object.entries(T).map(([k,t])=>`:root[data-theme=${k}]{--ink:${t[3]};--panel:${t[4]};--red:${t[5]};--gold:${t[6]}}
:root[data-theme=${k}] section h2::after{content:" ${deco[k][0]}";font-size:.55em;vertical-align:middle}
:root[data-theme=${k}] footer::before{content:"${deco[k][1]}";display:block;font-size:26px;margin-bottom:18px;animation:fxblink2 2.2s ease-in-out infinite}
:root[data-theme=${k}] nav{border-bottom:3px solid transparent;border-image:repeating-linear-gradient(90deg,var(--gold) 0 18px,var(--red) 18px 36px) 1}`).join("")+`
#fx{position:fixed;inset:0;pointer-events:none;z-index:15}
#fx canvas{width:100%;height:100%;display:block}
:root[data-theme=christmas] section{box-shadow:inset 0 10px 18px -12px #fff9}
:root[data-theme=onam] section{box-shadow:inset 0 3px 0 -1px #ffd23f55}
.fest{position:relative;overflow:hidden;text-align:center;padding:52px 16px 30px;color:#fff;background:linear-gradient(120deg,var(--red),var(--panel),var(--gold),var(--red));background-size:300% 300%;animation:fxflow 9s ease infinite;border-bottom:4px solid var(--gold)}
.fest.has-img{padding:34px 12px 14px;background:var(--panel);animation:none}
.fest .wish{display:block;margin:auto;max-width:min(100%,1000px);max-height:80vh;height:auto;border-radius:14px;box-shadow:0 14px 40px #000a;animation:fxin 1s ease both}
.fest .art{display:flex;justify-content:center;align-items:flex-end;gap:18px;font-size:clamp(48px,14vw,96px);line-height:1.2}
.fest .art span{display:inline-block;animation:fxswing 2.4s ease-in-out infinite;transform-origin:50% 100%}
.fest .art span:nth-child(2){font-size:1.4em;animation:fxpop 2s ease-in-out infinite}
.fest .art span:nth-child(3){animation-delay:-1.2s}
.fest b{display:block;font:800 italic clamp(24px,7vw,72px)/1.35 'Playfair Display',Manjari,serif;overflow-wrap:anywhere;text-shadow:0 3px 14px #000a}
.fest small{display:inline-block;font-size:18px;background:#0008;padding:4px 18px;border-radius:30px}
.bulbs{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-around;border-top:2px solid #0009}
.bulbs i{width:11px;height:17px;border-radius:50%;margin-top:4px;background:currentColor;box-shadow:0 0 14px 3px currentColor;animation:fxblink 1.2s ease-in-out infinite}
@keyframes fxin{from{opacity:0;transform:scale(.94)}}
@keyframes fxflow{50%{background-position:100% 100%}}
@keyframes fxswing{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
@keyframes fxpop{50%{transform:scale(1.12) translateY(-6px)}}
@keyframes fxblink{50%{opacity:.3;box-shadow:none}}
@keyframes fxblink2{50%{opacity:.6}}
@media(prefers-reduced-motion:reduce){#fx{display:none}.fest,.fest *,footer::before{animation:none!important}}`;
document.head.append(css);

// ---------- background effects (canvas) ----------
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],TAU=Math.PI*2;
let raf=0;
function run(name,colors,box,k){
 cancelAnimationFrame(raf);box.replaceChildren();
 if(!name||!k||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 const c=document.createElement("canvas"),x=c.getContext("2d");box.append(c);
 let W,H,parts=[],rockets=[],last=0,next=0;
 const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0)};
 size();let sw=innerWidth,sh=innerHeight;
 const fireworks=name==="diwali"||name==="newyear";
 const flake=anywhere=>({x:rnd(0,W),y:anywhere?rnd(0,H):name==="independence"?H+20:-20,r:rnd(.5,1),v:rnd(30,80),a:rnd(0,TAU),s:rnd(-2,2),p:rnd(0,TAU),c:pick(colors)});
 const count=Math.round(Math.min(90,Math.max(36,W/11))*k);
 if(!fireworks&&name!=="holi")for(let i=0;i<count;i++)parts.push(flake(true));
 const dot=(px,py,r)=>{x.beginPath();x.arc(px,py,r,0,TAU);x.fill()};
 const oval=(rx,ry)=>{x.beginPath();x.ellipse(0,0,rx,ry,0,0,TAU);x.fill()};
 const draw={
  christmas:p=>{if(p.r>.86){x.strokeStyle="#fff";x.lineWidth=1.4;const R=p.r*9;for(let i=0;i<3;i++){const a=p.a+i*TAU/6;x.beginPath();x.moveTo(-Math.cos(a)*R,-Math.sin(a)*R);x.lineTo(Math.cos(a)*R,Math.sin(a)*R);x.stroke()}}else dot(0,0,p.r*3.6)},
  onam:p=>{x.rotate(p.a);x.scale(Math.cos(p.p)*.6+.45,1);if(p.r>.82){for(let i=0;i<6;i++){x.rotate(TAU/6);x.beginPath();x.ellipse(0,7,4,7,0,0,TAU);x.fill()}x.fillStyle="#ffd23f";dot(0,0,3.5)}else oval(p.r*6,p.r*11)},
  vishu:p=>{x.rotate(p.a);x.scale(Math.cos(p.p)*.6+.45,1);for(let i=0;i<5;i++){x.rotate(TAU/5);x.beginPath();x.ellipse(0,p.r*6,p.r*3.4,p.r*6,0,0,TAU);x.fill()}x.fillStyle="#c97a00";dot(0,0,p.r*2.2)},
  eid:p=>{x.globalAlpha=.25+.75*Math.abs(Math.sin(p.p));const R=p.r*7;x.beginPath();for(let i=0;i<8;i++){const q=i%2?R*.32:R,a=i*TAU/8;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.fill()},
  independence:p=>{x.rotate(p.a);x.scale(1,Math.cos(p.p));x.fillRect(-p.r*5,-p.r*3,p.r*10,p.r*6)}
 };
 function burst(bx,by){
  const col=pick(colors),n=Math.round((W<600?46:70)*(.5+.5*k)),sp=rnd(120,230);
  for(let i=0;i<n;i++){const a=i*TAU/n+rnd(-.05,.05),v=sp*(i%3?1:.55)*rnd(.85,1.1);parts.push({x:bx,y:by,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,c:i%9?col:"#fff"})}
 }
 function step(ts){
  if(!box.isConnected||c.parentNode!==box)return;
  raf=requestAnimationFrame(step);
  if(innerWidth!==sw||Math.abs(innerHeight-sh)>120){sw=innerWidth;sh=innerHeight;size()}
  const dt=Math.min((ts-(last||ts))/1000,.05);last=ts;
  if(fireworks){
   x.globalCompositeOperation="destination-out";x.fillStyle="rgba(0,0,0,.2)";x.fillRect(0,0,W,H);x.globalCompositeOperation="source-over";
   if(ts>next){next=ts+rnd(450,1100)/k;rockets.push({x:rnd(W*.1,W*.9),y:H,to:rnd(H*.12,H*.5)})}
   rockets=rockets.filter(r=>{r.y-=H*.95*dt;x.fillStyle="#ffe7a8";dot(r.x+rnd(-1,1),r.y,2.4);if(r.y>r.to)return true;burst(r.x,r.y);return false});
   parts=parts.filter(p=>{p.vx*=1-1.7*dt;p.vy=p.vy*(1-1.7*dt)+95*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt*.62;x.globalAlpha=Math.max(p.life,0);x.fillStyle=p.c;dot(p.x,p.y,2.2);return p.life>0});
   x.globalAlpha=1;return;
  }
  x.clearRect(0,0,W,H);
  if(name==="holi"){
   if(ts>next){next=ts+rnd(350,800)/k;const bx=rnd(0,W),by=rnd(0,H),col=pick(colors);parts.push({x:bx,y:by,c:col,t:0,d:Array.from({length:34},()=>{const a=rnd(0,TAU),q=Math.pow(Math.random(),.6)*rnd(45,110);return[Math.cos(a)*q,Math.sin(a)*q,rnd(2,11)]})})}
   parts=parts.filter(p=>{p.t+=dt;const grow=1-Math.pow(1-Math.min(p.t/.5,1),3);x.globalAlpha=.6*Math.max(1-p.t/2.4,0);x.fillStyle=p.c;p.d.forEach(([dx,dy,r])=>dot(p.x+dx*grow,p.y+dy*grow+p.t*p.t*6,r*grow));return p.t<2.4});
   x.globalAlpha=1;return;
  }
  const up=name==="independence",still=name==="eid";
  parts.forEach((p,i)=>{
   p.p+=dt*2.2*(still?.8:1);p.a+=p.s*dt*(name==="christmas"?.3:1);
   if(!still){p.y+=(up?-1:1)*p.v*p.r*dt;p.x+=Math.sin(p.p*.7)*22*dt}
   if(p.y>H+24||p.y<-24||p.x<-30||p.x>W+30)parts[i]=p=flake(false);
   x.save();x.translate(p.x,p.y);x.globalAlpha=.85;x.fillStyle=p.c;draw[name](p);x.restore();
  });
  if(still){x.fillStyle="#f6e3a1";x.shadowColor="#f6e3a1";x.shadowBlur=24;const mx=W-54,my=110;x.beginPath();x.arc(mx,my,26,.35*Math.PI,1.65*Math.PI);x.quadraticCurveTo(mx-8,my,mx+Math.cos(.35*Math.PI)*26,my+Math.sin(.35*Math.PI)*26);x.fill();x.shadowBlur=0}
 }
 raf=requestAnimationFrame(step);
}

const el=(t,text,c)=>{const e=document.createElement(t);e.textContent=text||"";if(c)e.className=c;return e};
let shown,shownFx;
// name: theme; image: admin upload ചെയ്ത ആശംസാ ചിത്രം (ഉണ്ടെങ്കിൽ എഴുത്തിന് പകരം അത് കാണിക്കും)
// levels: {fire, other} = 0–100 (admin). പടക്കം default 40, ബാക്കി 100
const level=(v,d)=>(v===undefined||v===""||isNaN(v)?d:Math.min(100,Math.max(0,+v)))/100;
window.setTheme=(name,image="",levels={})=>{
 const k=name==="diwali"||name==="newyear"?level(levels.fire,40):level(levels.other,100);
 const key=name+"|"+image+"|"+k;if(key===shown)return;shown=key;
 const t=T[name],fx=document.getElementById("fx"),box=document.getElementById("fest");
 if(t)document.documentElement.dataset.theme=name;else delete document.documentElement.dataset.theme;
 if(name+k!==shownFx){shownFx=name+k;run(t&&name,t&&t[2],fx,k)}
 box.hidden=!t;box.replaceChildren();box.classList.toggle("has-img",!!image);if(!t)return;
 const bulbs=el("div","","bulbs"),colors=["#ff3b3b","#ffd23f","#3bff7a","#3bc8ff","#ff6bd6"];
 for(let i=0;i<12;i++){const b=el("i");b.style.color=colors[i%5];b.style.animationDelay=(i%3)*.4+"s";bulbs.append(b)}
 box.append(bulbs);
 const words=()=>{const art=el("div","","art");t[1].forEach(x=>art.append(el("span",x)));art.setAttribute("aria-hidden","true");box.append(art,el("b",t[0][0]),el("small",t[0][1]))};
 if(!image)return words();
 const img=el("img","","wish");img.alt=t[0][1]+" – festival wishes from TEAM REXO";
 img.onerror=()=>{img.remove();box.classList.remove("has-img");words()};img.src=image;box.append(img);
};
})();
