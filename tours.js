// Tournament registration, FamGateway UPI payment, invoice
"use strict";
const crypto = require("crypto");

module.exports = ({ db, bad, str, serial, limited, readState, site }) => {
  const FG = process.env.FAMGATEWAY_URL || "https://famgateway.in"; // URL override: test-ന് മാത്രം
  const KEY = () => process.env.FAMGATEWAY_API_KEY;
  const HOLD = 15 * 60000; // പണം അടയ്ക്കാത്ത slot ഇത്ര നേരം പിടിച്ചുവെക്കും
  const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10); // IST
  const isDate = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : "");
  const int = (v, min, max) => Math.min(max, Math.max(min, Math.floor(Number(v) || 0)));

  function cleanTour(t) {
    const out = { name: str(t.name, 80), date: isDate(t.date), time: str(t.time, 20), deadline: isDate(t.deadline), details: str(t.details, 1200), rules: str(t.rules, 3000),
      fee: int(t.fee, 0, 5000), prize: str(t.prize, 200), size: int(t.size, 1, 6), slots: int(t.slots, 1, 200), note: str(t.note, 500), open: t.open !== false, soon: t.soon === true, opens: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.opens) ? t.opens : "" };
    if (!out.name || (!out.date && !out.soon && !out.opens)) throw bad(400, "പേരും തീയതിയും വേണം (Coming soon ആണെങ്കിൽ തീയതി പിന്നീട് ഇടാം)");
    // Online Gaming Act 2025: fee വാങ്ങി സമ്മാനം കൊടുക്കുന്നത് നിരോധിച്ച "online money game" ആകാം
    if (out.fee && out.prize) throw bad(400, "Fee ഉള്ള tournament-ൽ prize വെക്കാൻ പറ്റില്ല (Online Gaming Act 2025). Fee 0 ആക്കൂ, അല്ലെങ്കിൽ prize ഒഴിവാക്കൂ");
    return out;
  }
  const nowIST = () => new Date(Date.now() + 19800000).toISOString().slice(0, 16);
  const publicTours = s => (s.tours || []).map(({ note, ...t }) => {
    // Coming soon: admin അങ്ങനെ വെച്ചാൽ, അല്ലെങ്കിൽ തുറക്കുന്ന സമയം ആകുന്നതുവരെ
    const soon = !!t.soon || (t.opens || "") > nowIST();
    return { ...t, soon, closed: !soon && (!t.open || !t.date || (t.deadline || t.date) < today()) };
  });
  const EDIT = 5 * 60000; // register / payment കഴിഞ്ഞ് ഇത്ര നേരം edit ചെയ്യാം
  const editLeft = r => Math.max(0, (r.paidAt || r.created) + EDIT - Date.now());
  const shareToken = r => crypto.createHash("sha256").update(r.key + "share").digest("hex").slice(0, 24);
  const same = (a, b) => { const h = v => crypto.createHash("sha256").update(String(v)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

  // ---------- Referral codes ----------
  const code = v => str(v, 16).toUpperCase().replace(/\s/g, "");
  function cleanRef(x) {
    const out = { code: code(x.code), owner: str(x.owner, 60), type: x.type === "pct" ? "pct" : "flat", value: int(x.value, 0, x.type === "pct" ? 100 : 5000), active: x.active !== false };
    if (!/^[A-Z0-9]{3,16}$/.test(out.code)) throw bad(400, "Code 3-16 അക്ഷരം / അക്കം (A-Z, 0-9)");
    if (!out.owner) throw bad(400, "ആരുടെ referral എന്ന് എഴുതണം");
    return out;
  }
  const off = (ref, fee) => Math.min(fee, ref.type === "pct" ? Math.round(fee * ref.value / 100) : ref.value);
  const findRef = (s, v) => {
    const ref = (s.refs || []).find(x => x.active && x.code === code(v));
    if (!ref) throw bad(400, "Referral code ശരിയല്ല");
    return ref;
  };
  async function refCheck(body, ip) {
    if (await limited("tref:" + ip, 20, 600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const s = await readState(true), t = (s.tours || []).find(x => x.id === body.tour);
    if (!t) throw bad(404, "Tournament കണ്ടില്ല");
    const ref = findRef(s, body.code), discount = off(ref, t.fee);
    return { ok: true, code: ref.code, discount, fee: t.fee - discount };
  }

  const holds = (r, now) => r.status === "confirmed" || now - r.created < HOLD;

  async function fg(url, options) {
    const r = await fetch(FG + url, { ...options, headers: { "x-api-key": KEY(), "content-type": "application/json" }, signal: AbortSignal.timeout(10000) });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw new Error("famgateway " + r.status);
    return d;
  }

  // Server തന്നെ gateway-യോട് ചോദിച്ച് ഉറപ്പിക്കും; browser / webhook പറയുന്നത് വിശ്വസിക്കില്ല
  async function verify(r) {
    if (r.status === "confirmed" || !r.order || !KEY()) return r;
    try {
      const id = encodeURIComponent(r.order), st = await fg("/api/checkout-status.php?order_id=" + id);
      if (st.status !== "success") { r.gateway = str(st.status, 20); return r; }
      const v = await fg("/api/verify-order.php?api_key=" + encodeURIComponent(KEY()) + "&order_id=" + id), d = v.data || v;
      const ref = str(d.utr || d.transaction_id, 40);
      if (v.status !== "success" || d.order_id !== r.order || !(Number(d.amount) >= r.fee) || (d.status && d.status !== "success") || !ref) {
        console.error("famgateway mismatch " + r.order); r.gateway = "check"; return r;
      }
      Object.assign(r, { status: "confirmed", gateway: "success", utr: ref, paid: Number(d.amount), paidAt: Date.now(), method: "UPI" });
      await db.setReg(r);
    } catch (e) { console.error(e.message); }
    return r;
  }

  const get = async id => /^r[a-f0-9]{20}$/.test(id) && await db.getReg(id);
  const find = async (id, k) => {
    const r = await get(id);
    if (!r || !same(r.key, k)) throw bad(404, "Registration കണ്ടില്ല");
    return r;
  };
  const view = async r => {
    const t = ((await readState()).tours || []).find(x => x.id === r.tour);
    const { key, refOwner, downloads, ...rest } = r;
    return { ...rest, note: r.status === "confirmed" ? t?.note || "" : "", share: shareToken(r), editLeft: editLeft(r) };
  };
  // share link: കാണാൻ മാത്രം; phone മറച്ച്, admin message (room ID/password) ഇല്ലാതെ
  const publicView = r => {
    const { key, refOwner, ref, checkoutUrl, order, downloads, ...rest } = r;
    return { ...rest, phone: "••••••" + r.phone.slice(-4), note: "", readonly: true };
  };

  const insta = v => str(v, 31).replace(/^@/, "");
  function details(body, size) {
    const d = { team: str(body.team, 30), leader: str(body.leader, 40), instagram: insta(body.instagram), teamInstagram: insta(body.teamInstagram), phone: str(body.phone, 16).replace(/[\s-]/g, "").replace(/^\+91/, ""),
      players: (Array.isArray(body.players) ? body.players : []).slice(0, size).map(p => ({ name: str(p?.name, 30), uid: str(p?.uid, 12) })) };
    if (!d.team || !d.leader) throw bad(400, "Team പേരും leader പേരും വേണം");
    if (!/^[A-Za-z0-9._]{1,30}$/.test(d.instagram) || (d.teamInstagram && !/^[A-Za-z0-9._]{1,30}$/.test(d.teamInstagram))) throw bad(400, "Instagram ID ശരിയല്ല");
    if (!/^[6-9]\d{9}$/.test(d.phone)) throw bad(400, "Phone number ശരിയല്ല (10 അക്കം)");
    if (d.players.length !== size || d.players.some(p => !p.name || !/^\d{8,12}$/.test(p.uid))) throw bad(400, "എല്ലാ players-ന്റെയും പേരും UID-യും വേണം");
    if (new Set(d.players.map(p => p.uid)).size !== d.players.length) throw bad(400, "ഒരേ UID രണ്ട് തവണ");
    return d;
  }
  function clash(list, d) {
    if (list.some(x => x.phone === d.phone)) throw bad(409, "ഈ phone number-ൽ ഇതിനകം registration ഉണ്ട്. നിങ്ങളുടെ registration link തുറക്കൂ, അല്ലെങ്കിൽ admin-നെ contact ചെയ്യൂ");
    const uids = new Set(d.players.map(p => p.uid));
    if (list.some(x => x.players.some(p => uids.has(p.uid)))) throw bad(409, "ഈ UID ഇതിനകം register ചെയ്തിട്ടുണ്ട്. പണം അടച്ചില്ലെങ്കിൽ 15 മിനിറ്റ് കഴിഞ്ഞ് ശ്രമിക്കൂ");
  }

  // ഏത് device-ൽ നിന്നും സ്വന്തം registration കണ്ടെത്താൻ: phone + (ഒരു player UID അല്ലെങ്കിൽ Instagram ID)
  async function lookup(body, ip) {
    const phone = str(body.phone, 16).replace(/[\s-]/g, "").replace(/^\+91/, ""), who = str(body.who, 31).replace(/^@/, "").toLowerCase();
    if (!/^[6-9]\d{9}$/.test(phone) || !/^[a-z0-9._]{1,30}$/.test(who)) throw bad(400, "Phone number-ഉം UID / Instagram ID-യും ശരിയായി അടിക്കൂ");
    if (await limited("tfind:" + ip, 8, 600000) || await limited("tfind:p" + phone, 8, 3600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const match = r => r.players.some(p => p.uid === who) || [r.instagram, r.teamInstagram].some(h => h && h.toLowerCase() === who);
    const now = Date.now(), list = (await db.listRegs()).filter(r => r.phone === phone && holds(r, now) && match(r));
    if (!list.length) throw bad(404, "ഈ വിവരങ്ങളിൽ registration കണ്ടില്ല");
    return { ok: true, regs: list.sort((a, b) => b.created - a.created).map(r => ({ id: r.id, k: r.key, tour: r.tour, tname: r.tname, team: r.team })) };
  }

  // invoice download എണ്ണം (admin panel-ന്)
  async function downloaded(body, ip) {
    if (await limited("tdl:" + ip, 30, 600000)) return { ok: true };
    const r = await get(str(body.id, 30));
    if (!r || !(body.s ? same(shareToken(r), str(body.s, 40)) : same(r.key, str(body.k, 40)))) throw bad(404, "Registration കണ്ടില്ല");
    if (r.status === "confirmed") await db.setReg({ ...r, downloads: (r.downloads || 0) + 1 });
    return { ok: true };
  }

  async function edit(body, ip) {
    if (await limited("tedit:" + ip, 20, 600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const first = await find(str(body.id, 30), str(body.k, 40));
    return serial(async () => {
      const r = await db.getReg(first.id);
      if (!editLeft(r) || !holds(r, Date.now())) throw bad(403, "Edit ചെയ്യാനുള്ള 5 മിനിറ്റ് കഴിഞ്ഞു. Admin-നെ contact ചെയ്യൂ");
      const d = details(body, r.players.length), now = Date.now();
      clash((await db.listRegs()).filter(x => x.id !== r.id && x.tour === r.tour && holds(x, now)), d);
      const next = { ...r, ...d, edited: now };
      await db.setReg(next);
      return { ok: true, reg: await view(next) };
    });
  }

  async function register(body, ip) {
    if (await limited("treg:" + ip, 6, 3600000) || await limited("treg:all", 150, 3600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    if (body.website) throw bad(400, "Bad request");
    const state = await readState(true), t = publicTours(state).find(x => x.id === body.tour);
    if (!t || t.closed || t.soon) throw bad(410, t?.soon ? "Registration ഇതുവരെ തുറന്നിട്ടില്ല" : "Registration അടച്ചു");
    const reg = details(body, t.size);
    if (body.rules !== true || body.age !== true) throw bad(400, "Rules സമ്മതിക്കണം");
    let fee = t.fee;
    if (code(body.ref)) {
      const ref = findRef(state, body.ref), discount = off(ref, t.fee);
      fee -= discount;
      Object.assign(reg, { ref: ref.code, refOwner: ref.owner, listFee: t.fee, discount });
    }
    if (fee && !KEY()) throw bad(503, "Payment ഇതുവരെ set ചെയ്തിട്ടില്ല. Admin-നെ അറിയിക്കൂ");

    return serial(async () => {
      if (await limited("tlock:" + t.id, 1, 2000)) throw bad(429, "വേറൊരു team register ചെയ്യുന്നു. ഒന്നുകൂടി ഞെക്കൂ");
      const now = Date.now(), list = (await db.listRegs()).filter(x => x.tour === t.id && holds(x, now));
      clash(list, reg);
      if (list.length >= t.slots) throw bad(409, "Slots എല്ലാം നിറഞ്ഞു");
      const id = "r" + crypto.randomBytes(10).toString("hex"), key = crypto.randomBytes(18).toString("hex");
      const r = { id, key, no: "TRX-REG-" + crypto.randomBytes(3).toString("hex").toUpperCase(), tour: t.id, tname: t.name, date: t.date, time: t.time, fee, created: now, ...reg,
        status: fee ? "pending" : "confirmed", method: fee ? "" : t.fee ? "Referral code" : "Free" };
      let pay = "";
      if (fee) {
        let d;
        try {
          d = (await fg("/api/create-order", { method: "POST", body: JSON.stringify({ amount: fee, redirect_url: `${site()}/registration?id=${id}&k=${key}`, webhook_url: `${site()}/api/fg-webhook` }) })).data;
        } catch (e) { console.error(e.message); }
        if (!d?.order_id || !String(d.checkout_url).startsWith("https://famgateway.in/")) throw bad(502, "Payment തുടങ്ങാൻ പറ്റിയില്ല. കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
        Object.assign(r, { order: str(d.order_id, 40), payable: Number(d.payable_amount || d.amount) || fee });
        pay = r.checkoutUrl = String(d.checkout_url);
      }
      await db.addReg(r);
      return { ok: true, id, k: key, pay };
    });
  }

  async function status(body, ip) {
    if (await limited("tstat:" + ip, 200, 600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const id = str(body.id, 30);
    if (body.s) {
      const r = await get(id);
      if (!r || !same(shareToken(r), str(body.s, 40))) throw bad(404, "Registration കണ്ടില്ല");
      return { ok: true, reg: publicView(await verify(r)) };
    }
    return { ok: true, reg: await view(await verify(await find(id, str(body.k, 40)))) };
  }

  async function webhook(body, ip) {
    if (await limited("fgw:" + ip, 60, 600000)) throw bad(429, "slow down");
    const order = str(body.order_id, 40), r = order && (await db.listRegs()).find(x => x.order === order);
    if (r) await verify(r);
    return { ok: true };
  }

  async function admin(a, body) {
    if (a === "regCheck" || a === "regConfirm") {
      const r = await db.getReg(str(body.id, 30));
      if (!r) throw bad(404, "കണ്ടില്ല");
      if (a === "regCheck") await verify(r);
      else if (r.status !== "confirmed") await db.setReg({ ...r, status: "confirmed", method: "UPI (admin verified)", utr: str(body.utr, 40), paid: r.fee, paidAt: Date.now() });
    }
    if (a === "regDel") await db.delReg(str(body.id, 30));
  }

  return { cleanTour, cleanRef, publicTours, register, status, webhook, admin, refCheck, edit, lookup, downloaded };
};
