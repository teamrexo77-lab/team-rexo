// Invoice PDF: ഗിൽഡിന്റെ template (invoice-bg.jpg) മേൽ വിവരങ്ങൾ എഴുതി PDF ഉണ്ടാക്കുന്നു
async function invoicePDF(r){
 const W=1406,H=1988,S=W/595.304;
 const img=new Image();img.src="/invoice-bg.jpg";await img.decode();
 await document.fonts.load("16px Manjari","അ").catch(()=>{});
 const c=document.createElement("canvas");c.width=W;c.height=H;
 const g=c.getContext("2d");g.drawImage(img,0,0,W,H);g.textBaseline="alphabetic";
 // x, y: template-ലെ സ്ഥാനം (pt)
 const put=(text,x,y,max=150,bold=false,color="#222")=>{let size=7.6;const font=()=>g.font=(bold?"700 ":"400 ")+size*S+"px Inter,'Liberation Sans',Roboto,Arial,Manjari,sans-serif";
  font();while(size>4.5&&g.measureText(text).width>max*S){size-=.2;font()}g.fillStyle=color;g.fillText(text,x*S,(y-1.9)*S,max*S)};
 const day=v=>new Date(v).toLocaleDateString("en-GB",{timeZone:"Asia/Kolkata"});
 put(r.no,112.65,125.2);put(day(r.paidAt||r.created),350.2,125.2);
 put(r.tname,112.65,137.45,215);put(r.date?day(r.date+"T12:00:00Z"):"—",350.2,137.45);
 put(r.team,123.4,163.45);put(r.leader,357.4,163.45,190);
 r.players.forEach((p,i)=>put(p.name+" ("+p.uid+")",123.4,194-(r.players.length-1)*4.55+i*9.1,155));
 put(r.phone,357.4,195.95);put(String(r.players.length),357.4,232.5);
 put("@"+r.instagram,123.4,r.teamInstagram?227.5:232,155);if(r.teamInstagram)put("team @"+r.teamInstagram,123.4,236.7,155);
 const list=r.discount?r.listFee:r.fee;
 if(r.discount)put("(Referral "+(r.ref?r.ref+" ":"")+"− ₹"+r.discount+")",135,274.8,125,false,"#c1182f");
 put(String(list),321.45,274.8);put(String(r.fee),429.45,274.8);put("₹ "+r.fee,429.45,287.55,100,true,"#c1182f");
 put(r.fee?"PAID":r.discount?"REFERRAL (₹ 0)":"FREE ENTRY",123.4,314.1);put("₹ "+(r.paid||0),357.4,314.1);
 put("₹ 0",123.4,326.35);put(r.method||"—",357.4,326.35,190);
 put("TRANSACTION ID / UTR: "+(r.utr||"—"),40.65,338.6,250,true);

 // JPEG ഒരു A4 PDF page ആക്കുന്നു
 const jpg=Uint8Array.from(atob(c.toDataURL("image/jpeg",.92).split(",")[1]),x=>x.charCodeAt(0));
 const enc=new TextEncoder(),parts=[],at=[];let n=0;
 const add=x=>{const b=typeof x==="string"?enc.encode(x):x;parts.push(b);n+=b.length};
 const obj=(i,body,stream)=>{at[i]=n;add(i+" 0 obj\n"+body+"\n");if(stream){add("stream\n");add(stream);add("\nendstream\n")}add("endobj\n")};
 const draw="q 595.304 0 0 841.89 0 0 cm /I Do Q";
 add("%PDF-1.4\n");
 obj(1,"<</Type/Catalog/Pages 2 0 R>>");
 obj(2,"<</Type/Pages/Kids[3 0 R]/Count 1>>");
 obj(3,"<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.304 841.89]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>");
 obj(4,"<</Type/XObject/Subtype/Image/Width "+W+"/Height "+H+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+jpg.length+">>",jpg);
 obj(5,"<</Length "+draw.length+">>",draw);
 const xref=n;
 add("xref\n0 6\n0000000000 65535 f \n"+[1,2,3,4,5].map(i=>String(at[i]).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n"+xref+"\n%%EOF");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(parts,{type:"application/pdf"}));a.download=r.no+".pdf";
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
