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

const mineUrl=(id,k)=>"/registration?id="+id+"&k="+k;
const remember=(tour,v)=>{const m=store.get("rexo-regs")||{};m[tour]=v;store.set("rexo-regs",m);store.set("rexo-reg",v)};
// ഇതിനകം register ചെയ്ത device ആണെങ്കിൽ form-ന് പകരം details page
async function already(tour){
 const m=store.get("rexo-regs")||{};
 for(const v of[m[tour],store.get("rexo-reg")]){if(!v)continue;
  try{const{reg}=await post("/api/reg",{id:v.id,k:v.k});
   if(reg.tour===tour&&(reg.status==="confirmed"||Date.now()-reg.created<15*60000)){remember(tour,v);location.replace(mineUrl(v.id,v.k));return true}}catch(e){}}
 return false;
}

// ---------- form ----------
async function form(){
 let t;
 try{const d=await(await fetch("/api/public")).json();t=(d.tours||[]).find(x=>x.id===new URLSearchParams(location.search).get("t"))}
 catch(e){return $("info").replaceChildren(el("p","Load ആയില്ല. Page refresh ചെയ്യൂ.","mu"))}
 if(!t||t.closed||t.soon)return $("info").replaceChildren(el("p",t?(t.soon?t.name+" — Coming soon. Registration ഇതുവരെ തുറന്നിട്ടില്ല.":"ഈ tournament-ന്റെ registration അടച്ചു."):"Tournament കണ്ടില്ല.","mu"),link("Tournaments കാണാം →","/tournaments","btn go"));
 if(await already(t.id))return;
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
 const price=fee=>{$("refund").hidden=$("c_refund").hidden=$("paynote").hidden=!fee;$("pay").textContent=fee?"₹ "+fee+" അടച്ച് Register ചെയ്യാം →":"Free ആയി Register ചെയ്യാം →"};
 price(t.fee);
 $("refbox").hidden=!t.fee;
 $("ref").oninput=()=>{$("refmsg").textContent="";price(t.fee)};
 $("refgo").onclick=async()=>{const code=$("ref").value.trim();if(!code)return;
  try{const r=await post("/api/ref",{tour:t.id,code});$("refmsg").textContent="✓ "+r.code+" — ₹ "+r.discount+" discount. അടയ്ക്കേണ്ടത് ₹ "+r.fee;price(r.fee)}
  catch(x){$("refmsg").textContent=x.message;price(t.fee)}};
 $("rf").hidden=false;
 $("rf").onsubmit=async e=>{e.preventDefault();const b=$("pay"),label=b.textContent;$("err").textContent="";b.disabled=true;b.textContent="കാത്തിരിക്കൂ…";
  const body={tour:t.id,rules:$("c_rules").checked,age:$("c_age").checked,website:$("website").value,ref:t.fee?$("ref").value.trim():"",players:[...$("players").children].map(f=>({name:f.querySelector(".pn").value.trim(),uid:f.querySelector(".pu").value.trim()}))};
  for(const k of["team","leader","instagram","teamInstagram","phone"])body[k]=$(k).value.trim();
  try{const r=await post("/api/register",body);remember(t.id,{id:r.id,k:r.k});
   const mine=mineUrl(r.id,r.k);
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
let shown="",timer=0;
// admin panel-ൽ നിന്ന് തുറന്നാൽ ഈ phone-ൽ save ചെയ്യില്ല, download എണ്ണില്ല
const adminView=new URLSearchParams(location.search).has("a");
function editForm(r,id,k){
 const f=el("form","","card");f.noValidate=true;f.append(el("h3","Details edit ചെയ്യാം"));
 const input=(value,hint,max)=>{const x=el("input","");x.value=value;x.placeholder=hint;x.maxLength=max;x.setAttribute("aria-label",hint);f.append(x);return x};
 const main=[["team","Team / Guild പേര്",30],["leader","Team leader-ന്റെ പേര്",40],["instagram","Leader Instagram",31],["teamInstagram","Team Instagram (optional)",31],["phone","Phone number",16]].map(([n,h,m])=>[n,input(r[n]||"",h,m)]);
 const players=r.players.map((p,i)=>[input(p.name,"Player "+(i+1)+" name",30),input(p.uid,"Player "+(i+1)+" UID",12)]);
 const err=el("p","");err.style.color="var(--gold)";
 const save=el("button","Save ചെയ്യാം","btn go"),back=el("button","Cancel","btn ghost go");back.type="button";back.onclick=()=>{shown="";draw(r,id,k)};
 f.append(err,save,back);
 f.onsubmit=async e=>{e.preventDefault();save.disabled=true;err.textContent="";
  const body={id,k,players:players.map(([n,u])=>({name:n.value.trim(),uid:u.value.trim()}))};for(const[n,x]of main)body[n]=x.value.trim();
  try{const{reg}=await post("/api/reg-edit",body);shown="";draw(reg,id,k)}catch(x){err.textContent=x.message;save.disabled=false}};
 $("st").replaceChildren(f);
}
function draw(r,id,k){
 const ok=r.status==="confirmed",expired=r.gateway==="expired",state=ok?"ok":expired?"expired":r.gateway==="check"?"check":"wait";
 if(state===shown)return;shown=state;clearInterval(timer);
 const mine=!r.readonly;
 const card=el("div","","card");
 card.append(kv("Invoice no.",r.no),kv("Tournament",r.tname),kv("Event date",date(r.date)+(r.time?" · "+r.time:"")),kv("Team",r.team),kv("Leader",r.leader),kv("Instagram","@"+r.instagram),kv("Phone",r.phone));
 r.players.forEach((p,i)=>card.append(kv("Player "+(i+1),p.name+" · "+p.uid)));
 if(r.discount)card.append(kv("Referral","₹ "+r.discount+" discount"));
 card.append(kv("Fee",r.fee?"₹ "+r.fee:"Free"),kv("Status",ok?(r.fee?"PAID ✓":"CONFIRMED ✓"):expired?"EXPIRED":"PENDING"));
 if(r.utr)card.append(kv("UTR / Txn",r.utr));
 const acts=el("div","");acts.id="acts";
 const button=(text,cls,fn)=>{const b=el("button",text,cls);b.type="button";b.onclick=()=>fn(b);acts.append(b);return b};
 const copy=async(b,url)=>{try{await navigator.clipboard.writeText(url);b.textContent="Link copy ആയി ✓"}catch(e){prompt("Link copy ചെയ്യൂ",url)}};
 const shareUrl=mine?location.origin+"/registration?id="+id+"&s="+r.share:location.href;
 if(ok){
  if(r.note){const n=el("div","","card");n.append(el("b","Admin message"),el("p",r.note));n.lastChild.style.whiteSpace="pre-line";acts.append(n)}
  button("⬇ Invoice download (PDF)","btn go",async b=>{const label=b.textContent;b.disabled=true;b.textContent="PDF ഉണ്ടാക്കുന്നു…";
   try{await invoicePDF(r);if(!adminView)post("/api/reg-dl",r.readonly?{id:r.id,s:new URLSearchParams(location.search).get("s")}:{id,k}).catch(()=>{})}catch(e){alert("PDF ഉണ്ടാക്കാൻ പറ്റിയില്ല. ഒന്നുകൂടി ശ്രമിക്കൂ.")}b.disabled=false;b.textContent=label});
  button("🔗 Share link","btn ghost go",async b=>{if(navigator.share){try{await navigator.share({title:"TEAM REXO · "+r.no,url:shareUrl});return}catch(e){if(e.name==="AbortError")return}}copy(b,shareUrl)});
  acts.append(el("p","Share link തുറക്കുന്നവർക്ക് കാണാനും PDF എടുക്കാനും മാത്രം പറ്റും. Edit ചെയ്യാൻ പറ്റില്ല.","mu"))
 }else if(!expired&&r.checkoutUrl)acts.append(link("₹ "+(r.payable||r.fee)+" അടയ്ക്കാം →",r.checkoutUrl,"btn go"));
 if(expired&&mine)acts.append(link("വീണ്ടും register ചെയ്യാം","/register?t="+encodeURIComponent(r.tour),"btn go"));
 if(mine&&!expired&&r.editLeft>0){const end=Date.now()+r.editLeft;
  const b=button("","btn ghost go",()=>{shown="editing";clearInterval(timer);editForm(r,id,k)});
  const tickDown=()=>{const s=Math.ceil((end-Date.now())/1000);if(s<=0){b.remove();clearInterval(timer);return}b.textContent="✎ Details edit ചെയ്യാം ("+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")+")"};
  tickDown();timer=setInterval(tickDown,1000)}
 if(mine){button("ഈ page-ന്റെ link copy ചെയ്യാം","btn ghost go",b=>copy(b,location.origin+mineUrl(id,k)));
  acts.append(el("p","ഇത് നിങ്ങളുടെ സ്വകാര്യ link ആണ്. സൂക്ഷിച്ച് വെക്കൂ, ആർക്കും കൊടുക്കരുത്.","mu"))}
 const admin=link("If anything happens, contact admin →",ADMIN,"btn ghost go");admin.target="_blank";admin.rel="noopener";
 acts.append(admin);
 const parts=[ok?head(!mine?"Registration confirmed":r.fee?"Payment successful":"Registration successful",mine?"നിങ്ങളുടെ team register ആയി.":"TEAM REXO tournament registration",tick())
  :expired?head("Payment time കഴിഞ്ഞു","പണം പോയിട്ടുണ്ടെങ്കിൽ വീണ്ടും അടയ്ക്കരുത്. Admin-നെ contact ചെയ്യൂ.",el("div","⌛","big"))
  :head(state==="check"?"Admin പരിശോധിക്കണം":"Payment കാത്തിരിക്കുന്നു",state==="check"?"Admin-നെ contact ചെയ്യൂ.":"പണം അടച്ചാൽ ഇവിടെ തനിയെ മാറും. വീണ്ടും വീണ്ടും അടയ്ക്കരുത്.",el("div","","spin")),card];
 if(r.fee)parts.push(el("div","⚠️ NO REFUND — Team വരാതിരുന്നാലോ പിന്മാറിയാലോ disqualify ആയാലോ fee തിരികെ കിട്ടില്ല. Tournament cancel ആയാലോ, organiser-ന്റെ ഭാഗത്തെ പ്രശ്നം കൊണ്ട് team-ന് കളിക്കാൻ പറ്റാതെ വന്നാലോ മുഴുവൻ fee തിരികെ നൽകും.","warn"));
 $("st").replaceChildren(...parts,acts);
 if(ok&&mine&&!confetti.done){confetti.done=true;confetti()}
}
function findForm(){
 const f=el("form","","card");f.noValidate=true;
 f.append(el("h3","എന്റെ registration കാണാം"),el("p","Register ചെയ്തപ്പോൾ കൊടുത്ത phone number-ഉം, leader-ന്റെ UID അല്ലെങ്കിൽ Instagram ID-യും അടിക്കൂ.","mu"));
 const input=(hint,max,mode)=>{const x=el("input","");x.placeholder=hint;x.maxLength=max;x.inputMode=mode;x.autocapitalize="off";x.setAttribute("aria-label",hint);f.append(x);return x};
 const phone=input("Phone number",16,"numeric"),who=input("Leader UID അല്ലെങ്കിൽ Instagram ID",31,"text"),err=el("p",""),go=el("button","Details കാണാം →","btn go"),list=el("div","");
 err.style.color="var(--gold)";err.setAttribute("role","alert");f.append(err,go);
 f.onsubmit=async e=>{e.preventDefault();go.disabled=true;err.textContent="";list.replaceChildren();
  try{const{regs}=await post("/api/reg-find",{phone:phone.value.trim(),who:who.value.trim()});
   for(const r of regs)remember(r.tour,{id:r.id,k:r.k});
   if(regs.length===1)return location.href=mineUrl(regs[0].id,regs[0].k);
   list.replaceChildren(...regs.map(r=>link(r.tname+" · "+r.team+" →",mineUrl(r.id,r.k),"btn ghost go")))}
  catch(x){err.textContent=x.message}go.disabled=false};
 $("st").replaceChildren(f,list,link("Tournaments →","/tournaments","btn ghost go"),link("Contact admin",ADMIN,"btn ghost go"));
}
async function status(){
 const q=new URLSearchParams(location.search),shared=q.get("s"),saved=store.get("rexo-reg")||{},id=q.get("id")||saved.id,k=shared?"":q.get("k")||saved.k;
 if(q.has("find")||!id||!(k||shared))return findForm();
 let tries=0;
 const load=async()=>{
  try{const{reg}=await post("/api/reg",shared?{id,s:shared}:{id,k});if(!shared&&!adminView)remember(reg.tour,{id,k});if(shown!=="editing")draw(reg,id,k);if(reg.status==="confirmed"||reg.gateway==="expired")return}
  catch(x){if(!shown&&/കണ്ടില്ല/.test(x.message))return findForm()}
  if(++tries<120)setTimeout(load,tries<60?5000:15000);
 };
 load();
}
$("rf")?form():status();
