const $=id=>document.getElementById(id);
const el=(t,text,c)=>{const e=document.createElement(t);e.textContent=text;if(c)e.className=c;return e};
const btn=(text,fn,ghost)=>{const b=el("button",text,ghost?"btn ghost":"btn");b.type="button";b.onclick=fn;return b};
// ഒരേ script മൂന്ന് page-കളിലും
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");seen.unobserve(e.target)}}));
const reveal=n=>{n.classList.add("rv");seen.observe(n);return n};
const toast=m=>{$("toast").textContent=m;$("toast").hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").hidden=true,2500)};
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copied ✓")}catch(e){toast("Copy പറ്റിയില്ല, അമർത്തിപ്പിടിച്ച് copy ചെയ്യൂ")}}
let data={giveaways:[],news:[],names:[],nameOpt:{},taken:[]},shown=20,just="";const opened={};
let mine=[];try{mine=JSON.parse(localStorage.getItem("rexo-mine"))||[]}catch(e){}
let who=null;try{who=JSON.parse(localStorage.getItem("rexo-who"))}catch(e){}

// ---- പേര് ചോദിക്കുന്ന dialog ----
let done=null;
function ask(title,needInsta,fn){done={needInsta,fn};$("dt").textContent=title;$("de").textContent="";$("dk").checked=false;
 $("dn").value=who?who.name:"";$("di").value=who?who.instagram:"";$("di").placeholder=needInsta?"Instagram ID (വേണം)":"Instagram ID (optional)";$("dlg").showModal()}
if($("dlg")){
$("dx").onclick=()=>$("dlg").close();
$("df").onsubmit=e=>{e.preventDefault();const name=$("dn").value.trim(),instagram=$("di").value.trim().replace(/^@/,"");
 if(name.length<2)return $("de").textContent="പേര് അടിക്കൂ.";
 if(!/^[A-Za-z0-9._]{0,30}$/.test(instagram)||(done.needInsta&&!instagram))return $("de").textContent="Instagram ID ശരിയല്ല.";
 if(!$("dk").checked)return $("de").textContent="സമ്മതം tick ചെയ്യൂ.";
 who={name,instagram,ok:1,vid:(who&&who.vid)||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12)};
 try{localStorage.setItem("rexo-who",JSON.stringify(who))}catch(x){}
 $("dlg").close();done.fn()};
}
async function post(url,body){const r=await(await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)})).json();if(!r.ok)throw new Error(r.error);return r}

// ---- Giveaway ----
function gifts(){
 if(!$("gifts"))return;
 const now=Date.now(),list=data.giveaways.filter(g=>g.ends>now);
 $("gifts").replaceChildren(...(list.length?list.map(g=>{const c=el("div","","card"),soon=g.opens>now;
  const get=async()=>{try{const d=await post("/api/gifts/"+encodeURIComponent(g.id)+"/claim",{name:who.name,instagram:who.instagram,vid:who.vid,consent:true});opened[g.id]=d.code;gifts()}catch(x){toast(x.message)}};
  c.append(el("h3",g.title),el("p",g.info,"mu"),el("p",opened[g.id]||"••••-••••-••••","code"),
   el("p",(soon?"തുറക്കും: ":"അവസാനിക്കും: ")+new Date(soon?g.opens:g.ends).toLocaleString("en-IN"),"mu"));
  const b=opened[g.id]?btn("Copy code",()=>copy(opened[g.id])):btn(soon?"ഇതുവരെ തുറന്നിട്ടില്ല":"Code കാണുക",()=>ask("Code കാണാൻ",false,get));b.disabled=soon;c.append(b);
  if(opened[g.id]){const a=el("a","Redeem on Google Play →");a.href="https://play.google.com/redeem";a.target="_blank";a.rel="noopener";a.style.cssText="display:block;margin-top:10px;color:var(--gold)";c.append(a)}
  return c}):[el("p","ഇപ്പോൾ giveaway ഇല്ല. ഉടൻ വരും.","mu")]));
}
// ---- Tournaments ----
function news(){
 if(!$("tourlist"))return;
 const myReg=id=>{try{return JSON.parse(localStorage.getItem("rexo-regs"))?.[id]}catch(e){return null}};
 const day=d=>new Date(d+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"});
 $("tourlist").replaceChildren(...(data.tours.length?data.tours.map(t=>{const c=el("div","","card");
  if(t.img){const i=el("img","");i.src="/img/"+encodeURIComponent(t.img);i.alt=t.name;i.loading="lazy";c.append(i)}
  const last=t.deadline||t.date;
  c.append(el("h3",t.name),el("p",t.date?day(t.date)+(t.time?" · "+t.time:""):"Event date ഉടൻ അറിയിക്കും","tag"),el("p",(t.fee?"Fee ₹ "+t.fee:"Free entry")+" · "+t.size+" players · "+t.slots+" slots"+(last?" · Last date "+day(last):""),"mu"));
  if(t.prize)c.append(el("p","🏆 "+t.prize,"tag"));
  if(t.details){const p=el("p",t.details,"mu");p.style.whiteSpace="pre-line";c.append(p)}
  if(t.fee)c.append(el("p","⚠️ NO REFUND (tournament cancel ആയാൽ മാത്രം refund)","tag"));
  if(t.soon){c.append(el("p","COMING SOON","soon"));
   if(t.opens)c.append(el("p","Registration തുറക്കുന്നത്: "+new Date(t.opens+"+05:30").toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"long",year:"numeric",hour:"numeric",minute:"2-digit"}),"tag"))}
  else if(t.closed)c.append(el("p","Registration closed","mu"));
  else if(myReg(t.id)){const m=myReg(t.id),a=el("a","✓ Registered · Details & Invoice →","btn ok");a.href="/registration?id="+encodeURIComponent(m.id)+"&k="+encodeURIComponent(m.k);a.style.cssText="display:block;text-align:center;text-decoration:none;margin-top:14px";c.append(a)}
  else{const a=el("a",t.fee?"Register Now · ₹ "+t.fee+" →":"Register Now · Free →","btn");a.href="/register?t="+encodeURIComponent(t.id);a.style.cssText="display:block;text-align:center;text-decoration:none;margin-top:14px";c.append(a)}
  return reveal(c)}):[el("p","ഇപ്പോൾ tournament ഇല്ല. ഉടൻ വരും.","mu")]));
 const find=el("a","എന്റെ registration കാണാം →","btn ghost");find.href="/registration?find=1";find.style.cssText="display:block;text-align:center;text-decoration:none;margin-top:16px";$("tourlist").append(find);
}
// ---- Name maker ----
const SMALL="ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
const caps=s=>s.toLowerCase().replace(/[a-z]/g,c=>SMALL[c.charCodeAt(0)-97]);
const fullName=t=>(data.nameOpt.tag||"")+caps(t);
if($("mf"))$("mf").onsubmit=e=>{e.preventDefault();
 const typed=$("nm").value.trim(),box=$("result"),say=m=>box.replaceChildren(el("p",m,"tag"));
 if(!/^[A-Za-z0-9 ]+$/.test(typed))return say("English അക്ഷരങ്ങൾ മാത്രം type ചെയ്യൂ.");
 if(data.taken.includes(typed.toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/^RX(?=.)/,"")))return say("ഇത് ഒരു guild player-ന്റെ പേരാണ്. വേറെ നോക്കൂ.");
 const full=fullName(typed),n=[...full].length;
 if(n>12)return say("നീളം കൂടി: "+n+"/12.");
 const c=el("div","","card made");c.append(el("b",full,"big"),el("p",n+"/12","tag"),copyBtn(full));box.replaceChildren(c)};
const copyBtn=text=>{const b=btn("Copy",async()=>{await copy(text);b.textContent="Copied ✓";b.classList.add("ok");setTimeout(()=>{b.textContent="Copy";b.classList.remove("ok")},1600)});b.classList.add("pop");return b};
// ---- Name list: reserve ചെയ്താൽ മാത്രം Copy ----
function names(){
 if(!$("namelist"))return;
 const q=$("q").value.trim().toLowerCase(),list=data.names.filter(n=>n.text.toLowerCase().includes(q));
 $("namelist").replaceChildren(...(list.length?list.slice(0,shown).map((n,i)=>{const own=n.reserved&&mine.includes(n.id),r=el("div","","row"+(own?" own":"")+(just===n.id?" won":"")),a=el("div",""),full=fullName(n.text);
  r.style.animationDelay=(i%20)*40+"ms";r.append(el("b",full,own?"":"lock"),a);
  if(own){a.append(copyBtn(full));return r}
  if(n.reserved){a.append(el("span","Reserved","tag"));return r}
  const send=async()=>{try{await post("/api/names/"+encodeURIComponent(n.id)+"/reserve",{name:who.name,instagram:who.instagram,consent:true});
    mine.push(n.id);try{localStorage.setItem("rexo-mine",JSON.stringify(mine))}catch(x){}
    n.reserved=true;just=n.id;names();just="";toast("Reserved ✓ ഇനി copy ചെയ്യാം")}catch(x){toast(x.message);load()}};
  a.append(btn("Reserve",()=>ask(full+" reserve ചെയ്യാൻ",true,send)));return r}):[el("p","പേര് കണ്ടില്ല. Name maker-ൽ സ്വന്തമായി ഉണ്ടാക്കൂ.","mu")]));
 $("more").hidden=list.length<=shown;
}
if($("q")){$("q").oninput=()=>{shown=20;names()};$("more").onclick=()=>{shown+=20;names()}}
async function load(){
 try{const d=await(await fetch("/api/public")).json();data={giveaways:d.giveaways||[],news:d.news||[],names:d.names||[],nameOpt:d.nameOpt||{},taken:d.taken||[],tours:d.tours||[]};
  if(d.zoneBanner&&$("zb")){$("zb").src="/img/"+encodeURIComponent(d.zoneBanner);$("zb").hidden=false}
  gifts();news();names();
  if(location.hash)document.querySelector(location.hash)?.scrollIntoView()}
 catch(e){document.querySelector("main section").replaceChildren(el("p","Load ആയില്ല. Page refresh ചെയ്യൂ.","mu"))}
}
load();
document.querySelectorAll("main section").forEach(reveal);
