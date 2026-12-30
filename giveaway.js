const $=id=>document.getElementById(id);
const el=(t,text,c)=>{const e=document.createElement(t);e.textContent=text;if(c)e.className=c;return e};
const btn=(text,fn,ghost)=>{const b=el("button",text,ghost?"btn ghost":"btn");b.type="button";b.onclick=fn;return b};
const toast=m=>{$("toast").textContent=m;$("toast").hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").hidden=true,2500)};
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copied ✓")}catch(e){toast("Copy പറ്റിയില്ല, അമർത്തിപ്പിടിച്ച് copy ചെയ്യൂ")}}
let data={giveaways:[],news:[],names:[],nameOpt:{}},shown=20;const opened={},asked=new Set();
let who=null;try{who=JSON.parse(localStorage.getItem("rexo-who"))}catch(e){}

// ---- പേര് ചോദിക്കുന്ന dialog ----
let done=null;
function ask(title,needInsta,fn){done={needInsta,fn};$("dt").textContent=title;$("de").textContent="";$("dk").checked=false;
 $("dn").value=who?who.name:"";$("di").value=who?who.instagram:"";$("di").placeholder=needInsta?"Instagram ID (വേണം)":"Instagram ID (optional)";$("dlg").showModal()}
$("dx").onclick=()=>$("dlg").close();
$("df").onsubmit=e=>{e.preventDefault();const name=$("dn").value.trim(),instagram=$("di").value.trim().replace(/^@/,"");
 if(name.length<2)return $("de").textContent="പേര് അടിക്കൂ.";
 if(!/^[A-Za-z0-9._]{0,30}$/.test(instagram)||(done.needInsta&&!instagram))return $("de").textContent="Instagram ID ശരിയല്ല.";
 if(!$("dk").checked)return $("de").textContent="സമ്മതം tick ചെയ്യൂ.";
 who={name,instagram,ok:1,vid:(who&&who.vid)||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12)};
 try{localStorage.setItem("rexo-who",JSON.stringify(who))}catch(x){}
 $("dlg").close();done.fn()};
async function post(url,body){const r=await(await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)})).json();if(!r.ok)throw new Error(r.error);return r}

// ---- Giveaway ----
function gifts(){
 const now=Date.now(),list=data.giveaways.filter(g=>g.ends>now);
 $("gifts").replaceChildren(...(list.length?list.map(g=>{const c=el("div","","card"),soon=g.opens>now;
  const get=async()=>{try{const d=await post("/api/gifts/"+encodeURIComponent(g.id)+"/claim",{name:who.name,instagram:who.instagram,vid:who.vid,consent:true});opened[g.id]=d.code;gifts()}catch(x){toast(x.message)}};
  c.append(el("h3",g.title),el("p",g.info,"mu"),el("p",opened[g.id]||"••••-••••-••••","code"),
   el("p",(soon?"തുറക്കും: ":"അവസാനിക്കും: ")+new Date(soon?g.opens:g.ends).toLocaleString("en-IN"),"mu"));
  const b=opened[g.id]?btn("Copy code",()=>copy(opened[g.id])):btn(soon?"ഇതുവരെ തുറന്നിട്ടില്ല":"Code കാണുക",()=>ask("Code കാണാൻ",false,get));b.disabled=soon;c.append(b);
  if(opened[g.id]){const a=el("a","Redeem on Google Play →");a.href="https://play.google.com/redeem";a.target="_blank";a.rel="noopener";a.style.cssText="display:block;margin-top:10px;color:var(--gold)";c.append(a)}
  return c}):[el("p","ഇപ്പോൾ giveaway ഇല്ല. ഉടൻ വരും.","mu")]));
}
// ---- Upcoming / updates ----
function news(){
 for(const [kind,box,none] of [["soon","soonlist","പുതിയത് ഒന്നും ഇതുവരെ ചേർത്തിട്ടില്ല."],["update","newslist","Updates ഇതുവരെ ചേർത്തിട്ടില്ല."]]){
  const list=data.news.filter(n=>n.kind===kind);
  $(box).replaceChildren(...(list.length?list.map(n=>{const c=el("div","","card");c.append(el("h3",n.title));
   if(n.date)c.append(el("p",new Date(n.date+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}),"tag"));
   c.append(el("p",n.text,"mu"));
   if(String(n.link).startsWith("https://")){const a=el("a","കൂടുതൽ വായിക്കാൻ →");a.href=n.link;a.target="_blank";a.rel="noopener";a.style.color="var(--gold)";c.append(a)}
   return c}):[el("p",none,"mu")]));
 }
}
// ---- Name maker ----
const fancy=(up,low,num)=>s=>[...s].map(ch=>{const c=ch.charCodeAt(0);
 if(c>=65&&c<=90)return String.fromCodePoint(up+c-65);if(c>=97&&c<=122)return String.fromCodePoint(low+c-97);
 if(num&&c>=48&&c<=57)return String.fromCodePoint(num+c-48);return ch}).join("");
const caps="ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ";
const STYLES={plain:s=>s,bold:fancy(0x1D5D4,0x1D5EE,0x1D7EC),script:fancy(0x1D4D0,0x1D4EA),gothic:fancy(0x1D56C,0x1D586),wide:fancy(0xFF21,0xFF41,0xFF10),
 caps:s=>s.toLowerCase().replace(/[a-z]/g,c=>caps[c.charCodeAt(0)-97]),wings:s=>"꧁"+s+"꧂",blade:s=>"亗"+s+"亗"};
function styles(){
 const typed=$("nm").value.trim(),o=data.nameOpt,first=STYLES[o.style]?o.style:"caps";
 const keys=[first,...Object.keys(STYLES).filter(k=>k!==first)];
 $("styles").replaceChildren(...(typed?keys.map(k=>{const full=(o.tag||"")+STYLES[k](typed),n=[...full].length,r=el("div","","row"),a=el("div",""),t=el("b",full);
  const info=el("span",n+"/12","tag");if(n>12)info.textContent=n+"/12 നീളം കൂടി";const b=btn("Copy",()=>copy(full));b.disabled=n>12;a.append(info,b);r.append(t,a);return r}):[]));
}
$("nm").oninput=styles;
// ---- Name list ----
function names(){
 const q=$("q").value.trim().toLowerCase(),list=data.names.filter(n=>n.text.toLowerCase().includes(q));
 $("namelist").replaceChildren(...(list.length?list.slice(0,shown).map(n=>{const r=el("div","","row"),a=el("div",""),full=(data.nameOpt.tag||"")+(STYLES[data.nameOpt.style]||STYLES.caps)(n.text);
  r.append(el("b",full),a);
  if(n.reserved){a.append(el("span","Reserved","tag"));return r}
  const send=async()=>{try{await post("/api/names/"+encodeURIComponent(n.id)+"/reserve",{name:who.name,instagram:who.instagram,consent:true});asked.add(n.id);names();toast("Request അയച്ചു. Admin നോക്കും.")}catch(x){toast(x.message)}};
  const res=btn(asked.has(n.id)?"Requested":"Reserve",()=>ask(full+" reserve ചെയ്യാൻ",true,send),true);res.disabled=asked.has(n.id);
  a.append(btn("Copy",()=>copy(full)),res);return r}):[el("p","പേര് കണ്ടില്ല. Name maker-ൽ സ്വന്തമായി ഉണ്ടാക്കൂ.","mu")]));
 $("more").hidden=list.length<=shown;
}
$("q").oninput=()=>{shown=20;names()};$("more").onclick=()=>{shown+=20;names()};
async function load(){
 try{const d=await(await fetch("/api/public")).json();data={giveaways:d.giveaways||[],news:d.news||[],names:d.names||[],nameOpt:d.nameOpt||{}};gifts();news();names();styles();
  if(location.hash)document.querySelector(location.hash)?.scrollIntoView()}
 catch(e){$("gifts").replaceChildren(el("p","Load ആയില്ല. Page refresh ചെയ്യൂ.","mu"))}
}
load();
