// /register, /registration page-കൾ
const $=id=>document.getElementById(id);
const el=(t,text,c)=>{const e=document.createElement(t);e.textContent=text??"";if(c)e.className=c;return e};
const ADMIN="https://instagram.com/team_rexo_official";
const RULES=["Hack, mod, script, config file തുടങ്ങി ഒരു തരം cheating-ഉം പാടില്ല.","മറ്റ് team-കളുമായി teaming പാടില്ല.","Register ചെയ്ത UID-യിൽ തന്നെ കളിക്കണം. പകരം ആളെ ഇറക്കരുത്.","Room ID / password പുറത്ത് share ചെയ്യരുത്.","മോശം ഭാഷയോ പെരുമാറ്റമോ പാടില്ല.","Organiser-ന്റെ തീരുമാനം അന്തിമം. Rules തെറ്റിച്ചാൽ disqualify ചെയ്യും."];
const date=d=>d?new Date(d+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}):"—";
const post=async(url,body)=>{const r=await(await fetch(url,{method:"POST",body:JSON.stringify(body)})).json();if(!r.ok)throw new Error(r.error);return r};
const store={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const kv=(a,b)=>{const d=el("div","","kv");d.append(el("span",a),el("b",b));return d};
const link=(text,href,cls)=>{const a=el("a",text,cls);a.href=href;return a};

// ---------- form ----------
async function form(){
 let t;
 try{const d=await(await fetch("/api/public")).json();t=(d.tours||[]).find(x=>x.id===new URLSearchParams(location.search).get("t"))}
 catch(e){return $("info").replaceChildren(el("p","Load ആയില്ല. Page refresh ചെയ്യൂ.","mu"))}
 if(!t||t.closed||t.soon)return $("info").replaceChildren(el("p",t?(t.soon?t.name+" — Coming soon. Registration ഇതുവരെ തുറന്നിട്ടില്ല.":"ഈ tournament-ന്റെ registration അടച്ചു."):"Tournament കണ്ടില്ല.","mu"),link("Tournaments കാണാം →","/tournaments","btn go"));
 $("tn").textContent=t.name;
 const box=el("div","","card");
 box.append(kv("Event date",date(t.date)+(t.time?" · "+t.time:"")),kv("Last date",date(t.deadline||t.date)),kv("Team size",t.size+" players"),kv("Total slots",t.slots),kv("Registration fee",t.fee?"₹ "+t.fee:"Free"));
 if(t.prize)box.append(kv("Prize",t.prize));
 if(t.details){const p=el("p",t.details,"mu");p.style.cssText="white-space:pre-line;margin-top:12px";box.append(p)}
 $("info").replaceChildren(box);
 for(let i=1;i<=t.size;i++){const f=el("fieldset","");f.append(el("legend","Player "+i+(i===1&&t.size>1?" (leader)":"")));
  for(const[c,h,n]of[["pn","In-game name *",30],["pu","UID *",12]]){const x=el("input","",c);x.placeholder=h;x.maxLength=n;x.setAttribute("aria-label","Player "+i+" "+h);if(c==="pu")x.inputMode="numeric";f.append(x)}
  $("players").append(f)}
 $("rules").replaceChildren(...[...(t.rules?t.rules.split("\n").map(s=>s.replace(/^\s*\d+[.)]\s*/,"").trim()).filter(Boolean):RULES),...(t.fee?["No refund: Team വരാതിരുന്നാലോ പിന്മാറിയാലോ disqualify ആയാലോ fee തിരികെ കിട്ടില്ല. Tournament cancel ആയാലോ, organiser-ന്റെ ഭാഗത്തെ പ്രശ്നം കൊണ്ട് team-ന് കളിക്കാൻ പറ്റാതെ വന്നാലോ മുഴുവൻ fee തിരികെ നൽകും."]:[])].map(s=>el("li",s)));
 $("refund").hidden=$("c_refund").hidden=$("paynote").hidden=!t.fee;
 $("pay").textContent=t.fee?"₹ "+t.fee+" അടച്ച് Register ചെയ്യാം →":"Free ആയി Register ചെയ്യാം →";
 $("rf").hidden=false;
 $("rf").onsubmit=async e=>{e.preventDefault();const b=$("pay"),label=b.textContent;$("err").textContent="";b.disabled=true;b.textContent="കാത്തിരിക്കൂ…";
  const body={tour:t.id,rules:$("c_rules").checked,age:$("c_age").checked,website:$("website").value,players:[...$("players").children].map(f=>({name:f.querySelector(".pn").value.trim(),uid:f.querySelector(".pu").value.trim()}))};
  for(const k of["team","leader","instagram","teamInstagram","phone"])body[k]=$(k).value.trim();
  try{const r=await post("/api/register",body);store.set("rexo-reg",{id:r.id,k:r.k});
   const mine="/registration?id="+r.id+"&k="+r.k;
   // back button അടിച്ചാലും status page-ൽ എത്തും
   history.replaceState(null,"",mine);location.href=r.pay||mine}
  catch(x){$("err").textContent=/fetch|JSON/i.test(x.message)?"Internet / server പ്രശ്നം. ഒന്നുകൂടി ശ്രമിക്കൂ.":x.message;b.disabled=false;b.textContent=label}};
}

// ---------- status ----------
function confetti(){if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 for(let i=0;i<70;i++){const b=el("i","","bit");b.style.cssText=`left:${Math.random()*100}%;background:${["#e3b660","#c1182f","#f4efe6","#3ecf8e"][i%4]};animation-delay:${Math.random()*1.2}s`;document.body.append(b);setTimeout(()=>b.remove(),4600)}}
function head(title,text,icon){const h=el("div","");h.style.textAlign="center";h.append(icon,el("h2",title),el("p",text,"mu"));return h}
function tick(){const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg");s.id="tick";s.setAttribute("viewBox","0 0 100 100");
 for(const[t,a]of[["circle",{cx:50,cy:50,r:48}],["path",{d:"M28 52l15 15 30-33"}]]){const n=document.createElementNS(ns,t);for(const k in a)n.setAttribute(k,a[k]);n.setAttribute("fill","none");n.setAttribute("stroke","#3ecf8e");n.setAttribute("stroke-width",t==="path"?"7":"4");n.setAttribute("stroke-linecap","round");s.append(n)}return s}
let shown="";
function draw(r,id,k){
 const ok=r.status==="confirmed",expired=r.gateway==="expired",state=ok?"ok":expired?"expired":r.gateway==="check"?"check":"wait";
 if(state===shown)return;shown=state;
 const card=el("div","","card");
 card.append(kv("Invoice no.",r.no),kv("Tournament",r.tname),kv("Event date",date(r.date)+(r.time?" · "+r.time:"")),kv("Team",r.team),kv("Leader",r.leader),kv("Instagram","@"+r.instagram),kv("Phone",r.phone));
 r.players.forEach((p,i)=>card.append(kv("Player "+(i+1),p.name+" · "+p.uid)));
 card.append(kv("Fee",r.fee?"₹ "+r.fee:"Free"),kv("Status",ok?(r.fee?"PAID ✓":"CONFIRMED ✓"):expired?"EXPIRED":"PENDING"));
 if(r.utr)card.append(kv("UTR / Txn",r.utr));
 const acts=el("div","");acts.id="acts";
 if(ok){
  if(r.note){const n=el("div","","card");n.append(el("b","Admin message"),el("p",r.note));n.lastChild.style.whiteSpace="pre-line";acts.append(n)}
  const word=link("⬇ Invoice download (Word)","/invoice.docx?id="+id+"&k="+k,"btn go"),pdf=el("button","⬇ PDF ആയി save ചെയ്യാം","btn ghost go");pdf.type="button";pdf.onclick=()=>print();
  acts.append(word,pdf)
 }else if(!expired&&r.checkoutUrl)acts.append(link("₹ "+(r.payable||r.fee)+" അടയ്ക്കാം →",r.checkoutUrl,"btn go"));
 if(expired)acts.append(link("വീണ്ടും register ചെയ്യാം","/register?t="+encodeURIComponent(r.tour),"btn go"));
 const admin=link("If anything happens, contact admin →",ADMIN,"btn ghost go");admin.target="_blank";admin.rel="noopener";
 const keep=el("button","ഈ page-ന്റെ link copy ചെയ്യാം","btn ghost go");keep.type="button";keep.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);keep.textContent="Copy ആയി ✓"}catch(e){prompt("Link copy ചെയ്യൂ",location.href)}};
 acts.append(keep,admin,el("p","Link ഉള്ള ആർക്കും ഈ വിവരങ്ങൾ കാണാം. പുറത്ത് share ചെയ്യരുത്.","mu"));
 const parts=[ok?head(r.fee?"Payment successful":"Registration successful","നിങ്ങളുടെ team register ആയി. Screenshot എടുത്ത് വെക്കൂ.",tick())
  :expired?head("Payment time കഴിഞ്ഞു","പണം പോയിട്ടുണ്ടെങ്കിൽ വീണ്ടും അടയ്ക്കരുത്. Admin-നെ contact ചെയ്യൂ.",el("div","⌛","big"))
  :head(state==="check"?"Admin പരിശോധിക്കണം":"Payment കാത്തിരിക്കുന്നു",state==="check"?"Admin-നെ contact ചെയ്യൂ.":"പണം അടച്ചാൽ ഇവിടെ തനിയെ മാറും. വീണ്ടും വീണ്ടും അടയ്ക്കരുത്.",el("div","","spin")),card];
 if(r.fee)parts.push(el("div","⚠️ NO REFUND — Team വരാതിരുന്നാലോ പിന്മാറിയാലോ disqualify ആയാലോ fee തിരികെ കിട്ടില്ല. Tournament cancel ആയാലോ, organiser-ന്റെ ഭാഗത്തെ പ്രശ്നം കൊണ്ട് team-ന് കളിക്കാൻ പറ്റാതെ വന്നാലോ മുഴുവൻ fee തിരികെ നൽകും.","warn"));
 $("st").replaceChildren(...parts,acts);
 if(ok)confetti();
}
async function status(){
 const q=new URLSearchParams(location.search),saved=store.get("rexo-reg")||{},id=q.get("id")||saved.id,k=q.get("k")||saved.k;
 const none=t=>$("st").replaceChildren(el("p",t,"mu"),link("Tournaments →","/tournaments","btn go"),link("Contact admin",ADMIN,"btn ghost go"));
 if(!id||!k)return none("Registration കണ്ടില്ല.");
 let tries=0;
 const load=async()=>{
  try{const{reg}=await post("/api/reg",{id,k});draw(reg,id,k);if(reg.status==="confirmed"||reg.gateway==="expired")return}
  catch(x){if(!shown&&/കണ്ടില്ല/.test(x.message))return none(x.message)}
  if(++tries<120)setTimeout(load,tries<60?5000:15000);
 };
 load();
}
$("rf")?form():status();
