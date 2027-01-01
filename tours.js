// Tournament registration, FamGateway UPI payment, invoice
"use strict";
const crypto = require("crypto"), fs = require("fs"), path = require("path"), zlib = require("zlib");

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

  const find = async (id, k) => {
    const r = /^r[a-f0-9]{20}$/.test(id) && await db.getReg(id);
    const h = v => crypto.createHash("sha256").update(String(v)).digest();
    if (!r || !crypto.timingSafeEqual(h(r.key), h(k))) throw bad(404, "Registration കണ്ടില്ല");
    return r;
  };
  const view = async r => {
    const t = ((await readState()).tours || []).find(x => x.id === r.tour);
    const { key, ...rest } = r;
    return { ...rest, note: r.status === "confirmed" ? t?.note || "" : "" };
  };

  async function register(body, ip) {
    if (await limited("treg:" + ip, 6, 3600000) || await limited("treg:all", 150, 3600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    if (body.website) throw bad(400, "Bad request");
    const t = publicTours(await readState(true)).find(x => x.id === body.tour);
    if (!t || t.closed || t.soon) throw bad(410, t?.soon ? "Registration ഇതുവരെ തുറന്നിട്ടില്ല" : "Registration അടച്ചു");
    const insta = v => str(v, 31).replace(/^@/, "");
    const reg = { team: str(body.team, 30), leader: str(body.leader, 40), instagram: insta(body.instagram), teamInstagram: insta(body.teamInstagram), phone: str(body.phone, 16).replace(/[\s-]/g, "").replace(/^\+91/, ""),
      players: (Array.isArray(body.players) ? body.players : []).slice(0, t.size).map(p => ({ name: str(p?.name, 30), uid: str(p?.uid, 12) })) };
    if (!reg.team || !reg.leader) throw bad(400, "Team പേരും leader പേരും വേണം");
    if (!/^[A-Za-z0-9._]{1,30}$/.test(reg.instagram) || (reg.teamInstagram && !/^[A-Za-z0-9._]{1,30}$/.test(reg.teamInstagram))) throw bad(400, "Instagram ID ശരിയല്ല");
    if (!/^[6-9]\d{9}$/.test(reg.phone)) throw bad(400, "Phone number ശരിയല്ല (10 അക്കം)");
    if (reg.players.length !== t.size || reg.players.some(p => !p.name || !/^\d{8,12}$/.test(p.uid))) throw bad(400, "എല്ലാ players-ന്റെയും പേരും UID-യും വേണം");
    if (new Set(reg.players.map(p => p.uid)).size !== reg.players.length) throw bad(400, "ഒരേ UID രണ്ട് തവണ");
    if (body.rules !== true || body.age !== true) throw bad(400, "Rules സമ്മതിക്കണം");
    if (t.fee && !KEY()) throw bad(503, "Payment ഇതുവരെ set ചെയ്തിട്ടില്ല. Admin-നെ അറിയിക്കൂ");

    return serial(async () => {
      if (await limited("tlock:" + t.id, 1, 2000)) throw bad(429, "വേറൊരു team register ചെയ്യുന്നു. ഒന്നുകൂടി ഞെക്കൂ");
      const now = Date.now(), list = (await db.listRegs()).filter(x => x.tour === t.id && holds(x, now));
      const uids = new Set(reg.players.map(p => p.uid));
      if (list.some(x => x.players.some(p => uids.has(p.uid)))) throw bad(409, "ഈ UID ഇതിനകം register ചെയ്തിട്ടുണ്ട്. പണം അടച്ചില്ലെങ്കിൽ 15 മിനിറ്റ് കഴിഞ്ഞ് ശ്രമിക്കൂ");
      if (list.length >= t.slots) throw bad(409, "Slots എല്ലാം നിറഞ്ഞു");
      const id = "r" + crypto.randomBytes(10).toString("hex"), key = crypto.randomBytes(18).toString("hex");
      const r = { id, key, no: "TRX-REG-" + crypto.randomBytes(3).toString("hex").toUpperCase(), tour: t.id, tname: t.name, date: t.date, time: t.time, fee: t.fee, created: now, ...reg,
        status: t.fee ? "pending" : "confirmed", method: t.fee ? "" : "Free" };
      let pay = "";
      if (t.fee) {
        let d;
        try {
          d = (await fg("/api/create-order", { method: "POST", body: JSON.stringify({ amount: t.fee, redirect_url: `${site()}/registration?id=${id}&k=${key}`, webhook_url: `${site()}/api/fg-webhook` }) })).data;
        } catch (e) { console.error(e.message); }
        if (!d?.order_id || !String(d.checkout_url).startsWith("https://famgateway.in/")) throw bad(502, "Payment തുടങ്ങാൻ പറ്റിയില്ല. കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
        Object.assign(r, { order: str(d.order_id, 40), payable: Number(d.payable_amount || d.amount) || t.fee });
        pay = r.checkoutUrl = String(d.checkout_url);
      }
      await db.addReg(r);
      return { ok: true, id, k: key, pay };
    });
  }

  async function status(body, ip) {
    if (await limited("tstat:" + ip, 200, 600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    return { ok: true, reg: await view(await verify(await find(str(body.id, 30), str(body.k, 40)))) };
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

  // ---------- Invoice: ഗിൽഡിന്റെ Word format-ൽ വിവരങ്ങൾ നിറയ്ക്കുന്നു ----------
  const crcTable = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function rezip(zip, name, edit) {
    const end = zip.lastIndexOf(Buffer.from([80, 75, 5, 6])), parts = [], dir = [];
    let p = zip.readUInt32LE(end + 16), offset = 0;
    for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
      const method = zip.readUInt16LE(p + 10), size = zip.readUInt32LE(p + 20), n = zip.readUInt16LE(p + 28), at = zip.readUInt32LE(p + 42);
      const file = zip.subarray(p + 46, p + 46 + n), start = at + 30 + zip.readUInt16LE(at + 26) + zip.readUInt16LE(at + 28), packed = zip.subarray(start, start + size);
      let data = method ? zlib.inflateRawSync(packed) : packed;
      if (file.toString() === name) data = Buffer.from(edit(data.toString()));
      const out = zlib.deflateRawSync(data), local = Buffer.alloc(30), entry = Buffer.alloc(46);
      local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt16LE(33, 12);
      local.writeUInt32LE(crc(data), 14); local.writeUInt32LE(out.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n, 26);
      entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); local.copy(entry, 6, 4, 30); entry.writeUInt32LE(offset, 42);
      parts.push(local, file, out); dir.push(entry, file); offset += 30 + n + out.length;
      p += 46 + n + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
    }
    const central = Buffer.concat(dir), tail = Buffer.alloc(22);
    tail.writeUInt32LE(0x06054b50, 0); tail.writeUInt16LE(dir.length / 2, 8); tail.writeUInt16LE(dir.length / 2, 10); tail.writeUInt32LE(central.length, 12); tail.writeUInt32LE(offset, 16);
    return Buffer.concat([...parts, central, tail]);
  }
  const day = v => new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
  function invoice(r) {
    const money = "₹ " + (r.paid || 0);
    // template-ലെ text-കളുടെ ക്രമനമ്പർ → പുതിയ text
    const fill = { 5: r.no, 7: day(r.paidAt || r.created), 9: r.tname, 11: day(r.date + "T12:00:00Z"), 14: r.team, 16: r.leader,
      18: r.players.map(p => `${p.name} (${p.uid})`).join(", "), 20: r.phone, 22: "@" + r.instagram + (r.teamInstagram ? " · team @" + r.teamInstagram : ""), 24: String(r.players.length),
      32: String(r.fee), 33: String(r.fee), 35: "₹ " + r.fee, 38: r.fee ? "PAID" : "FREE ENTRY", 40: money, 42: "₹ 0", 44: r.method, 45: "TRANSACTION ID / UTR: " + (r.utr || "—") };
    const esc = v => String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    fill[53] = "6. Registration fees are non-refundable, including for withdrawal, absence or disqualification. A full refund is given only if the tournament is cancelled or the organiser is unable to let the team play.";
    let i = 0;
    return rezip(fs.readFileSync(path.join(__dirname, "invoice.docx")), "word/document.xml",
      xml => xml.replace(/(<w:t(?: [^>]*)?>)([^<]*)(<\/w:t>)/g, (m, a, old, z) => { const v = fill[i++]; return v === undefined ? m : a + esc(v) + z; }));
  }

  return { cleanTour, publicTours, register, status, webhook, admin, find, invoice };
};
