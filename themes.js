// Festival themes: index.html-ഉം admin.html-ഉം ഇത് ഉപയോഗിക്കുന്നു
(()=>{
// name: [ആശംസ, ചെറുവരി, banner art, വീഴുന്ന രൂപങ്ങൾ, നിറങ്ങൾ, ink, panel, red, gold, മുകളിലേക്ക്?]
const T={
christmas:["Merry Christmas","ക്രിസ്മസ് ആശംസകൾ",["🎅","🎄","🎁"],"❄❅❆",["#fff","#bfe3ff"],"#07170f","#0d2418","#c8102e","#f2c566",0],
onam:["ഓണാശംസകൾ","Happy Onam",["🌼","🛶","🌺"],"✿❀✾",["#ffd23f","#ff7a1a","#fff","#e8344e"],"#14200c","#1f2f12","#c2560c","#ffd23f",0],
vishu:["വിഷു ആശംസകൾ","Happy Vishu",["🌼","🪔","🎆"],"✿❁",["#ffdd2d","#ffc400"],"#161004","#241b08","#8a6a00","#ffdd2d",0],
eid:["ഈദ് മുബാറക്","Eid Mubarak",["🏮","🌙","🕌"],"☾✦",["#e8cf8a","#fff"],"#041a1c","#08282b","#0f7a63","#e8cf8a",0],
diwali:["ദീപാവലി ആശംസകൾ","Happy Diwali",["🪔","🎆","🪔"],"✦✺",["#ffb627","#ff6a00"],"#160a1f","#241233","#b83b00","#ffb627",1],
holi:["ഹോളി ആശംസകൾ","Happy Holi",["🎨","🥳","💦"],"●",["#ff3ea5","#35d6e8","#ffd23f","#6be36b"],"#120b22","#1d1236","#c2187a","#35d6e8",0],
independence:["സ്വാതന്ത്ര്യദിനാശംസകൾ","Jai Hind",["🕊️","🇮🇳","🕊️"],"●",["#ff9933","#fff","#138808"],"#0a1024","#121b3a","#c65d00","#5fd07a",1],
newyear:["Happy New Year","പുതുവത്സരാശംസകൾ",["🎉","🎆","🥳"],"✦✧★",["#ffd86b","#fff","#9d86ff"],"#07071a","#10102b","#5b3fd6","#ffd86b",0]};

const css=document.createElement("style");
css.textContent=Object.entries(T).map(([k,t])=>`:root[data-theme=${k}]{--ink:${t[5]};--panel:${t[6]};--red:${t[7]};--gold:${t[8]}}`).join("")+`
#fx{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:15}
#fx span{position:absolute;top:-8vh;animation:fxfall linear infinite;opacity:.75}
#fx.up span{top:auto;bottom:-8vh;animation-name:fxrise}
.fest{position:relative;overflow:hidden;text-align:center;padding:52px 16px 30px;color:#fff;background:linear-gradient(120deg,var(--red),var(--panel),var(--gold),var(--red));background-size:300% 300%;animation:fxflow 9s ease infinite;border-bottom:4px solid var(--gold)}
.fest .art{display:flex;justify-content:center;align-items:flex-end;gap:18px;font-size:clamp(48px,14vw,96px);line-height:1.2}
.fest .art span{display:inline-block;animation:fxswing 2.4s ease-in-out infinite;transform-origin:50% 100%}
.fest .art span:nth-child(2){font-size:1.4em;animation:fxpop 2s ease-in-out infinite}
.fest .art span:nth-child(3){animation-delay:-1.2s}
.fest b{display:block;font:800 italic clamp(34px,10vw,72px)/1.3 'Playfair Display',Manjari,serif;text-shadow:0 3px 14px #000a}
.fest small{display:inline-block;font-size:18px;background:#0008;padding:4px 18px;border-radius:30px}
.bulbs{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-around;border-top:2px solid #0009}
.bulbs i{width:11px;height:17px;border-radius:50%;margin-top:4px;background:currentColor;box-shadow:0 0 14px 3px currentColor;animation:fxblink 1.2s ease-in-out infinite}
@keyframes fxfall{to{transform:translate(30px,116vh) rotate(360deg)}}
@keyframes fxrise{to{transform:translate(-20px,-116vh) rotate(180deg)}}
@keyframes fxflow{50%{background-position:100% 100%}}
@keyframes fxswing{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
@keyframes fxpop{50%{transform:scale(1.12) translateY(-6px)}}
@keyframes fxblink{50%{opacity:.3;box-shadow:none}}
@media(prefers-reduced-motion:reduce){#fx{display:none}.fest,.fest *{animation:none!important}}`;
document.head.append(css);

const el=(t,text,c)=>{const e=document.createElement(t);e.textContent=text||"";if(c)e.className=c;return e};
let shown;
window.setTheme=name=>{
 if(name===shown)return;shown=name;
 const t=T[name],fx=document.getElementById("fx"),box=document.getElementById("fest");
 if(t)document.documentElement.dataset.theme=name;else delete document.documentElement.dataset.theme;
 box.hidden=!t;box.replaceChildren();fx.replaceChildren();if(!t)return;
 const bulbs=el("div","","bulbs"),art=el("div","","art"),colors=["#ff3b3b","#ffd23f","#3bff7a","#3bc8ff","#ff6bd6"];
 for(let i=0;i<12;i++){const b=el("i");b.style.color=colors[i%5];b.style.animationDelay=(i%3)*.4+"s";bulbs.append(b)}
 t[2].forEach(x=>art.append(el("span",x)));art.setAttribute("aria-hidden","true");
 box.append(bulbs,art,el("b",t[0]),el("small",t[1]));
 fx.className=t[9]?"up":"";
 for(let i=0;i<30;i++){const e=el("span",[...t[3]][i%[...t[3]].length]);
  e.style.cssText=`left:${(i*37)%100}%;color:${t[4][i%t[4].length]};font-size:${10+i*7%18}px;animation-duration:${8+i*5%9}s;animation-delay:-${i*13%11}s`;fx.append(e)}
};
})();
