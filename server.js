// TEAM REXO server. Dependencies ഒന്നുമില്ല (Node 18+).
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { ADMIN_USER, ADMIN_PASS, ADMIN_TOTP, SERVICE_ACCOUNT, PORT = 3000 } = process.env;
// Vercel-ൽ ഒരേ സമയം പല instances ഓടാം; അതുകൊണ്ട് memory-യെ വിശ്വസിക്കാതെ database നോക്കും
const SERVERLESS = !!process.env.VERCEL;
if (!ADMIN_USER || !ADMIN_PASS || ADMIN_PASS.length < 10) { console.error("Set ADMIN_USER and ADMIN_PASS (10+ characters)"); process.exit(1); }
if (!SERVICE_ACCOUNT && (process.env.RENDER || SERVERLESS)) { console.error("Set SERVICE_ACCOUNT, otherwise data is lost on every restart"); process.exit(1); }

// ---------- storage: Firestore (REST), or memory for local testing ----------
function firestore(sa) {
  const root = (process.env.FIRESTORE_URL || "https://firestore.googleapis.com") + `/v1/projects/${sa.project_id}/databases/(default)/documents`;
  let token = "", until = 0;
  const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
  async function auth() {
    if (Date.now() < until) return token;
    const iat = Math.floor(Date.now() / 1000);
    const body = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: sa.token_uri, iat, exp: iat + 3600 });
    const jwt = body + "." + crypto.sign("RSA-SHA256", Buffer.from(body), sa.private_key).toString("base64url");
    const r = await fetch(sa.token_uri, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
    if (!r.ok) throw new Error("token " + r.status);
    const d = await r.json(); token = d.access_token; until = Date.now() + 3000000; return token;
  }
  async function call(method, url, body) {
    const r = await fetch(root + url, { method, headers: { authorization: "Bearer " + await auth(), "content-type": "application/json" }, body: body && JSON.stringify(body) });
    if (!r.ok) {
      const text = await r.text();
      // ഇല്ലാത്ത document വായിക്കുന്നത് പ്രശ്നമല്ല; database തന്നെ ഇല്ലെങ്കിലോ save പരാജയപ്പെട്ടാലോ error
      if (r.status === 404 && method === "GET" && !/database[^"]*does not exist/i.test(text)) return null;
      throw Object.assign(new Error("firestore " + r.status + " " + text.slice(0, 300)), { db: true });
    }
    return r.json();
  }
  const wrap = o => ({ fields: { json: { stringValue: JSON.stringify(o) } } }), // ഈ app എഴുതാത്ത (console-ൽ കൈകൊണ്ട് ഉണ്ടാക്കിയ / പഴയ) documents ഒഴിവാക്കും
  open = d => { try { return JSON.parse(d.fields.json.stringValue); } catch { return null; } };
  return {
    // atomic counter: എത്ര instances ഉണ്ടെങ്കിലും എണ്ണം ശരിയായിരിക്കും
    bump: async key => {
      const d = await call("POST", ":commit", { writes: [{ transform: { document: `projects/${sa.project_id}/databases/(default)/documents/limits/${key}`, fieldTransforms: [{ fieldPath: "n", increment: { integerValue: "1" } }] } }] });
      return Number(d.writeResults[0].transformResults[0].integerValue);
    },
    getSessions: async () => { const d = await call("GET", "/server/sessions"); return d && open(d); },
    setSessions: o => call("PATCH", "/server/sessions", wrap(o)),
    getState: async () => { const d = await call("GET", "/server/state"); return d && open(d); },
    setState: s => call("PATCH", "/server/state", wrap(s)),
    addApp: a => call("POST", "/applications?documentId=" + a.id, wrap(a)),
    delApp: id => call("DELETE", "/applications/" + encodeURIComponent(id)),
    setImg: (id, data) => call("PATCH", "/images/" + id, wrap({ data })),
    getImg: async id => { const d = await call("GET", "/images/" + id), o = d && open(d); return o && o.data; },
    delImg: id => call("DELETE", "/images/" + id),
    listApps: async () => {
      let all = [], page = "";
      do { const d = await call("GET", "/applications?pageSize=300" + (page && "&pageToken=" + encodeURIComponent(page))) || {};
        all = all.concat((d.documents || []).map(open).filter(Boolean)); page = d.nextPageToken || ""; } while (page);
      return all;
    }
  };
}
function memory() {
  let state = null; const apps = new Map(), imgs = new Map();
  let saved = {}; const counts = new Map();
  return { bump: async k => { counts.set(k, (counts.get(k) || 0) + 1); return counts.get(k); }, getSessions: async () => saved, setSessions: async o => { saved = o; }, setImg: async (id, d) => imgs.set(id, d), getImg: async id => imgs.get(id), delImg: async id => imgs.delete(id), getState: async () => state, setState: async s => { state = s; }, addApp: async a => apps.set(a.id, a), delApp: async id => apps.delete(id), listApps: async () => [...apps.values()] };
}
const db = SERVICE_ACCOUNT ? firestore(JSON.parse(SERVICE_ACCOUNT)) : memory();

let cached = null, cachedAt = 0;
const readState = async fresh => {
  if (!cached || fresh || (SERVERLESS && Date.now() - cachedAt > 5000)) { cached = { cfg: null, members: null, giveaways: [], team: [], ...(await db.getState()) }; cachedAt = Date.now(); }
  return cached;
};
let queue = Promise.resolve();
const serial = fn => (queue = queue.then(fn, fn));

// ---------- security helpers ----------
const sessions = new Map(), hits = new Map();
// Login sessions database-ൽ സൂക്ഷിക്കുന്നു (server restart ആയാലും പോകില്ല). Token-ന്റെ hash മാത്രം; ADMIN_PASS മാറ്റിയാൽ എല്ലാം അസാധുവാകും.
const SESSION_MS = 12 * 3600000;
const sign = token => crypto.createHmac("sha256", ADMIN_PASS).update(token).digest("hex");
let loading = null;
const loadSessions = () => (!SERVERLESS && loading) || (loading = db.getSessions().then(o => { sessions.clear(); for (const [k, v] of Object.entries(o || {})) sessions.set(k, v); }).catch(e => { loading = null; throw e; }));
const saveSessions = () => serial(() => db.setSessions(Object.fromEntries(sessions))).catch(e => console.error(e.message));
async function limited(key, max, ms) {
  if (SERVERLESS) return await db.bump(crypto.createHash("sha256").update(key).digest("hex").slice(0, 32) + "-" + Math.floor(Date.now() / ms)) > max;
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < ms);
  list.push(now); hits.set(key, list); return list.length > max;
}
setInterval(() => { hits.clear(); for (const [k, v] of sessions) if (v < Date.now()) sessions.delete(k); }, 3600000).unref();
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash("sha256").update(String(a)).digest(), crypto.createHash("sha256").update(b).digest());
const bad = (status, error) => Object.assign(new Error(error), { status });
const str = (v, n) => String(v ?? "").trim().slice(0, n);

// ---------- 2FA (TOTP, Google Authenticator) ----------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function totpKey(t) {
  const bits = [...t.toUpperCase().replace(/[^A-Z2-7]/g, "")].map(c => B32.indexOf(c).toString(2).padStart(5, "0")).join("");
  return Buffer.from((bits.match(/.{8}/g) || []).map(b => parseInt(b, 2)));
}
function totp(step) {
  const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", totpKey(ADMIN_TOTP)).update(c).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
}
let lastStep = 0;
function otpStep(code) {
  const now = Math.floor(Date.now() / 30000);
  return [now - 1, now, now + 1].find(s => s > lastStep && same(code, totp(s))) || 0;
}
if (ADMIN_TOTP && totpKey(ADMIN_TOTP).length < 10) { console.error("ADMIN_TOTP is too short"); process.exit(1); }
if (!ADMIN_TOTP) console.log("2FA is OFF. To turn it on, set ADMIN_TOTP to a 32-character key (A-Z, 2-7) and add the same key to an authenticator app.");

// ---------- input cleaning ----------
const CFG = ["theme","bannerTitle","bannerText","bannerLink","bannerImage","ticker","leader","instagram","members","honor","points","level","guildId","glory","war","aboutLine","about","rules"];
function cleanCfg(c = {}) {
  const o = {}; for (const k of CFG) if (c[k] !== undefined) o[k] = str(c[k], k === "bannerImage" ? 600000 : 3000);
  if (o.bannerImage && !o.bannerImage.startsWith("data:image/")) o.bannerImage = "";
  return o;
}
const cleanMembers = list => (Array.isArray(list) ? list.slice(0, 100) : []).map(p => ({ id: str(p.id, 40), name: str(p.name, 40), uid: str(p.uid, 12), role: str(p.role, 10), level: str(p.level, 10), rank: str(p.rank, 30) }));

// ---------- API ----------
async function api(req, url, body, ip) {
  const now = Date.now(), route = req.method + " " + url.pathname;
  if (route === "GET /api/public") {
    const s = await readState();
    return { ok: true, cfg: s.cfg, members: s.members, team: s.team, giveaways: s.giveaways.map(({ code, ...g }) => g) };
  }
  const m = url.pathname.match(/^\/api\/gifts\/([\w-]+)\/code$/);
  if (m && req.method === "GET") {
    if (await limited("code:" + ip, 30, 600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const g = (await readState()).giveaways.find(x => x.id === m[1] && x.opens <= now && x.ends > now);
    if (!g) throw bad(404, "Code ലഭ്യമല്ല");
    return { ok: true, code: g.code };
  }
  if (route === "POST /api/apply") {
    if (await limited("apply:" + ip, 5, 3600000) || await limited("apply:all", 200, 3600000)) throw bad(429, "കുറച്ച് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    if (body.website) return { ok: true }; // bot trap
    const uid = str(body.uid, 20), instagram = str(body.instagram, 40).replace(/^@/, ""), email = str(body.email, 100), age = Number(body.age);
    if (!/^\d{8,12}$/.test(uid) || !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) throw bad(400, "UID / Instagram ID ശരിയല്ല");
    if (!(Number.isInteger(age) && age >= 13 && age <= 99) || body.terms !== true || (age < 18 && body.guardian !== true)) throw bad(400, "വയസ്സ് / സമ്മതം ശരിയല്ല");
    if ((await db.listApps()).some(x => x.uid === uid)) throw bad(409, "ഈ UID-യുടെ അപേക്ഷ ഇതിനകം ഉണ്ട്");
    await db.addApp({ id: crypto.randomUUID(), time: now, uid, instagram, email, age, guardian: age < 18 });
    return { ok: true };
  }
  if (route === "POST /api/login") {
    if (await limited("login:" + ip, 8, 900000) || await limited("login:all", 60, 900000)) throw bad(429, "കുറേ തവണ തെറ്റി. 15 മിനിറ്റ് കഴിഞ്ഞ് ശ്രമിക്കൂ");
    const ok = same(body.user, ADMIN_USER) & same(body.pass, ADMIN_PASS);
    const step = ADMIN_TOTP ? otpStep(str(body.otp, 6)) : 1;
    if (!ok || !step) { console.log("failed login from", ip); await new Promise(r => setTimeout(r, 1000)); throw bad(401, "Login വിവരങ്ങൾ തെറ്റാണ്"); }
    if (ADMIN_TOTP && SERVERLESS && await db.bump("otp-" + step) > 1) throw bad(401, "ഈ 2FA code ഉപയോഗിച്ചു കഴിഞ്ഞു. അടുത്തത് വരട്ടെ");
    if (ADMIN_TOTP) lastStep = step;
    console.log("admin login from", ip);
    await loadSessions();
    for (const [k, v] of sessions) if (v < now) sessions.delete(k);
    while (sessions.size >= 5) sessions.delete([...sessions].sort((a, b) => a[1] - b[1])[0][0]);
    const token = crypto.randomBytes(32).toString("hex"); sessions.set(sign(token), now + SESSION_MS);
    await saveSessions();
    return { ok: true, token, expires: now + SESSION_MS };
  }
  if (route === "POST /api/admin") {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    await loadSessions();
    const key = sign(token);
    if (!(sessions.get(key) > now)) throw bad(401, "വീണ്ടും login ചെയ്യൂ");
    if (body.action === "logout") { sessions.delete(key); await saveSessions(); return { ok: true }; }
    return serial(async () => {
      const s = structuredClone(await readState(SERVERLESS)), a = body.action;
      if (a === "saveCfg") s.cfg = cleanCfg(body.cfg);
      if (a === "saveMembers") s.members = cleanMembers(body.members);
      if (a === "addGift") {
        const g = body.gift || {};
        if (!str(g.code, 60) || !(Number(g.ends) > Number(g.opens))) throw bad(400, "Giveaway വിവരങ്ങൾ ശരിയല്ല");
        s.giveaways = [...s.giveaways.slice(-19), { id: crypto.randomUUID(), title: str(g.title, 60), info: str(g.info, 200), code: str(g.code, 60), opens: Number(g.opens), ends: Number(g.ends) }];
      }
      if (a === "delGift") s.giveaways = s.giveaways.filter(g => g.id !== body.id);
      if (a === "delApp") await db.delApp(str(body.id, 60));
      let oldImg = "";
      if (a === "savePerson") {
        const p = body.person || {}, i = s.team.findIndex(x => x.id === p.id), old = s.team[i];
        const person = { id: old ? old.id : crypto.randomUUID(), name: str(p.name, 40), role: ["Leader", "Officer"].includes(p.role) ? p.role : "Officer", text: str(p.text, 400), img: old ? old.img : "" };
        if (!person.name) throw bad(400, "പേര് വേണം");
        if (!old && s.team.length >= 12) throw bad(400, "12 പേരിൽ കൂടുതൽ പറ്റില്ല");
        if (p.photo) {
          if (!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.photo) || p.photo.length > 700000) throw bad(400, "ചിത്രം ശരിയല്ല");
          oldImg = person.img; person.img = crypto.randomUUID();
          await db.setImg(person.img, p.photo);
        }
        if (!person.img) throw bad(400, "ഒരു photo തിരഞ്ഞെടുക്കൂ");
        if (old) s.team[i] = person; else s.team.push(person);
      }
      if (a === "delPerson") { oldImg = (s.team.find(x => x.id === body.id) || {}).img || ""; s.team = s.team.filter(x => x.id !== body.id); }
      if (["saveCfg", "saveMembers", "addGift", "delGift", "savePerson", "delPerson"].includes(a)) { await db.setState(s); cached = s; cachedAt = Date.now(); }
      if (oldImg) await db.delImg(oldImg).catch(e => console.error(e.message));
      const apps = [];
      for (const x of await db.listApps()) if (now - x.time > 30 * 86400000) await db.delApp(x.id); else apps.push(x);
      return { ok: true, cfg: s.cfg, members: s.members, team: s.team, giveaways: s.giveaways, apps: apps.sort((x, y) => y.time - x.time) };
    });
  }
  throw bad(404, "Not found");
}

// ---------- server ----------
// ഈ files-ലെ scripts മാത്രമേ browser run ചെയ്യൂ (Content Security Policy)
const hashes = ["index.html", "admin.html"].flatMap(f => [...fs.readFileSync(path.join(__dirname, f), "utf8").matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => "'sha256-" + crypto.createHash("sha256").update(m[1].replace(/\r\n?/g, "\n")).digest("base64") + "'"));
const CSP = `default-src 'none'; script-src 'self' ${hashes.join(" ")}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
const FILES = { "/": "index.html", "/index.html": "index.html", "/admin": "admin.html", "/admin.html": "admin.html", "/config.js": "config.js", "/themes.js": "themes.js" };
const imageCache = new Map();
async function handler(req, res) {
  const headers = { "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "no-referrer", "cache-control": "no-store", "content-security-policy": CSP,
    "strict-transport-security": "max-age=31536000", "permissions-policy": "camera=(), microphone=(), geolocation=()", "cross-origin-opener-policy": "same-origin" };
  const send = (status, type, data) => { res.writeHead(status, { ...headers, "content-type": type + "; charset=utf-8" }); res.end(data); };
  try {
    const url = new URL(req.url, "http://x");
    const img = req.method === "GET" && url.pathname.match(/^\/img\/([\w-]+)$/);
    if (img) {
      // team-ൽ ഉള്ള ചിത്രങ്ങൾ മാത്രം കൊടുക്കും
      const id = img[1], has = s => s.team.some(p => p.img === id);
      const data = (has(await readState()) || (SERVERLESS && has(await readState(true)))) && (imageCache.get(id) || await db.getImg(id));
      if (!data) return send(404, "text/plain", "Not found");
      imageCache.set(id, data);
      res.writeHead(200, { ...headers, "content-type": data.slice(5, data.indexOf(";")), "cache-control": "public, max-age=31536000, immutable" });
      return res.end(Buffer.from(data.slice(data.indexOf(",") + 1), "base64"));
    }
    if (url.pathname.startsWith("/api/")) {
      const origin = req.headers.origin;
      if (req.method === "POST" && origin && new URL(origin).host !== req.headers.host) throw bad(403, "Forbidden");
      let raw = "", size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > 900000) throw bad(413, "വലുപ്പം കൂടുതലാണ്"); raw += chunk; }
      let body = {}; if (raw) try { body = JSON.parse(raw) || {}; } catch { throw bad(400, "Bad request"); }
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",")[0].trim();
      return send(200, "application/json", JSON.stringify(await api(req, url, body, ip)));
    }
    const file = Object.hasOwn(FILES, url.pathname) && FILES[url.pathname];
    if (!file || req.method !== "GET") return send(404, "text/plain", "Not found");
    send(200, file.endsWith(".js") ? "text/javascript" : "text/html", fs.readFileSync(path.join(__dirname, file)));
  } catch (e) {
    if (!e.status) console.error(e.message);
    if (e.db || /^token /.test(e.message)) return send(500, "application/json", JSON.stringify({ ok: false, error: "Database error: Render Logs നോക്കൂ" }));
    send(e.status || 500, "application/json", JSON.stringify({ ok: false, error: e.status ? e.message : "Server error" }));
  }
}
if (SERVERLESS) module.exports = handler;
else http.createServer(handler).listen(PORT, () => console.log("TEAM REXO on " + PORT));
