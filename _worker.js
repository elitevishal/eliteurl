// ============================================================
//  ELITE URL  --  Backend (Cloudflare Pages Functions)
//  v2.0  --  auth + dashboard + admin + 7-step ad engine
// ============================================================

const enc = new TextEncoder();
// ---- built-in ad codes (admin panel se independent) ----
const BUILTIN_ADS = [
  { id: 'm1', network: 'monetag', format: 'popunder', label: 'Monetag 1', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12360995",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm2', network: 'monetag', format: 'popunder', label: 'Monetag 2', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12361009",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm3', network: 'monetag', format: 'popunder', label: 'Monetag 3', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12361015",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm4', network: 'monetag', format: 'popunder', label: 'Monetag 4', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12361023",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm5', network: 'monetag', format: 'popunder', label: 'Monetag 5', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371709",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm6', network: 'monetag', format: 'popunder', label: 'Monetag 6', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371710",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'm7', network: 'monetag', format: 'popunder', label: 'Monetag 7', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371712",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v1', network: 'monetag', format: 'vignette', label: 'Vignette 1', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371631",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v2', network: 'monetag', format: 'vignette', label: 'Vignette 2', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371642",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v3', network: 'monetag', format: 'vignette', label: 'Vignette 3', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371688",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v4', network: 'monetag', format: 'vignette', label: 'Vignette 4', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371699",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v5', network: 'monetag', format: 'vignette', label: 'Vignette 5', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371701",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v6', network: 'monetag', format: 'vignette', label: 'Vignette 6', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371704",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'v7', network: 'monetag', format: 'vignette', label: 'Vignette 7', step: 1,
    snippet: '<script>(function(s){s.dataset.zone="12371706",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))</script>' },
  { id: 'b1', network: 'adsterra', format: 'banner', label: 'Banner 300x250', step: 1,
    snippet: `<script type="text/javascript">
  atOptions = {
    'key' : 'e8326d4cf7193ad998bc86ec814760d8',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/e8326d4cf7193ad998bc86ec814760d8"></script>` }
];

async function confirmEarnings(env, onlyOlderThanDays, tag) {
  const SCc = await schemaMap(env);
  let moved = 0, total = 0;
  // ledger append-only hai -> reversing rows se move karte hain.
  // har run ka apna tag -> dobara chalne par duplicate nahi hota.
  const runTag = String(tag || ('manual-' + Date.now().toString(36)));
  let q = "SELECT user_id, COALESCE(SUM(" + SCc.lgAmt + "),0) AS amt FROM ledger WHERE bucket='estimated'";
  const binds = [];
  if (onlyOlderThanDays && onlyOlderThanDays > 0) {
    q += " AND created_at < ?";
    binds.push(Math.floor(Date.now() / 1000) - onlyOlderThanDays * 86400);
  }
  q += " GROUP BY user_id";
  const rows = binds.length ? await env.DB.prepare(q).bind(binds[0]).all() : await env.DB.prepare(q).all();
  for (const rw of (rows.results || [])) {
    const amt = Number(rw.amt || 0);
    if (!Number.isFinite(amt) || amt <= 0) continue;
    let est = 0, conf = 0;
    try { const b = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(rw.user_id).first(); est = b ? Number(b.estimated_usd || 0) : 0; conf = b ? Number(b.confirmed_usd || 0) : 0; } catch (e) {}
    if (!conf) { try { const u = await env.DB.prepare(`SELECT ${SCc.usConf} AS b FROM users WHERE id=?`).bind(rw.user_id).first(); conf = u ? Number(u.b || 0) : 0; } catch (e) {} }
    // kabhi bhi available se zyada nahi nikalna
    const move = Math.min(amt, Math.max(0, est));
    if (!(move > 0)) continue;
    const estAfter = Math.max(0, est - move);
    const confAfter = conf + move;
    try {
      // unique index (user_id, reason) -> same tag dobara insert nahi hoga (race-safe)
      await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${SCc.lgAmt},${SCc.lgBal},ref_table,reason) VALUES (?,'adjustment','estimated',?,?,'system',?)`)
        .bind(rw.user_id, -move, estAfter, 'move out ' + runTag).run();
      await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${SCc.lgAmt},${SCc.lgBal},ref_table,reason) VALUES (?,'adjustment','confirmed',?,?,'system',?)`)
        .bind(rw.user_id, move, confAfter, 'move in ' + runTag).run();
      await env.DB.prepare(`UPDATE users SET ${SCc.usConf}=?, ${SCc.usEst}=? WHERE id=?`).bind(confAfter, estAfter, rw.user_id).run();
    } catch (e) { console.error('confirm fail', e.message); continue; }
    moved++; total += move;
  }
  return { users: moved, amount: total };
}

// job claim: sirf ek request chale (atomic conditional update)
async function claimNightly(env, today) {
  try {
    await env.DB.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES ('last_nightly_confirm','')").run();
    const r = await env.DB.prepare("UPDATE settings SET value=? WHERE key='last_nightly_confirm' AND value <> ?").bind(today, today).run();
    const ch = r && r.meta ? Number(r.meta.changes || 0) : -1;
    if (ch === 0) return false;   // koi aur le chuka
    return true;                  // ch>0 ya pata nahi (shim) -> aage badho
  } catch (e) { return false; }
}

// har raat 12 baje (IST) estimated -> confirmed
async function maybeNightlyConfirm(env, ctx) {
  try {
    const acd = await numSetting(env, 'auto_confirm_days', -1);
    if (acd === 0) return;                       // instant mode
    const istMs = Date.now() + 5.5 * 3600 * 1000;
    const today = new Date(istMs).toISOString().slice(0, 10);
    const last = await setting(env, 'last_nightly_confirm', '');
    if (last === today) return;                  // aaj ho gaya
    const claimed = await claimNightly(env, today);
    if (!claimed) return;                        // koi aur request le chuki
    const job = (async () => confirmEarnings(env, acd > 0 ? acd : 0, 'nightly-' + today))();
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(job); else await job;
  } catch (e) {}
}

async function runCleanup(env, days) {
  const keep = Math.max(7, Number(days) || 60);
  const cutoff = Math.floor(Date.now() / 1000) - keep * 86400;
  const out = { sessions: 0, steps: 0, limits: 0, otp: 0, fraud: 0 };
  // 1) purane visit logs — PAISA NAHI
  try { const r = await env.DB.prepare('DELETE FROM step_events WHERE session_id IN (SELECT id FROM click_sessions WHERE created_at < ?)').bind(cutoff).run(); out.steps = r.meta.changes || 0; } catch (e) {}
  try { const r = await env.DB.prepare('DELETE FROM click_sessions WHERE created_at < ?').bind(cutoff).run(); out.sessions = r.meta.changes || 0; } catch (e) {}
  // 2) rate limits — 1 din se purane
  try { const r = await env.DB.prepare('DELETE FROM rate_limits WHERE created_at < ?').bind(Math.floor(Date.now() / 1000) - 86400).run(); out.limits = r.meta.changes || 0; } catch (e) {}
  // 3) expired OTP
  try { const r = await env.DB.prepare('DELETE FROM otp_codes WHERE expires_at < ?').bind(Math.floor(Date.now() / 1000)).run(); out.otp = r.meta.changes || 0; } catch (e) {}
  // 4) purane fraud logs
  try { const r = await env.DB.prepare('DELETE FROM fraud_events WHERE created_at < ?').bind(Math.floor(Date.now() / 1000) - 90 * 86400).run(); out.fraud = r.meta.changes || 0; } catch (e) {}
  try {
    await env.DB.prepare("INSERT INTO settings (key,value) VALUES ('last_cleanup','" + Math.floor(Date.now() / 1000) + "') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
  } catch (e) {}
  return out;
}

const CANONICAL_SITE = 'https://eliteofficial.in';
const BANNER_B64 = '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';
function b64ToBytes(s) {
  const bin = atob(s);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function adNetworkForStep(n) { return (n % 2 === 1) ? 'adsterra' : 'monetag'; }

// step -> preferred network (agar configured na ho to builtin par fallback)
const STEP_NETWORK = { 1: 'adsterra', 2: 'monetag', 3: 'propellerads', 4: 'hilltopads', 5: 'clickadu', 6: 'monetag', 7: 'adsterra', 8: 'propellerads' };
const EXTRA_NETWORKS = ['propellerads', 'hilltopads', 'clickadu', 'admaven', 'popads', 'clickadilla'];

async function zonesForStep(env, n) {
  const want = STEP_NETWORK[n] || adNetworkForStep(n);
  const base = BUILTIN_ADS.filter((z) => z.network === want);
  if (base.length) return base;                       // builtin mil gaya (adsterra/monetag)
  // DB se dekho — extra network configured hai?
  try {
    const r = await env.DB.prepare("SELECT network,label,format,snippet,step_no FROM ad_zones WHERE network=? AND status='active' ORDER BY id").bind(want).all();
    const rows = (r.results || []).map((z) => ({ id: 'db' + z.step_no + z.label, network: z.network, format: z.format, label: z.label, snippet: z.snippet }));
    if (rows.length) return rows;
  } catch (e) {}
  return null;                                        // configured nahi
}

function fixSiteUrl(u, origin) {
  const v = String(u || '').trim();
  const o = String(origin || '').trim();
  const bad = /pages\.dev|localhost|127\.0\.0\.1/i;
  if (!v) return (o && !bad.test(o)) ? o.replace(/\/+$/, '') : CANONICAL_SITE;
  if (bad.test(v)) return CANONICAL_SITE;
  return v.replace(/\/+$/, '');
}

async function ensureProfile(env) {
  try {
    const done = await env.DB.prepare("SELECT value FROM settings WHERE key='migrated_profile'").first();
    if (done) return;
  } catch (e) {}
  for (const sql of [
    "ALTER TABLE users ADD COLUMN username TEXT",
    "ALTER TABLE users ADD COLUMN custom_domain TEXT",
    "ALTER TABLE users ADD COLUMN domain_verified INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE links ADD COLUMN geo_rules TEXT",
    "ALTER TABLE links ADD COLUMN device_rules TEXT",
    "ALTER TABLE otp_codes ADD COLUMN code_plain TEXT",
    "ALTER TABLE otp_codes ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN last_login_at INTEGER"
  ]) { try { await env.DB.prepare(sql).run(); } catch (e) {} }
  try { await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username IS NOT NULL").run(); } catch (e) {}
  try { await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_users_domain ON users(custom_domain)").run(); } catch (e) {}
  try { await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_move ON ledger(user_id, reason) WHERE reason LIKE 'move out %'").run(); } catch (e) {}
  try {
    await env.DB.prepare("INSERT INTO settings (key,value) VALUES ('migrated_profile','1') ON CONFLICT(key) DO UPDATE SET value='1'").run();
  } catch (e) {}
}

async function ensureFolders(env) {
  try {
    const done = await env.DB.prepare("SELECT value FROM settings WHERE key='migrated_folders'").first();
    if (done) return;
  } catch (e) {}
  try {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS link_folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#3b3ff2',
      created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s','now') AS INTEGER)),
      UNIQUE(user_id, name)
    )`).run();
  } catch (e) {}
  try { await env.DB.prepare("ALTER TABLE links ADD COLUMN folder_id INTEGER").run(); } catch (e) {}
  try {
    await env.DB.prepare("INSERT INTO settings (key,value) VALUES ('migrated_folders','1') ON CONFLICT(key) DO UPDATE SET value='1'").run();
  } catch (e) {}
}

async function schemaMap(env) {
  const [cs, lg, us, ds, wd] = await Promise.all([
    tableCols(env, 'click_sessions'), tableCols(env, 'ledger'), tableCols(env, 'users'),
    tableCols(env, 'link_daily_stats'), tableCols(env, 'withdrawals')
  ]);
  const pick = (set, a, b) => (set.has(a) ? a : b);
  return {
    csEst: pick(cs, 'earning_est_usd', 'earning_est_inr'),
    csConf: pick(cs, 'earning_conf_usd', 'earning_conf_inr'),
    lgAmt: pick(lg, 'amount_usd', 'amount_inr'),
    lgBal: pick(lg, 'balance_after_usd', 'balance_after'),
    usEst: pick(us, 'balance_est_usd', 'balance_est_inr'),
    usConf: pick(us, 'balance_conf_usd', 'balance_conf_inr'),
    dsEarn: pick(ds, 'earning_est_usd', 'earning_est_inr'),
    wdAmt: pick(wd, 'amount_usd', 'amount_inr')
  };
}

async function tableCols(env, table) {
  try {
    const r = await env.DB.prepare(`SELECT name FROM pragma_table_info('${table}')`).all();
    return new Set((r.results || []).map((x) => x.name));
  } catch (e) { return new Set(); }
}
const ownerEmailOf = (env) => String(env.OWNER_EMAIL || '').trim().toLowerCase();
const COOKIE = 'eu_session';
const SESSION_DAYS = 30;

const RESERVED = new Set([
  // core routes
  'api','s','go','access','d','u','assets','admin','dashboard','login','register','logout',
  // pages
  'about','terms','privacy','contact','features','how-it-works','earnings','rates','rate-card',
  'earn','payouts','proof','payout-proof','blog','help','docs','api-docs','api-documentation',
  'reset','forgot','verify','report-abuse','cookie','withdrawal-policy','abuse','advertisers',
  // files
  'index.html','sw.js','swdiag','favicon.ico','favicon.svg','favicon-32.png','favicon-48.png',
  'robots.txt','sitemap.xml','site.webmanifest','og.png','og.jpg','banner','banner.jpg',
  'apple-touch-icon.png','icon-96.png','icon-192.png','icon-512.png','og-image.jpg',
  'manifest.json','browserconfig.xml','security.txt',
]);

// ---------- tiny helpers ----------
const json = (o, s = 200, extra = {}) => new Response(JSON.stringify(o), {
  status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
});
const html = (b, s = 200, extra = {}) => new Response(b, {
  status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...extra },
});

async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function hmacHex(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const token = (secret, sid, step) => hmacHex(secret, `${sid}:${step}`);
const b64 = (u8) => btoa(String.fromCharCode(...u8));

// PBKDF2 (Workers free plan par CPU limit hai, isliye 20k rounds)
async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 20000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$20000$${b64(salt)}$${b64(new Uint8Array(bits))}`;
}
async function verifyPassword(pw, stored) {
  try {
    const [algo, iters, saltB64, hashB64] = String(stored).split('$');
    if (algo !== 'pbkdf2') return false;
    const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: Number(iters), hash: 'SHA-256' }, key, 256));
    const want = Uint8Array.from(atob(hashB64), (c) => c.charCodeAt(0));
    if (bits.length !== want.length) return false;
    let diff = 0;
    for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ want[i];
    return diff === 0;
  } catch { return false; }
}

const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function slug(len = 6) {
  const b = crypto.getRandomValues(new Uint8Array(len));
  let s = '';
  for (let i = 0; i < len; i++) s += B62[b[i] % 62];
  return s;
}
function deviceOf(ua = '') {
  if (/iPad|Tablet/i.test(ua)) return 'tablet';
  if (/Mobi|Android|iPhone/i.test(ua)) return 'mobile';
  return 'desktop';
}
const looksBot = (ua = '') => !ua || /bot|crawler|spider|headless|curl|wget|python|java\/|phantom|slurp/i.test(ua);
function validUrl(raw) {
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (!u.hostname.includes('.')) return null;
    if (/^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.)/.test(u.hostname)) return null;
    if (raw.length > 2048) return null;
    return u.toString();
  } catch { return null; }
}
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(e || ''));

async function setting(env, key, fb) {
  const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  return r ? r.value : fb;
}
async function numSetting(env, key, fb) {
  const v = await setting(env, key, null);
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) ? n : fb;
}
async function rateLimited(env, key, limit, win) {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare('SELECT * FROM rate_limits WHERE key = ?').bind(key).first();
  if (!row || now - row.window_start > win) {
    await env.DB.prepare('INSERT INTO rate_limits (key,window_start,count) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET window_start=?, count=1')
      .bind(key, now, now).run();
    return false;
  }
  if (row.count >= limit) return true;
  await env.DB.prepare('UPDATE rate_limits SET count=count+1 WHERE key=?').bind(key).run();
  return false;
}

async function sendMail(env, to, subject, html) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM || 'EliteURL <onboarding@resend.dev>', to: [to], subject, html }),
    });
    return r.ok;
  } catch (e) { console.error('mail failed', e); return false; }
}

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function parseRules(txt) {
  if (!txt) return {};
  try { const o = JSON.parse(txt); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function pickTarget(rules, country, device) {
  const g = rules || {};
  if (country && g[country]) return g[country];
  if (device && g[device]) return g[device];
  if (g.ALL) return g.ALL;
  return null;
}
function validHandle(s) { return /^[a-z0-9][a-z0-9_-]{2,19}$/i.test(String(s || '')); }

function mailShell(title, body, origin) {
  return `<div style="font-family:Inter,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:28px 22px;background:#f6f7fc">
  <div style="background:#0b0e1c;border-radius:16px 16px 0 0;padding:22px 24px;text-align:center">
    <div style="display:inline-block;width:38px;height:38px;line-height:38px;border-radius:10px;background:linear-gradient(135deg,#3b3ff2,#7b3cf2);color:#fff;font-weight:900;font-size:20px">E</div>
    <div style="color:#fff;font-weight:900;letter-spacing:.16em;font-size:13px;margin-top:9px">ELITEURL</div>
  </div>
  <div style="background:#fff;border:1px solid #e8eaf4;border-top:0;border-radius:0 0 16px 16px;padding:26px 24px">
    <h1 style="margin:0 0 14px;font-size:19px;letter-spacing:-.02em;color:#0b0e1c">${title}</h1>
    <div style="font-size:14px;line-height:1.7;color:#3f4459">${body}</div>
    <div style="margin-top:24px;padding-top:18px;border-top:1px solid #f2f4fa;font-size:11.5px;color:#8b90a8;line-height:1.6">
      EliteURL · <a href="${origin}" style="color:#3b3ff2;text-decoration:none">eliteofficial.in</a><br>
      No withdrawal fee · $5 minimum · paid within 12 hours
    </div>
  </div>
</div>`;
}
function pill(text, color, bg) {
  return `<span style="display:inline-block;padding:3px 10px;border-radius:99px;font-size:11px;font-weight:800;color:${color};background:${bg}">${text}</span>`;
}
async function notifyWithdrawal(env, origin, to, status, amount, method) {
  if (!to) return false;
  const amt = '$' + Number(amount || 0).toFixed(2);
  const m = String(method || 'upi').toUpperCase();
  let subject, title, body;
  if (status === 'pending') {
    subject = `Withdrawal request received — ${amt}`;
    title = 'Withdrawal request received';
    body = `<p>We have received your withdrawal request for <b>${amt}</b> via <b>${m}</b>.</p>
      <p style="margin:14px 0">${pill('PENDING REVIEW', '#a86b00', '#fdf3e0')}</p>
      <p>It will be reviewed and paid within <b>12 hours</b>. You will get another email as soon as it is processed.</p>`;
  } else if (status === 'approved') {
    subject = `Withdrawal approved — ${amt}`;
    title = 'Withdrawal approved';
    body = `<p>Your withdrawal of <b>${amt}</b> has been approved.</p>
      <p style="margin:14px 0">${pill('APPROVED', '#1d4ed8', '#e8efff')}</p>
      <p>Payment is on its way to your ${m} account.</p>`;
  } else if (status === 'paid') {
    subject = `Payment sent — ${amt}`;
    title = 'Payment sent';
    body = `<p><b>${amt}</b> has been sent to your ${m} account.</p>
      <p style="margin:14px 0">${pill('PAID', '#0f7a52', '#e9faf2')}</p>
      <p>Thanks for using EliteURL. Keep sharing your links!</p>`;
  } else if (status === 'rejected') {
    subject = `Withdrawal not approved — ${amt}`;
    title = 'Withdrawal not approved';
    body = `<p>Your withdrawal request for <b>${amt}</b> was not approved.</p>
      <p style="margin:14px 0">${pill('REJECTED', '#c02b2b', '#fdeeee')}</p>
      <p>The amount has been returned to your confirmed balance. You can request again at any time.</p>`;
  } else return false;
  return sendMail(env, to, subject, mailShell(title, body, origin));
}

// ---------- auth ----------
function cookieHeader(tok) {
  return `${COOKIE}=${tok}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}
function readCookie(request, name) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
async function currentUser(request, env) {
  const tok = readCookie(request, COOKIE);
  if (tok) {
    const hash = await sha256Hex(tok);
    const s = await env.DB.prepare('SELECT * FROM auth_sessions WHERE token_hash = ? AND expires_at > ?')
      .bind(hash, Math.floor(Date.now() / 1000)).first();
    if (s) {
      const u = await env.DB.prepare('SELECT * FROM users WHERE id = ? AND status = ?').bind(s.user_id, 'active').first();
      if (u) return u;
    }
  }
  const key = request.headers.get('x-api-key');
  if (key && key === env.API_KEY) {
    return env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(ownerEmailOf(env) || 'owner@eliteofficial.in').first();
  }
  return null;
}
async function createSession(env, userId) {
  const tok = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare('INSERT INTO auth_sessions (id,user_id,token_hash,created_at,expires_at) VALUES (?,?,?,?,?)')
    .bind(crypto.randomUUID(), userId, await sha256Hex(tok),
      Math.floor(Date.now() / 1000), Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400).run();
  return tok;
}

// ---------- main router ----------
// auto cleanup — din mein ek baar, background mein
async function maybeAutoCleanup(env, ctx) {
  try {
    const last = await env.DB.prepare("SELECT value FROM settings WHERE key='last_cleanup'").first();
    const lastTs = last ? Number(last.value) : 0;
    if (Math.floor(Date.now() / 1000) - lastTs < 86400) return;
    const days = await numSetting(env, 'retention_days', 60);
    const job = runCleanup(env, days);
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(job);
    else await job;
  } catch (e) {}
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    // ---- custom domain routing ----
    try {
      const host = String(url.hostname || '').toLowerCase();
      const isMain = !host || host === 'eliteofficial.in' || host === 'www.eliteofficial.in' || host === 'url.eliteofficial.in' ||
        /\.pages\.dev$/.test(host) || host === 'localhost' || host === '127.0.0.1';
      if (!isMain) {
        if (p === '/api/health' || p === '/favicon.ico') { /* normal handling */ }
        else {
          const owner = await env.DB.prepare('SELECT id FROM users WHERE custom_domain=? AND domain_verified=1').bind(host).first();
          if (owner) {
            const seg = p.split('/').filter(Boolean)[0] || '';
            if (!seg) return Response.redirect('https://' + CANONICAL_SITE.replace(/^https?:\/\//, '') + '/', 302);
            const lk = await env.DB.prepare("SELECT slug,destination_url,status,advanced FROM links WHERE slug=? AND user_id=?")
              .bind(seg, owner.id).first();
            if (lk && lk.status === 'active') {
              if (lk.advanced) return Response.redirect(`https://${host}/d/${lk.slug}`, 302);
              return Response.redirect(lk.destination_url, 302);
            }
            return new Response('Link not found', { status: 404, headers: { 'content-type': 'text/plain' } });
          }
        }
      }
    } catch (e) {}
    // 2% requests par cleanup check (background) — user ko wait nahi
    if (Math.random() < 0.02) {
      try { maybeAutoCleanup(env, ctx); } catch (e) {}
      try { maybeNightlyConfirm(env, ctx); } catch (e) {}
    }
    // raat 12 baje wala confirm — har request par sasta check
    if (Math.random() < 0.10) {
      try { maybeNightlyConfirm(env, ctx); } catch (e) {}
    }
    try {
      if (p === '/api/step') return await apiStep(request, env);
      if (p.startsWith('/api/')) return await api(request, env, url);
      if (p === '/adtest2') {
        // step page ka EXACT structure, clean URL par
        const demo = renderStep({
          sid: 'demo', n: 1, total: 7, countdown: 15, destHost: 'example.com',
          zones: BUILTIN_ADS.slice(), stepToken: 'demo', isLast: false
        });
        return new Response(demo, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (p === '/adtest') {
        const ads = BUILTIN_ADS.map((a, i) => `
  <div class="card">
    <div class="hd"><b>${i+1}. ${a.label}</b><span id="s${i+1}" class="tag">wait</span></div>
    <div class="slot" id="box${i+1}">${a.format === 'banner' ? '' : a.format + ' — naya tab / floating'}</div>
    <div class="code">${a.snippet.replace(/</g, '&lt;').slice(0, 90)}…</div>
  </div>`).join('');
        return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ad test (worker) — EliteURL</title>
<style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fff;color:#0b0d1a;padding:16px}
h1{font-size:17px;margin:0 0 4px}.sub{font-size:12px;color:#5b6076;margin:0 0 16px}
.card{border:1px solid #e6e8f2;border-radius:12px;padding:12px;margin-bottom:12px;background:#fbfbff}
.hd{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:8px}
.tag{font-size:9px;font-weight:900;padding:3px 8px;border-radius:99px;border:1px solid #e6e8f2;color:#5b6076}
.tag.ok{background:#e8f9ef;color:#12833b;border-color:#c7eed8}.tag.bad{background:#fdecec;color:#b3261e;border-color:#f7c9c9}
.slot{background:#fff;border:1px dashed #d9dcea;border-radius:8px;min-height:90px;display:grid;place-items:center;color:#a2a6bd;font-size:11px;padding:8px;overflow:hidden}
.slot img,.slot iframe{max-width:100%;height:auto}
.code{font-family:monospace;font-size:9px;color:#8b90a6;word-break:break-all;margin-top:8px;background:#fff;border:1px solid #eef0f7;padding:6px;border-radius:6px}
</style></head><body>
<h1>Ad test — worker se</h1>
<p class="sub">Yeh page worker (server) se render ho raha hai — bilkul step page jaisa. Yahan ads aaye to step page par bhi aayenge.</p>
${ads}
<script>
setTimeout(function(){
  var res=(performance.getEntriesByType?performance.getEntriesByType('resource'):[])||[];
  ['abscloud.org','bauval.org/14','bauval.org/22'].forEach(function(u,i){
    var hit=res.some(function(r){return (r.name||'').indexOf(u)!==-1;});
    var el=document.getElementById('s'+(i+1));
    if(el){el.className='tag '+(hit?'ok':'bad');el.textContent=hit?'loaded':'blocked';}
  });
},5000);
</script>
${BUILTIN_ADS.map((a) => a.snippet).join('\n')}
</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (p.startsWith('/adz/')) {
        const raw = p.slice(5).replace(/[^a-zA-Z0-9]/g, '');
        let z = null;
        const b = BUILTIN_ADS.find((x) => x.id === raw);
        if (b) z = { snippet: b.snippet };
        else {
          const zid = Number(raw);
          if (zid) z = await env.DB.prepare("SELECT snippet FROM ad_zones WHERE id=? AND status='active'").bind(zid).first();
        }
        if (!z) return new Response('', { status: 404 });
        return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;display:flex;align-items:center;justify-content:center;min-height:100%}img,iframe{max-width:100%;display:block}</style></head><body>${z.snippet}</body></html>`,
          { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (p.startsWith('/v/')) return await directGo(request, env, p.slice(3));
      if (p.startsWith('/d/')) return await openShortLink(request, env, p.slice(3), true);
      if (p.startsWith('/s/')) return await stepPage(request, env, url);
      if (p.startsWith('/access/')) return await accessPage(request, env, url);
      if (p.startsWith('/go/')) return await go(request, env, url);

      if (!p.startsWith('/api/')) {
        const mm = await setting(env, 'maintenance_mode', '0');
        if (mm === '1' && p !== '/admin' && p !== '/login') {
          // short links HAMESHA chalne chahiye — maintenance sirf pages rokta hai
          const maybeSlug = p.slice(1).replace(/\/$/, '');
          let isShortLink = false;
          if (maybeSlug && /^[A-Za-z0-9_-]{2,40}$/.test(maybeSlug)) {
            try {
              const hit = await env.DB.prepare("SELECT 1 FROM links WHERE slug=? AND status='active'").bind(maybeSlug).first();
              isShortLink = !!hit;
            } catch (e) {}
          }
          const cu = isShortLink ? { role: 'admin' } : await currentUser(request, env);
          if (!cu || cu.role !== 'admin') {
            return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Maintenance — EliteURL</title><div style="font-family:Inter,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px"><div><h1 style="font-size:22px;margin:0 0 10px">We are doing some maintenance</h1><p style="color:#5b6076;font-size:14px;margin:0">EliteURL will be back in a few minutes. Thank you for your patience.</p></div></div>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
          }
        }
      }
      if ((p === '/login' || p === '/register') && (await currentUser(request, env))) {
        return Response.redirect(url.origin + '/dashboard', 302);
      }
      const page = PAGE_MAP[p];
      if (page) {
        if (page.auth) {
          const u = await currentUser(request, env);
          if (!u) return Response.redirect(url.origin + '/login', 302);
          if (page.admin && u.role !== 'admin') return Response.redirect(url.origin + '/dashboard', 302);
        }
        return env.ASSETS.fetch(request);
      }
      if (p === '/swdiag') {
        const out = { ok: true, step: [] };
        try { out.step.push('const-type:' + typeof MONETAG_SW); } catch (e) { out.step.push('const-err:' + String(e && e.message || e)); }
        try { out.step.push('len:' + (MONETAG_SW || '').length); } catch (e) { out.step.push('len-err:' + String(e && e.message || e)); }
        try { const r1 = new Response('x', { status: 200 }); out.step.push('plain-response:ok'); } catch (e) { out.step.push('plain-err:' + String(e && e.message || e)); }
        try { const r2 = new Response(MONETAG_SW, { status: 200, headers: { 'content-type': 'application/javascript' } }); out.step.push('sw-response:ok'); } catch (e) { out.step.push('sw-err:' + String(e && e.message || e)); }
        try { const r3 = new Response(MONETAG_SW, { status: 200, headers: { 'service-worker-allowed': '/' } }); out.step.push('swa-header:ok'); } catch (e) { out.step.push('swa-err:' + String(e && e.message || e)); }
        return json(out);
      }
      if (p === '/banner.jpg' || p === '/assets/eliteurl-banner.jpg' || p === '/banner') {
        return new Response(b64ToBytes(BANNER_B64), { status: 200, headers: {
          'content-type': 'image/jpeg',
          'cache-control': 'public, max-age=31536000, immutable'
        } });
      }
      if (p === '/sw.js' || p === '/swtest.js' || p === '/swtest') {
        return new Response(MONETAG_SW, { status: 200, headers: {
          'content-type': 'application/javascript; charset=utf-8',
          'cache-control': 'no-store',
          'service-worker-allowed': '/'
        } });
      }
      if (p.startsWith('/assets/')) { try { return await env.ASSETS.fetch(request); } catch (e) { return new Response('not found', { status: 404 }); } }
      if (STATIC_FILES.has(p)) {
        try {
          const r = await env.ASSETS.fetch(request);
          const ct = String(r.headers.get('content-type') || '');
          // ads.txt / robots.txt kabhi HTML na return kare
          if ((p === '/ads.txt' || p === '/app-ads.txt') && (r.status === 404 || ct.indexOf('text/html') > -1)) {
            return new Response('# EliteURL\n# Apna publisher ID daalo: publishers.monetag.com -> Sites -> ads.txt\n', {
              status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
          }
          return r;
        } catch (e) { return new Response('not found', { status: 404 }); }
      }
      // verification files (Monetag, Google, Bing, ads.txt etc) — extension wali path
      if (/\.[a-z0-9]{2,8}$/i.test(p)) {
        try {
          const r = await env.ASSETS.fetch(request);
          if (r && r.status < 500) return r;
        } catch (e) {}
        return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
      }
      // ---- blog + legal pages (flat files, clean URLs) ----
      if (p === '/blog' || p === '/blog/') {
        try {
          const r = await env.ASSETS.fetch(new Request(new URL('/blog/index.html', url.origin).toString(), request));
          if (r && r.status < 400) return r;
        } catch (e) {}
        return new Response('Blog not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      if (p.startsWith('/blog/')) {
        const seg = p.slice(6).replace(/\/$/, '');
        if (seg && seg.indexOf('/') === -1) {
          const tries = ['/blog/' + seg + '.html', '/blog/' + seg + '/index.html'];
          for (let i2 = 0; i2 < tries.length; i2++) {
            try {
              const r = await env.ASSETS.fetch(new Request(new URL(tries[i2], url.origin).toString(), request));
              if (r && r.status < 400) return r;
            } catch (e) {}
          }
        }
        return new Response('Article not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      if (/^\/(about|contact|privacy|terms|disclaimer)\/?$/.test(p)) {
        const nm = p.replace(/\//g, '');
        for (let i3 = 0; i3 < 2; i3++) {
          const f = i3 === 0 ? '/' + nm + '.html' : '/' + nm + '/index.html';
          try {
            const r = await env.ASSETS.fetch(new Request(new URL(f, url.origin).toString(), request));
            if (r && r.status < 400) return r;
          } catch (e) {}
        }
        return new Response('Page not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
      if (p.startsWith('/u/')) { const r = await bioPage(env, new URL(request.url).origin, p.split('/')[2] || ''); return (r instanceof Response) ? r : html(r); }
      if (p === '/api-docs' || p === '/docs' || p === '/api-documentation') return html(apiDocsPage(new URL(request.url).origin));
      if (p === '/rates' || p === '/rate-card') return html(await ratesPage(env, new URL(request.url).origin));
      if (p === '/proof' || p === '/payouts' || p === '/payout-proof') return html(await proofPage(env, new URL(request.url).origin));
      if (p === '/earn') return html(await earnPage(env, new URL(request.url).origin));
      if (INFO_PAGES[p]) return html(infoPage(p));
      return await openShortLink(request, env, p.slice(1));
    } catch (err) {
      console.error('ERR', err && err.stack || err);
      return json({ error: 'server_error', message: String(err && err.message || err) }, 500);
    }
  },
};

const MONETAG_SW = `self.options = {
    "domain": "5gvci.com",
    "zoneId": 12360982
}
self.lary = ""
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
`;

const STATIC_FILES = new Set([
  '/robots.txt','/sitemap.xml','/sitemap-blog.xml','/favicon.svg','/site.webmanifest','/sw.js','/ads.txt','/app-ads.txt',
  '/og.png','/og.jpg','/icon-192.png','/icon-96.png','/favicon-48.png','/favicon.ico','/icon-512.png','/apple-touch-icon.png','/favicon-32.png',
  '/icon.png','/logo.png','/logo.svg','/og.png'
]);

// NOTE: Pages khud /login -> login.html serve karta hai (pretty URLs).
// Isliye yahan .html file map nahi karte — warna Pages 301 karta hai aur loop ban jata hai.
const PAGE_MAP = {
  '/': {},
  '/login': {},
  '/register': {},
  '/forgot': {},
  '/reset': {},
  '/dashboard': { auth: true },
  '/admin': { auth: true, admin: true },
};

// ---------- API ----------
async function api(request, env, url) {
  const p = url.pathname;
  const m = request.method;

  // ---- auth ----
  if (p === '/api/auth/register' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const name = String(b.name || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const pw = String(b.password || '');
    if (name.length < 2) return json({ error: 'Name must be at least 2 characters' }, 400);
    if (!validEmail(email)) return json({ error: 'Please enter a valid email address' }, 400);
    if (pw.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);
    const ipHash = await sha256Hex((request.headers.get('cf-connecting-ip') || '0') + (env.IP_SALT || ''));
    if (await rateLimited(env, `reg:${ipHash}`, 5, 3600)) return json({ error: 'Too many attempts. Please try again in an hour.' }, 429);
    const signupOn = await setting(env, 'signup_enabled', '1');
    if (signupOn === '0') return json({ error: 'New registrations are temporarily closed.' }, 403);
    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first();
    if (exists) return json({ error: 'This email is already registered' }, 409);
    const total = await env.DB.prepare('SELECT COUNT(*) AS c FROM users').first();
    const ownerEmailCfg = ownerEmailOf(env);
    const role = ownerEmailCfg ? (email === ownerEmailCfg ? 'admin' : 'user')
                               : ((total && total.c === 0) ? 'admin' : 'user');
    // code sirf A-Z 0-9 — space ya special char nahi (URL safe)
    const prefix = String(name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'ELT';
    let code = '';
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = (prefix + Math.floor(Math.random() * 9000 + 1000)).toUpperCase();
      const dup = await env.DB.prepare('SELECT 1 FROM users WHERE referral_code = ?').bind(cand).first();
      if (!dup) { code = cand; break; }
    }
    if (!code) code = (prefix + Date.now().toString(36).slice(-4)).toUpperCase();
    let referrerId = null;
    const refBy = String(b.ref || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (refBy) {
      let rf = await env.DB.prepare('SELECT id FROM users WHERE referral_code = ?').bind(refBy).first();
      if (!rf) {
        // purane codes mein space ho sakta hai — normalize karke dhundo
        try { rf = await env.DB.prepare("SELECT id FROM users WHERE UPPER(REPLACE(REPLACE(referral_code,' ',''),'-','')) = ?").bind(refBy).first(); } catch (e) {}
      }
      if (rf) referrerId = rf.id;
    }
    await env.DB.prepare('INSERT INTO users (name,email,password_hash,role,referral_code,referred_by) VALUES (?,?,?,?,?,?)')
      .bind(name, email, await hashPassword(pw), role, code, referrerId).run();
    if (referrerId) {
      await env.DB.prepare('INSERT OR IGNORE INTO referrals (referrer_id,referred_user_id,status) VALUES (?,?,?)')
        .bind(referrerId, (await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()).id, 'pending').run();
    }
    const u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    const tok = await createSession(env, u.id);
    try { await env.DB.prepare('UPDATE users SET last_login_at=? WHERE id=?').bind(Math.floor(Date.now() / 1000), u.id).run(); } catch (e) {}
    try { await env.DB.prepare('UPDATE users SET last_login_at=? WHERE id=?').bind(Math.floor(Date.now() / 1000), u.id).run(); } catch (e) {}
    const roleOut = (ownerEmailOf(env) && String(u.email || '').trim().toLowerCase() === ownerEmailOf(env)) ? 'admin' : u.role;
    if (roleOut === 'admin' && u.role !== 'admin') { try { await env.DB.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run(); } catch (e) {} }
    return json({ ok: true, role: roleOut }, 200, { 'set-cookie': cookieHeader(tok) });
  }

  if (p === '/api/auth/login' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || '').trim().toLowerCase();
    const pw = String(b.password || '');
    const ipHash = await sha256Hex((request.headers.get('cf-connecting-ip') || '0') + (env.IP_SALT || ''));
    if (await rateLimited(env, `login:${ipHash}`, 10, 900)) return json({ error: 'Too many attempts. Please try again in 15 minutes.' }, 429);
    const u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!u || !u.password_hash || !(await verifyPassword(pw, u.password_hash)))
      return json({ error: 'Incorrect email or password' }, 401);
    if (u.status !== 'active') return json({ error: 'This account has been suspended' }, 403);
    const tok = await createSession(env, u.id);
    const roleOut = (ownerEmailOf(env) && String(u.email || '').trim().toLowerCase() === ownerEmailOf(env)) ? 'admin' : u.role;
    if (roleOut === 'admin' && u.role !== 'admin') { try { await env.DB.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run(); } catch (e) {} }
    return json({ ok: true, role: roleOut }, 200, { 'set-cookie': cookieHeader(tok) });
  }

  if (p === '/api/auth/logout' && m === 'POST') {
    const tok = readCookie(request, COOKIE);
    if (tok) await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sha256Hex(tok)).run();
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0` });
  }

  // ---- forgot / reset password (public) ----
  if (p === '/api/auth/forgot' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || '').trim().toLowerCase();
    const ipHash = await sha256Hex((request.headers.get('cf-connecting-ip') || '0') + (env.IP_SALT || ''));
    if (await rateLimited(env, `forgot:${ipHash}`, 5, 3600)) return json({ error: 'Too many attempts. Try again later.' }, 429);
    if (!env.RESEND_API_KEY) {
      return json({ error: 'Email service is not configured yet. Ask the admin for a reset link.' }, 503);
    }
    const u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!u) return json({ ok: true, message: 'If that email exists, a code has been sent.' });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await sha256Hex(code);
    const expiresAt = Math.floor(Date.now() / 1000) + 600;
    let otpSaved = false;
    try {
      await env.DB.prepare('INSERT INTO otp_codes (user_id, code_hash, purpose, expires_at, code_plain) VALUES (?,?,?,?,?)')
        .bind(u.id, codeHash, 'reset', expiresAt, code).run();
      otpSaved = true;
    } catch (e) {
      // purana schema: code_plain column nahi hai
      try {
        await env.DB.prepare('ALTER TABLE otp_codes ADD COLUMN code_plain TEXT').run();
        await env.DB.prepare('INSERT INTO otp_codes (user_id, code_hash, purpose, expires_at, code_plain) VALUES (?,?,?,?,?)')
          .bind(u.id, codeHash, 'reset', expiresAt, code).run();
        otpSaved = true;
      } catch (e2) {
        try {
          await env.DB.prepare('INSERT INTO otp_codes (user_id, code_hash, purpose, expires_at) VALUES (?,?,?,?)')
            .bind(u.id, codeHash, 'reset', expiresAt).run();
          otpSaved = true;
        } catch (e3) {}
      }
    }
    if (!otpSaved) {
      console.error('otp insert failed for', u.id);
      return json({ error: 'Could not create a reset code. Please try again.' }, 500);
    }
    const sent = await sendMail(env, u.email, 'Your EliteURL verification code',
      `<p>Your EliteURL password reset code is:</p><p style="font-size:28px;font-weight:800;letter-spacing:6px">${code}</p><p>This code expires in 10 minutes. If you did not request it, ignore this email.</p>`);
    if (!sent) {
      // enumeration leak se bachne ke liye hamesha same jawab
      console.error('reset mail failed for', u.id);
      return json({ ok: true, message: 'If that email exists, a code has been sent.' });
    }
    return json({ ok: true, message: 'A 6-digit code has been sent to your email.' });
  }

  if (false) {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || '').trim().toLowerCase();
    const ipHash = await sha256Hex((request.headers.get('cf-connecting-ip') || '0') + (env.IP_SALT || ''));
    if (await rateLimited(env, `forgot:${ipHash}`, 5, 3600)) return json({ error: 'Too many attempts. Try again later.' }, 429);
    const u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    // hamesha same jawab — email exist karta hai ya nahi, pata nahi chalna chahiye
    if (!u) return json({ ok: true, message: 'If that email exists, a reset link has been created.' });
    const tok = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)')
      .bind(u.id, await sha256Hex(tok), Math.floor(Date.now() / 1000) + 3600).run();
    const link = `${url.origin}/reset?token=${tok}`;
    if (env.RESEND_API_KEY) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            from: env.MAIL_FROM || 'EliteURL <no-reply@eliteofficial.in>',
            to: [u.email], subject: 'Reset your EliteURL password',
            html: `<p>Click the link below to set a new password. It expires in 1 hour.</p><p><a href="${link}">${link}</a></p>`,
          }),
        });
      } catch (e) { console.error('mail failed', e); }
      return json({ ok: true, message: 'If that email exists, a reset link has been sent.' });
    }
    // email service nahi hai -> admin panel se link generate karo
    return json({ ok: true, message: 'Email service is not configured yet. Please contact support to reset your password.' });
  }

  if (p === '/api/auth/verify-otp' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || '').trim().toLowerCase();
    const code = String(b.code || '').replace(/\D/g, '');
    if (code.length !== 6) return json({ error: 'Enter the 6-digit code' }, 400);
    const ipHash = await sha256Hex((request.headers.get('cf-connecting-ip') || '0') + (env.IP_SALT || ''));
    if (await rateLimited(env, `otp:${ipHash}`, 10, 900)) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
    const u = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!u) return json({ error: 'That code is wrong or has expired.' }, 400);
    const now = Math.floor(Date.now() / 1000);
    const otp = await env.DB.prepare('SELECT * FROM otp_codes WHERE user_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY id DESC LIMIT 1')
      .bind(u.id, now).first();
    if (!otp) return json({ error: 'That code is wrong or has expired.' }, 400);
    if (otp.attempts >= 5) return json({ error: 'Too many wrong attempts. Request a new code.' }, 429);
    const hash = await sha256Hex(code);
    if (hash !== otp.code_hash) {
      await env.DB.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').bind(otp.id).run();
      return json({ error: 'That code is wrong. Please check and try again.' }, 400);
    }
    await env.DB.prepare('UPDATE otp_codes SET used_at = ? WHERE id = ?').bind(now, otp.id).run();
    const tok = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)')
      .bind(u.id, await sha256Hex(tok), now + 900).run();
    return json({ ok: true, reset_token: tok });
  }

  if (p === '/api/auth/reset' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const tok = String(b.token || '');
    const pw = String(b.password || '');
    if (pw.length < 8) return json({ error: 'Password must be at least 8 characters' }, 400);
    const row = await env.DB.prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?')
      .bind(await sha256Hex(tok), Math.floor(Date.now() / 1000)).first();
    if (!row) return json({ error: 'This reset link is invalid or has expired.' }, 400);
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(await hashPassword(pw), row.user_id).run();
    await env.DB.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').bind(Math.floor(Date.now() / 1000), row.id).run();
    await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(row.user_id).run();
    return json({ ok: true });
  }

  const user = await currentUser(request, env);

  if (p === '/api/rates' && m === 'GET') {
    let rows = [];
    try { const r = await env.DB.prepare('SELECT country_code, cpm_usd FROM rate_card ORDER BY cpm_usd DESC').all(); rows = r.results || []; } catch (e) {}
    const min = await numSetting(env, 'min_withdrawal_usd', 5);
    const hrs = await numSetting(env, 'payout_hours', 12);
    return json({ ok: true, rates: rows, min_withdrawal_usd: min, payout_hours: hrs, fee: 0 });
  }

  if (p === '/api/me') {
    if (!user) return json({ ok: false }, 401);
    const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { return fallback; } };
    const agg = await safe(async () => (await env.DB.prepare(
      'SELECT COUNT(*) AS links, COALESCE(SUM(clicks),0) AS clicks, COALESCE(SUM(valid_views),0) AS valid_views, COALESCE(SUM(invalid_views),0) AS invalid_views FROM links WHERE user_id = ?'
    ).bind(user.id).first()), { links: 0, clicks: 0, valid_views: 0, invalid_views: 0 });
    const bal = await safe(async () => env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id = ?').bind(user.id).first(), null);
    return json({ ok: true,
      user: { id: user.id, name: user.name, email: user.email,
        role: (ownerEmailOf(env) && String(user.email || '').trim().toLowerCase() === ownerEmailOf(env)) ? 'admin' : user.role,
        referral_code: user.referral_code,
        is_owner: (() => { const oe = ownerEmailOf(env); return !!oe && String(user.email || '').trim().toLowerCase() === oe; })() },
      links: agg ? agg.links : 0, clicks: agg ? agg.clicks : 0,
      valid_views: agg ? agg.valid_views : 0, invalid_views: agg ? agg.invalid_views : 0,
      estimated_usd: bal ? (bal.estimated_usd || 0) : 0,
      confirmed_usd: bal ? (bal.confirmed_usd || 0) : 0,
      support_email: await safe(async () => setting(env, 'support_email', 'support@eliteofficial.in'), 'support@eliteofficial.in'),
      site_url: fixSiteUrl(await safe(async () => setting(env, 'site_url', ''), ''), new URL(request.url).origin),
      min_withdrawal_usd: await safe(async () => numSetting(env, 'min_withdrawal_usd', 5), 5),
      payout_hours: await safe(async () => numSetting(env, 'payout_hours', 12), 12) });
  }

  if (p === '/api/whoami') {
    const ck = readCookie(request, COOKIE);
    const out = { cookie_present: !!ck, session_found: false, user: null, reason: null };
    if (!ck) { out.reason = 'no_cookie_in_browser'; return json(out); }
    try {
      const hash = await sha256Hex(ck);
      const s = await env.DB.prepare('SELECT * FROM auth_sessions WHERE token_hash = ?').bind(hash).first();
      if (!s) { out.reason = 'session_row_missing'; return json(out); }
      out.session_found = true;
      out.expires_at = s.expires_at; out.now = Math.floor(Date.now() / 1000);
      if (s.expires_at <= out.now) { out.reason = 'session_expired'; return json(out); }
      const u = await env.DB.prepare('SELECT id,email,status,role FROM users WHERE id = ?').bind(s.user_id).first();
      out.user = u || null;
      out.reason = !u ? 'user_missing' : (u.status !== 'active' ? 'user_status_' + u.status : 'ok');
      out.is_owner = !!u && ownerEmailOf(env) !== '' && String(u.email||'').trim().toLowerCase() === ownerEmailOf(env);
      out.owner_configured = ownerEmailOf(env) !== '';
      out.your_email = u ? u.email : null;
    } catch (e) { out.reason = 'error: ' + String(e.message || e); }
    return json(out);
  }

  if (p === '/api/health') {
    const out = { ok: true, build: '2026-11-30-v100-dead', db: false, tables: 0, resend: !!env.RESEND_API_KEY, owner_email: !!env.OWNER_EMAIL, api_key: !!env.API_KEY, mail_from: env.MAIL_FROM || null };
    try {
      const t = await env.DB.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type='table'").first();
      out.db = true; out.tables = t ? t.c : 0;
    } catch (e) { out.db = false; out.error = String(e.message || e); }
    try { const s = await env.DB.prepare("SELECT value FROM settings WHERE key='steps_count'").first(); out.steps = s ? Number(s.value) : null; } catch (e) {}
    out.builtin_ads = BUILTIN_ADS.length;
    try { const src = await env.DB.prepare("SELECT value FROM settings WHERE key='ads_source'").first(); out.ads_source = src ? src.value : 'builtin'; } catch (e) { out.ads_source = 'builtin'; }
    return json(out);
  }

  if (p === '/api/public/site') {
    return json({ ok: true,
      site_name: await setting(env, 'site_name', 'ELITE URL'),
      site_url: fixSiteUrl(await setting(env, 'site_url', ''), new URL(request.url).origin),
      support_email: await setting(env, 'support_email', 'support@eliteofficial.in'),
      min_withdrawal_usd: await numSetting(env, 'min_withdrawal_usd', 5),
      payout_hours: await numSetting(env, 'payout_hours', 12),
      steps_count: await numSetting(env, 'steps_count', 7) });
  }

  if (p === '/api/v1/shorten' && m === 'POST') {
    const key = request.headers.get('x-api-key') || '';
    if (!env.API_KEY || key !== env.API_KEY) return json({ error: 'Invalid API key' }, 401);
    const b = await request.json().catch(() => ({}));
    const dest = validUrl(b.url || '');
    if (!dest) return json({ error: 'Enter a valid http or https URL' }, 400);
    const owner = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(ownerEmailOf(env)).first();
    if (!owner) return json({ error: 'Owner account not found' }, 500);
    let s2 = null;
    for (let i = 0; i < 6; i++) { s2 = slug(6); if (!(await env.DB.prepare('SELECT 1 FROM links WHERE slug = ?').bind(s2).first())) break; s2 = null; }
    if (!s2) return json({ error: 'Could not create the link' }, 500);
    await env.DB.prepare('INSERT INTO links (user_id,slug,destination_url) VALUES (?,?,?)').bind(owner.id, s2, dest).run();
    return json({ ok: true, short: `${url.origin}/${s2}`, slug: s2 });
  }

  if (p === '/api/v1/links' && m === 'GET') {
    const key = request.headers.get('x-api-key') || '';
    if (!env.API_KEY || key !== env.API_KEY) return json({ error: 'Invalid API key' }, 401);
    const owner = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(ownerEmailOf(env)).first();
    if (!owner) return json({ error: 'Owner account not found' }, 500);
    let rows = [];
    try {
      const r = await env.DB.prepare("SELECT slug, destination_url, clicks, valid_views, status, created_at FROM links WHERE user_id=? ORDER BY id DESC LIMIT 200").bind(owner.id).all();
      rows = r.results || [];
    } catch (e) {}
    return json({ ok: true, links: rows });
  }

  if (p === '/api/public/shorten' && m === 'POST') {
    if (!user) return json({ error: 'Please sign in to create a link' }, 401);
  }

  if (!user) return json({ error: 'Please sign in' }, 401);

  // ---- links ----
  if (p === '/api/account' && m === 'GET') {
    if (!user) return json({ ok: false }, 401);
    await ensureProfile(env);
    const u = await env.DB.prepare('SELECT username, custom_domain, domain_verified FROM users WHERE id=?').bind(user.id).first();
    return json({ ok: true, username: u ? u.username : null, custom_domain: u ? u.custom_domain : null, domain_verified: u ? Number(u.domain_verified || 0) : 0 });
  }

  if (p === '/api/account' && (m === 'PATCH' || m === 'POST')) {
    if (!user) return json({ ok: false }, 401);
    await ensureProfile(env);
    const b = await request.json().catch(() => ({}));
    if (b.username !== undefined) {
      let h = String(b.username || '').trim().toLowerCase().replace(/^@/, '');
      if (h === '') {
        await env.DB.prepare('UPDATE users SET username=NULL WHERE id=?').bind(user.id).run();
      } else {
        if (!validHandle(h)) return json({ error: 'Username: 3-20 characters, letters/numbers/hyphen/underscore only' }, 400);
        if (RESERVED.has(h)) return json({ error: 'This username is reserved' }, 400);
        const taken = await env.DB.prepare('SELECT 1 FROM users WHERE username=? AND id<>?').bind(h, user.id).first();
        if (taken) return json({ error: 'This username is already taken' }, 409);
        await env.DB.prepare('UPDATE users SET username=? WHERE id=?').bind(h, user.id).run();
      }
    }
    if (b.custom_domain !== undefined) {
      let d = String(b.custom_domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (d === '') {
        await env.DB.prepare('UPDATE users SET custom_domain=NULL, domain_verified=0 WHERE id=?').bind(user.id).run();
      } else {
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return json({ error: 'Enter a valid domain like go.yourdomain.com' }, 400);
        if (/eliteofficial\.in$/.test(d)) return json({ error: 'Use your own domain, not eliteofficial.in' }, 400);
        const taken = await env.DB.prepare('SELECT 1 FROM users WHERE custom_domain=? AND id<>?').bind(d, user.id).first();
        if (taken) return json({ error: 'This domain is already in use' }, 409);
        await env.DB.prepare('UPDATE users SET custom_domain=?, domain_verified=0 WHERE id=?').bind(d, user.id).run();
      }
    }
    const u = await env.DB.prepare('SELECT username, custom_domain, domain_verified FROM users WHERE id=?').bind(user.id).first();
    return json({ ok: true, username: u.username, custom_domain: u.custom_domain, domain_verified: Number(u.domain_verified || 0) });
  }

  if (p === '/api/account/verify-domain' && m === 'POST') {
    if (!user) return json({ ok: false }, 401);
    await ensureProfile(env);
    const u = await env.DB.prepare('SELECT custom_domain FROM users WHERE id=?').bind(user.id).first();
    if (!u || !u.custom_domain) return json({ error: 'Add a custom domain first' }, 400);
    const d = u.custom_domain;
    let ok = false;
    try {
      const r = await fetch(`https://${d}/.well-known/eliteurl.txt`, { cf: { cacheTtl: 0 } });
      if (r.ok) { const t = (await r.text()).trim(); ok = t.includes(String(user.id)); }
    } catch (e) {}
    if (!ok) {
      try {
        const r2 = await fetch(`https://${d}/api/health`, { cf: { cacheTtl: 0 } });
        if (r2.ok) { const j = await r2.json().catch(() => null); ok = !!(j && j.ok); }
      } catch (e) {}
    }
    if (!ok) return json({ ok: false, error: 'Domain not pointing here yet. Add the CNAME and wait 5-10 minutes.' }, 400);
    await env.DB.prepare('UPDATE users SET domain_verified=1 WHERE id=?').bind(user.id).run();
    return json({ ok: true, message: 'Domain verified!' });
  }

  if (p === '/api/targeting' && m === 'GET') {
    if (!user) return json({ ok: false }, 401);
    await ensureProfile(env);
    const slug = new URL(request.url).searchParams.get('slug') || '';
    const row = await env.DB.prepare('SELECT slug, geo_rules, device_rules, destination_url FROM links WHERE slug=? AND user_id=?').bind(slug, user.id).first();
    if (!row) return json({ error: 'Link not found' }, 404);
    return json({ ok: true, slug: row.slug, destination: row.destination_url, geo: parseRules(row.geo_rules), device: parseRules(row.device_rules) });
  }

  if (p === '/api/targeting' && m === 'POST') {
    if (!user) return json({ ok: false }, 401);
    await ensureProfile(env);
    const b = await request.json().catch(() => ({}));
    const slug = String(b.slug || '');
    const row = await env.DB.prepare('SELECT id FROM links WHERE slug=? AND user_id=?').bind(slug, user.id).first();
    if (!row) return json({ error: 'Link not found' }, 404);
    const clean = (o, allowed) => {
      const out = {};
      if (o && typeof o === 'object') {
        for (const k of Object.keys(o).slice(0, 30)) {
          const key = String(k).toUpperCase();
          if (allowed && !allowed.includes(key)) continue;
          const v = validUrl(String(o[k] || ''));
          if (v) out[key] = v;
        }
      }
      return out;
    };
    const geo = clean(b.geo, null);
    const dev = clean(b.device, ['ANDROID', 'IOS', 'DESKTOP', 'MOBILE', 'TABLET']);
    await env.DB.prepare('UPDATE links SET geo_rules=?, device_rules=? WHERE id=?')
      .bind(Object.keys(geo).length ? JSON.stringify(geo) : null, Object.keys(dev).length ? JSON.stringify(dev) : null, row.id).run();
    return json({ ok: true, geo, device: dev });
  }

  if (p === '/api/admin/fraud' && m === 'GET') {
    if (!user) return json({ error: 'unauthorized' }, 401);
    const _own = ownerEmailOf(env);
    if (!_own || String(user.email || '').trim().toLowerCase() !== _own) return json({ error: 'forbidden' }, 403);
    let rows = [], stats = { total: 0, high: 0, medium: 0, low: 0 };
    try {
      const r = await env.DB.prepare(`SELECT f.id, f.rule, f.severity, f.action, f.meta, f.created_at,
        u.name AS user_name, u.email AS user_email, u.id AS uid
        FROM fraud_events f LEFT JOIN users u ON u.id = f.user_id
        ORDER BY f.id DESC LIMIT 100`).all();
      rows = r.results || [];
    } catch (e) {}
    try {
      const s = await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN severity='high' THEN 1 ELSE 0 END) AS high, SUM(CASE WHEN severity='medium' THEN 1 ELSE 0 END) AS medium, SUM(CASE WHEN severity='low' THEN 1 ELSE 0 END) AS low FROM fraud_events").first();
      if (s) stats = { total: Number(s.total||0), high: Number(s.high||0), medium: Number(s.medium||0), low: Number(s.low||0) };
    } catch (e) {}
    return json({ ok: true, events: rows, stats });
  }

  if (p === '/api/folders' && m === 'GET') {
    if (!user) return json({ ok: false }, 401);
    await ensureFolders(env);
    let rows = [];
    try {
      const r = await env.DB.prepare(`SELECT f.id, f.name, f.color,
        (SELECT COUNT(*) FROM links l WHERE l.folder_id = f.id AND l.user_id = f.user_id) AS link_count
        FROM link_folders f WHERE f.user_id = ? ORDER BY f.name COLLATE NOCASE`).bind(user.id).all();
      rows = r.results || [];
    } catch (e) {}
    return json({ ok: true, folders: rows });
  }

  if (p === '/api/folders' && m === 'POST') {
    if (!user) return json({ ok: false }, 401);
    await ensureFolders(env);
    const b = await request.json().catch(() => ({}));
    const name = String(b.name || '').trim().slice(0, 40);
    if (name.length < 1) return json({ error: 'Folder name is required' }, 400);
    const color = /^#[0-9a-f]{6}$/i.test(String(b.color || '')) ? String(b.color) : '#3b3ff2';
    try {
      await env.DB.prepare("INSERT INTO link_folders (user_id,name,color) VALUES (?,?,?)").bind(user.id, name, color).run();
      const row = await env.DB.prepare("SELECT id,name,color FROM link_folders WHERE user_id=? AND name=?").bind(user.id, name).first();
      return json({ ok: true, id: row ? row.id : null, name, color });
    } catch (e) {
      const ex = await env.DB.prepare("SELECT id,name,color FROM link_folders WHERE user_id=? AND name=?").bind(user.id, name).first();
      if (ex) return json({ ok: true, id: ex.id, name: ex.name, color: ex.color, existing: true });
      return json({ error: 'Could not create the folder' }, 500);
    }
  }

  if (p.startsWith('/api/folders/') && m === 'DELETE') {
    if (!user) return json({ ok: false }, 401);
    const id = Number(p.split('/')[3]);
    if (!Number.isFinite(id)) return json({ error: 'Bad folder' }, 400);
    await ensureFolders(env);
    try {
      await env.DB.prepare("UPDATE links SET folder_id=NULL WHERE folder_id=? AND user_id=?").bind(id, user.id).run();
      await env.DB.prepare("DELETE FROM link_folders WHERE id=? AND user_id=?").bind(id, user.id).run();
    } catch (e) {}
    return json({ ok: true });
  }

  if (p === '/api/links/bulk' && m === 'POST') {
    if (!user) return json({ ok: false }, 401);
    await ensureFolders(env);
    const b = await request.json().catch(() => ({}));
    const list = Array.isArray(b.urls) ? b.urls.slice(0, 20) : [];
    if (!list.length) return json({ error: 'Paste at least one URL' }, 400);
    const folderId = Number(b.folder_id) || null;
    const out = [];
    for (const raw of list) {
      const dest = validUrl(String(raw || '').trim());
      if (!dest) { out.push({ url: raw, ok: false, error: 'Invalid URL' }); continue; }
      let s = null;
      for (let i = 0; i < 6; i++) {
        s = slug(6);
        if (!(await env.DB.prepare('SELECT 1 FROM links WHERE slug = ?').bind(s).first())) break;
        s = null;
      }
      if (!s) { out.push({ url: raw, ok: false, error: 'Could not create' }); continue; }
      try {
        await env.DB.prepare(`INSERT INTO links (user_id,slug,destination_url,title,status,folder_id) VALUES (?,?,?,?,'active',?)`)
          .bind(user.id, s, dest, dest.slice(0, 120), folderId).run();
        out.push({ url: raw, ok: true, slug: s });
      } catch (e) {
        out.push({ url: raw, ok: false, error: 'Insert failed' });
      }
    }
    const made = out.filter(x => x.ok).length;
    return json({ ok: true, created: made, results: out });
  }

  if (p.startsWith('/api/links/') && (m === 'PATCH' || m === 'PUT')) {
    if (!user) return json({ ok: false }, 401);
    await ensureFolders(env);
    const key = decodeURIComponent((p.split('/')[3] || '')).trim();
    if (!key) return json({ error: 'Bad link' }, 400);
    const b = await request.json().catch(() => ({}));
    // numeric = id, warna slug — dono support
    const numId = Number(key);
    const row = (String(numId) === key && Number.isFinite(numId))
      ? await env.DB.prepare('SELECT * FROM links WHERE id=? AND user_id=?').bind(numId, user.id).first()
      : await env.DB.prepare('SELECT * FROM links WHERE slug=? AND user_id=?').bind(key, user.id).first();
    if (!row) return json({ error: 'Link not found' }, 404);
    const id = row.id;
    const sets = [], binds = [];
    if (b.url !== undefined) {
      const dest = validUrl(String(b.url || ''));
      if (!dest) return json({ error: 'Enter a valid http or https URL' }, 400);
      sets.push('destination_url=?'); binds.push(dest);
    }
    if (b.title !== undefined) { sets.push('title=?'); binds.push(String(b.title || '').slice(0, 120)); }
    if (b.folder_id !== undefined) {
      const fid = Number(b.folder_id) || null;
      if (fid) {
        const own = await env.DB.prepare('SELECT 1 FROM link_folders WHERE id=? AND user_id=?').bind(fid, user.id).first();
        if (!own) return json({ error: 'Folder not found' }, 404);
      }
      sets.push('folder_id=?'); binds.push(fid);
    }
    if (b.status !== undefined) {
      let st = String(b.status).toLowerCase();
      if (st === 'disabled' || st === 'paused') st = 'inactive';   // UI alias
      if (st === 'enabled' || st === 'live') st = 'active';
      if (!['active', 'inactive', 'blocked'].includes(st)) return json({ error: 'Bad status' }, 400);
      sets.push('status=?'); binds.push(st);
    }
    if (!sets.length) return json({ error: 'Nothing to update' }, 400);
    sets.push('updated_at=?'); binds.push(Math.floor(Date.now() / 1000));
    binds.push(id, user.id);
    try {
      await env.DB.prepare(`UPDATE links SET ${sets.join(', ')} WHERE id=? AND user_id=?`).bind(...binds).run();
    } catch (e) { return json({ error: 'Could not update the link' }, 500); }
    return json({ ok: true, id, slug: row.slug });
  }

  if (p === '/api/leaderboard' && m === 'GET') {
    let rows = [];
    // confirmed balance (dashboard ke "CONFIRMED" se exactly match karta hai)
    try {
      const r = await env.DB.prepare(`SELECT u.name, COALESCE(v.confirmed_usd,0) AS total
        FROM users u LEFT JOIN v_user_balances v ON v.user_id = u.id
        WHERE COALESCE(v.confirmed_usd,0) > 0
        ORDER BY total DESC LIMIT 10`).all();
      rows = r.results || [];
    } catch (e) {
      try {
        const r = await env.DB.prepare(`SELECT u.name, COALESCE(u.balance_conf_usd,0) AS total
          FROM users u WHERE COALESCE(u.balance_conf_usd,0) > 0
          ORDER BY total DESC LIMIT 10`).all();
        rows = r.results || [];
      } catch (e2) {}
    }
    const out = rows.map((r, i) => ({
      rank: i + 1,
      name: String(r.name || 'Creator').split(' ')[0],
      amount: Number(r.total || 0).toFixed(2)
    }));
    return json({ ok: true, leaders: out, period: 'all time' });
  }

  if (p === '/api/analytics/countries' && m === 'GET') {
    if (!user) return json({ ok: false }, 401);
    let rows = [], dev = [], ref = [];
    try {
      const r = await env.DB.prepare(`SELECT COALESCE(country,'XX') AS c, COUNT(*) AS n,
        SUM(CASE WHEN is_valid=1 THEN 1 ELSE 0 END) AS v
        FROM click_sessions WHERE user_id=? GROUP BY c ORDER BY n DESC LIMIT 12`).bind(user.id).all();
      rows = r.results || [];
    } catch (e) {}
    try {
      const r = await env.DB.prepare(`SELECT COALESCE(device,'unknown') AS d, COUNT(*) AS n
        FROM click_sessions WHERE user_id=? GROUP BY d ORDER BY n DESC`).bind(user.id).all();
      dev = r.results || [];
    } catch (e) {}
    try {
      const r = await env.DB.prepare(`SELECT COALESCE(NULLIF(referrer,''),'direct') AS r, COUNT(*) AS n
        FROM click_sessions WHERE user_id=? GROUP BY r ORDER BY n DESC LIMIT 12`).bind(user.id).all();
      const seen = {};
      ref = [];
      for (const row of (r.results || [])) {
        let label = 'direct';
        const raw = String(row.r || '').trim();
        if (raw && raw.toLowerCase() !== 'direct') {
          try {
            const u = new URL(raw.indexOf('://') === -1 ? ('https://' + raw) : raw);
            label = u.hostname.replace(/^www\./, '');
          } catch (e) { label = raw.slice(0, 30); }
        }
        if (!label) label = 'direct';
        seen[label] = (seen[label] || 0) + Number(row.n || 0);
      }
      ref = Object.keys(seen).map((k) => ({ r: k, n: seen[k] })).sort((a, b) => b.n - a.n).slice(0, 6);
    } catch (e) {}
    return json({ ok: true, countries: rows, devices: dev, referrers: ref });
  }

  if (p === '/api/links' && m === 'POST') {
    await ensureFolders(env);
    const b = await request.json().catch(() => ({}));
    const dest = validUrl(b.url || '');
    if (!dest) return json({ error: 'Enter a valid http or https URL' }, 400);
    let s = String(b.alias || '').trim();
    if (s) {
      if (!/^[A-Za-z0-9_-]{3,32}$/.test(s)) return json({ error: 'Alias may only contain letters, numbers, hyphens and underscores' }, 400);
      if (RESERVED.has(s.toLowerCase())) return json({ error: 'This alias is reserved' }, 400);
      if (await env.DB.prepare('SELECT 1 FROM links WHERE slug = ?').bind(s).first()) return json({ error: 'This alias is already taken' }, 409);
    } else {
      for (let i = 0; i < 6; i++) {
        s = slug(6);
        if (!(await env.DB.prepare('SELECT 1 FROM links WHERE slug = ?').bind(s).first())) break;
        s = null;
      }
      if (!s) return json({ error: 'Could not create the link. Please try again.' }, 500);
    }
    let expAt = null;
    const days = Number(b.expires_in_days);
    if (Number.isFinite(days) && days > 0) expAt = Math.floor(Date.now() / 1000) + Math.round(days * 86400);
    let pwHash = null;
    if (b.password && String(b.password).length >= 4) pwHash = await hashPassword(String(b.password));
    const adv = b.advanced ? 1 : 0;
    const creatorName = adv ? String(b.creator_name || '').slice(0, 40) : null;
    const toolName = adv ? String(b.tool_name || '').slice(0, 60) : null;
    const pwHint = String(b.pw_hint || '').slice(0, 120) || null;
    const videoUrl = adv ? (validUrl(b.video_url || '') || null) : null;
    let fid = Number(b.folder_id) || null;
    if (fid) {
      const own = await env.DB.prepare('SELECT 1 FROM link_folders WHERE id=? AND user_id=?').bind(fid, user.id).first();
      if (!own) fid = null;
    }
    await env.DB.prepare('INSERT INTO links (user_id,slug,destination_url,title,expires_at,password_hash,advanced,creator_name,tool_name,pw_hint,video_url,folder_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(user.id, s, dest, b.title || null, expAt, pwHash, adv, creatorName, toolName, pwHint, videoUrl, fid).run();
    return json({ ok: true, slug: s, short: `${url.origin}/${s}`, destination: dest, folder_id: fid });
  }

  if (p === '/api/links' && m === 'GET') {
    await ensureFolders(env);
    let rows;
    try {
      rows = await env.DB.prepare(`SELECT l.id,l.slug,l.destination_url,l.clicks,l.valid_views,l.invalid_views,l.status,l.created_at,l.expires_at,
        (l.password_hash IS NOT NULL) AS locked,COALESCE(l.advanced,0) AS advanced,l.creator_name,l.tool_name,l.video_url,
        l.folder_id, f.name AS folder_name, f.color AS folder_color
        FROM links l LEFT JOIN link_folders f ON f.id = l.folder_id AND f.user_id = l.user_id
        WHERE l.user_id = ? ORDER BY l.id DESC LIMIT 200`).bind(user.id).all();
    } catch (e) {
      try {
        rows = await env.DB.prepare('SELECT slug,destination_url,clicks,valid_views,invalid_views,status,created_at,expires_at,(password_hash IS NOT NULL) AS locked,COALESCE(advanced,0) AS advanced,creator_name,tool_name,video_url FROM links WHERE user_id = ? ORDER BY id DESC LIMIT 200').bind(user.id).all();
      } catch (e2) {
        rows = await env.DB.prepare('SELECT slug,destination_url,clicks,valid_views,invalid_views,status,created_at FROM links WHERE user_id = ? ORDER BY id DESC LIMIT 200').bind(user.id).all();
      }
    }
    return json({ ok: true, links: rows.results || [] });
  }

  if (p.startsWith('/api/links/') && m === 'DELETE') {
    const s = p.split('/').pop();
    await env.DB.prepare("UPDATE links SET status='inactive' WHERE slug=? AND user_id=?").bind(s, user.id).run();
    return json({ ok: true });
  }

  // ---- 7-day stats ----
  if (p === '/api/stats/daily' && m === 'GET') {
    try {
      const r = await env.DB.prepare(`SELECT s.day, SUM(s.clicks) AS clicks, SUM(s.valid_views) AS valid
        FROM link_daily_stats s JOIN links l ON l.id = s.link_id
        WHERE l.user_id = ? AND s.day >= date('now','-6 days')
        GROUP BY s.day ORDER BY s.day`).bind(user.id).all();
      return json({ ok: true, days: r.results || [] });
    } catch (e) {
      return json({ ok: true, days: [] });
    }
  }

  // ---- referrals ----
  if (p === '/api/ledger' && m === 'GET') {
    if (!user) return json({ ok: false }, 401);
    let rows = [];
    try {
      const r = await env.DB.prepare(`SELECT id,type,bucket,amount_usd,balance_after_usd,reason,ref_table,ref_id,created_at
        FROM ledger WHERE user_id=? ORDER BY id DESC LIMIT 100`).bind(user.id).all();
      rows = r.results || [];
    } catch (e) {
      try {
        const r = await env.DB.prepare(`SELECT id,type,bucket,amount_inr AS amount_usd,balance_after AS balance_after_usd,reason,ref_table,ref_id,created_at
          FROM ledger WHERE user_id=? ORDER BY id DESC LIMIT 100`).bind(user.id).all();
        rows = r.results || [];
      } catch (e2) {}
    }
    const out = rows.map((r) => ({
      id: r.id,
      type: r.type,
      bucket: r.bucket,
      amount: Number(r.amount_usd || 0),
      balance_after: Number(r.balance_after_usd || 0),
      reason: r.reason || '',
      ref: r.ref_id || '',
      at: Number(r.created_at || 0)
    }));
    const credited = out.filter((x) => x.amount > 0).reduce((a, b) => a + b.amount, 0);
    const debited = out.filter((x) => x.amount < 0).reduce((a, b) => a + Math.abs(b.amount), 0);
    return json({ ok: true, entries: out, credited, debited });
  }

  if (p === '/api/referrals' && m === 'GET') {
    let count = 0, earned = 0;
    try {
      const cnt = await env.DB.prepare('SELECT COUNT(*) AS c FROM referrals WHERE referrer_id = ?').bind(user.id).first();
      count = cnt ? cnt.c : 0;
    } catch (e) { count = 0; }
    try {
      let led = null;
      try { led = await env.DB.prepare("SELECT COALESCE(SUM(amount_usd),0) AS s FROM ledger WHERE user_id = ? AND type = 'referral'").bind(user.id).first(); }
      catch (e) { led = await env.DB.prepare("SELECT COALESCE(SUM(amount_inr),0) AS s FROM ledger WHERE user_id = ? AND type = 'referral'").bind(user.id).first(); }
      earned = led ? led.s : 0;
    } catch (e) { earned = 0; }
    let rate = 0.10;
    try { rate = await numSetting(env, 'referral_commission', 0.10); } catch (e) {}
    // friends ki list (naam mask, email mask)
    let friends = [];
    try {
      const r = await env.DB.prepare(`SELECT r.id, r.status, r.reward_usd, r.created_at, u.name, u.email
        FROM referrals r JOIN users u ON u.id = r.referred_user_id
        WHERE r.referrer_id = ? ORDER BY r.id DESC LIMIT 100`).bind(user.id).all();
      friends = (r.results || []).map((f) => {
        const nm = String(f.name || 'Creator').trim();
        const parts = nm.split(/\s+/);
        const masked = parts.length > 1
          ? (parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.')
          : nm.charAt(0).toUpperCase() + nm.slice(1, 2) + '••';
        const em = String(f.email || '');
        const at = em.indexOf('@');
        const maskedMail = at > 0 ? (em.slice(0, 2) + '•••' + em.slice(at)) : '';
        return {
          name: masked, email: maskedMail,
          status: f.status || 'pending',
          reward: Number(f.reward_usd || 0),
          at: Number(f.created_at || 0)
        };
      });
    } catch (e) {}
    return json({ ok: true, code: user.referral_code || '', count, earned_usd: earned, commission: rate, friends });
  }

  // ---- account ----
  if (p === '/api/account/profile' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const name = String(b.name || '').trim();
    if (name.length < 2) return json({ error: 'Name must be at least 2 characters' }, 400);
    if (name.length > 60) return json({ error: 'Name is too long' }, 400);
    await env.DB.prepare('UPDATE users SET name = ? WHERE id = ?').bind(name, user.id).run();
    return json({ ok: true, name });
  }

  if (p === '/api/account/password' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const current = String(b.current || '');
    const next = String(b.password || '');
    if (next.length < 8) return json({ error: 'New password must be at least 8 characters' }, 400);
    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(user.id).first();
    if (!row || !row.password_hash) return json({ error: 'This account has no password set' }, 400);
    if (!(await verifyPassword(current, row.password_hash))) return json({ error: 'Your current password is not correct' }, 401);
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(await hashPassword(next), user.id).run();
    const tok = readCookie(request, COOKIE);
    if (tok) await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ? AND user_id != ?').bind(await sha256Hex(tok), user.id).run();
    return json({ ok: true });
  }

  // ---- withdrawals (user) ----
  if (p === '/api/withdrawals' && m === 'GET') {
    let rows = [];
    try {
      const r = await env.DB.prepare('SELECT id,amount_usd,method,payee_last4,status,txn_ref,requested_at,processed_at FROM withdrawals WHERE user_id=? ORDER BY id DESC LIMIT 50').bind(user.id).all();
      rows = r.results || [];
    } catch (e) {
      try {
        const r2 = await env.DB.prepare('SELECT id,amount_inr AS amount_usd,method,payee_last4,status,txn_ref,requested_at,processed_at FROM withdrawals WHERE user_id=? ORDER BY id DESC LIMIT 50').bind(user.id).all();
        rows = r2.results || [];
      } catch (e2) { rows = []; }
    }
    const min = await numSetting(env, 'min_withdrawal_usd', 5);
    let avail = 0, pend = 0;
    const readBal = async () => {
      try {
        const bal = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(user.id).first();
        avail = bal ? Number(bal.confirmed_usd || 0) : 0;
        pend = bal ? Number(bal.estimated_usd || 0) : 0;
      } catch (e) {}
    };
    await readBal();
    // self-heal: purane din ki estimated earnings ko confirmed kar do
    try {
      if (pend > 0) {
        const istMs = Date.now() + 5.5 * 3600 * 1000;
        const todayStartIst = Math.floor((Date.now() - ((istMs % 86400000))) / 1000);
        const old = await env.DB.prepare(
          "SELECT MIN(created_at) AS m FROM ledger WHERE user_id=? AND bucket='estimated' AND type='earning'"
        ).bind(user.id).first();
        if (old && old.m && Number(old.m) < todayStartIst) {
          await confirmEarnings(env, 0, 'catchup-' + user.id + '-' + new Date(istMs).toISOString().slice(0, 10));
          await readBal();
        }
      }
    } catch (e) {}
    let lastPayout = null;
    try {
      const lw = await env.DB.prepare("SELECT method, account, ifsc, holder FROM withdrawals WHERE user_id=? ORDER BY id DESC LIMIT 1").bind(user.id).first();
      if (lw) lastPayout = { method: lw.method || 'upi', account: lw.account || '', ifsc: lw.ifsc || '', holder: lw.holder || '' };
    } catch (e) {
      try {
        const lw = await env.DB.prepare("SELECT method, payee_account AS account FROM withdrawals WHERE user_id=? ORDER BY id DESC LIMIT 1").bind(user.id).first();
        if (lw) lastPayout = { method: lw.method || 'upi', account: lw.account || '', ifsc: '', holder: '' };
      } catch (e2) {}
    }
    return json({ ok: true, withdrawals: rows, min_withdrawal_usd: min, available_usd: avail, pending_usd: pend, last_payout: lastPayout });
  }

  if (p === '/api/withdrawals' && m === 'POST') {
    const b = await request.json().catch(() => ({}));
    const amount = Number(b.amount);
    const method = String(b.method || '');
    const account = String(b.account || '').trim();
    const ifsc = String(b.ifsc || '').trim().toUpperCase();
    const holder = String(b.holder || '').trim();
    const min = await numSetting(env, 'min_withdrawal_usd', 5);
    if (!['paypal', 'upi', 'bank'].includes(method)) return json({ error: 'Choose a valid payout method' }, 400);
    if (!Number.isFinite(amount) || amount <= 0) return json({ error: 'Enter a valid amount' }, 400);
    if (amount < min) return json({ error: `Minimum withdrawal is $${min}` }, 400);
    if (!account || account.length < 5) return json({ error: 'Enter your PayPal email, UPI ID or account number' }, 400);
    if (method === 'bank' && (!ifsc || !holder)) return json({ error: 'Bank name, account number and IFSC are required' }, 400);
    let available = 0;
    try {
      const bal = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(user.id).first();
      available = bal ? Number(bal.confirmed_usd || 0) : 0;
    } catch (e) {
      const uc2 = await tableCols(env, 'users');
      const col = uc2.has('balance_conf_usd') ? 'balance_conf_usd' : 'balance_conf_inr';
      try {
        const u2 = await env.DB.prepare(`SELECT ${col} AS b FROM users WHERE id=?`).bind(user.id).first();
        available = u2 ? Number(u2.b || 0) : 0;
      } catch (e2) { available = 0; }
    }
    if (amount > available) return json({ error: `You can withdraw up to $${available.toFixed(2)}` }, 400);
    // duplicate guard: 60 second ke andar same amount+method dobara na aaye
    const recent = await env.DB.prepare("SELECT id FROM withdrawals WHERE user_id=? AND status='pending' AND method=? AND requested_at > ? LIMIT 1")
      .bind(user.id, method, Math.floor(Date.now() / 1000) - 60).first();
    if (recent) return json({ error: 'A request was just submitted. Please wait a moment before trying again.' }, 409);
    const pending = await env.DB.prepare("SELECT COUNT(*) AS c FROM withdrawals WHERE user_id=? AND status='pending'").bind(user.id).first();
    if (pending && pending.c >= 1) return json({ error: 'You already have a pending withdrawal request. Please wait until it is approved or rejected.' }, 409);

    const payee = method === 'bank' ? `${holder} | ${account} | ${ifsc}` : account;
    const after = available - amount;
    try {
      // asli columns detect karo
      const wc = await tableCols(env, 'withdrawals');
      const lc = await tableCols(env, 'ledger');
      const uc = await tableCols(env, 'users');
      const wAmt = wc.has('amount_usd') ? 'amount_usd' : 'amount_inr';
      const lAmt = lc.has('amount_usd') ? 'amount_usd' : 'amount_inr';
      const lBal = lc.has('balance_after_usd') ? 'balance_after_usd' : 'balance_after';
      const uBal = uc.has('balance_conf_usd') ? 'balance_conf_usd' : 'balance_conf_inr';
      const ins = await env.DB.prepare(`INSERT INTO withdrawals (user_id,${wAmt},method,payee_enc,payee_last4,status) VALUES (?,?,?,?,?,?)`)
        .bind(user.id, amount, method, payee, account.slice(-4), 'pending').run();
      // race guard: agar is user ke 2 se zyada pending ho gaye to yeh row hatao
      const chk = await env.DB.prepare("SELECT COUNT(*) AS c FROM withdrawals WHERE user_id=? AND status='pending'").bind(user.id).first();
      if (chk && chk.c > 1) {
        await env.DB.prepare('DELETE FROM withdrawals WHERE id=?').bind(ins.meta.last_row_id).run();
        return json({ error: 'You already have a pending withdrawal request. Please wait until it is approved or rejected.' }, 409);
      }
      await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${lAmt},${lBal},ref_table,reason) VALUES (?,'withdrawal_hold','confirmed',?,?,'withdrawals','withdrawal requested')`)
        .bind(user.id, -amount, after).run();
      await env.DB.prepare(`UPDATE users SET ${uBal}=? WHERE id=?`).bind(after, user.id).run();
    } catch (e1) {
      console.error('withdraw insert failed', e1.message);
      return json({ error: 'Could not save the request: ' + String(e1.message || e1) }, 500);
    }
    try {
      const origin = fixSiteUrl(await setting(env, 'site_url', ''), new URL(request.url).origin);
      const u = await env.DB.prepare('SELECT email FROM users WHERE id=?').bind(user.id).first();
      if (u && u.email) {
        const j = notifyWithdrawal(env, origin, u.email, 'pending', amount, method);
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(j);
      }
    } catch (e) {}
    return json({ ok: true, message: 'Withdrawal request submitted. It will be reviewed within 24 hours.' });
  }

  // ---- admin ----
  if (p.startsWith('/api/admin/')) {
    if (!user) return json({ error: 'unauthorized' }, 401);
    const ownerEmail = ownerEmailOf(env);
    const isOwner = ownerEmail !== '' && String(user.email || '').trim().toLowerCase() === ownerEmail;
    if (!isOwner) return json({ error: 'forbidden' }, 403);
    if (user.role !== 'admin') {
      try { await env.DB.prepare("UPDATE users SET role='admin' WHERE id=?").bind(user.id).run(); user.role = 'admin'; } catch (e) {}
    }

    if (p === '/api/admin/overview') {
      const warn = [];
      const safe = async (label, fn, fallback) => {
        try { return await fn(); } catch (e) { warn.push(label + ': ' + String(e.message || e)); return fallback; }
      };
      const u = await safe('users', () => env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active FROM users").first(), { total: 0, active: 0 });
      const l = await safe('links', () => env.DB.prepare('SELECT COUNT(*) AS links, COALESCE(SUM(clicks),0) AS clicks, COALESCE(SUM(valid_views),0) AS valid_views, COALESCE(SUM(invalid_views),0) AS invalid_views FROM links').first(), { links: 0, clicks: 0, valid_views: 0, invalid_views: 0 });
      const wd = await safe('withdrawals', () => env.DB.prepare("SELECT COUNT(*) AS pending FROM withdrawals WHERE status='pending'").first(), { pending: 0 });
      const bal = await safe('ledger', () => env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN bucket='estimated' THEN amount_usd END),0) AS est, COALESCE(SUM(CASE WHEN bucket='confirmed' THEN amount_usd END),0) AS conf FROM ledger").first(), null)
        || await safe('ledger', () => env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN bucket='estimated' THEN amount_inr END),0) AS est, COALESCE(SUM(CASE WHEN bucket='confirmed' THEN amount_inr END),0) AS conf FROM ledger").first(), { est: 0, conf: 0 });
      return json({ ok: true, users: u, links: l, withdrawals: wd, ledger: bal, warnings: warn });
    }

    if (p === '/api/admin/testmail' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      const to = String(b.to || '').trim();
      if (!to) return json({ error: 'Give an email address' }, 400);
      if (!env.RESEND_API_KEY) return json({ error: 'RESEND_API_KEY is not set in Variables' }, 400);
      const from = env.MAIL_FROM || 'EliteURL <onboarding@resend.dev>';
      try {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify({ from, to: [to], subject: 'EliteURL test email', html: '<p>If you can read this, email is working.</p>' }),
        });
        const txt = await r.text();
        return json({ ok: r.ok, status: r.status, from, to, response: txt.slice(0, 500) });
      } catch (e) { return json({ ok: false, error: String(e.message || e) }, 500); }
    }

    if (p === '/api/admin/economics' && m === 'GET') {
      // 1 valid view = 7 steps x (6 banner + 1 popunder + 1 vignette)
      const steps = await numSetting(env, 'steps_count', 7);
      const bannerPerPage = 6;
      const bannerImpr = steps * bannerPerPage;
      const popImpr = steps;        // 1 popunder per page
      const vigImpr = steps;        // 1 vignette per page
      // network CPM (admin badal sakta hai)
      const cpmBanner = await numSetting(env, 'est_cpm_banner', 0.35);
      const cpmPop = await numSetting(env, 'est_cpm_popunder', 1.50);
      const cpmVig = await numSetting(env, 'est_cpm_vignette', 2.00);
      const revBanner = (bannerImpr / 1000) * cpmBanner;
      const revPop = (popImpr / 1000) * cpmPop;
      const revVig = (vigImpr / 1000) * cpmVig;
      const revenuePerView = revBanner + revPop + revVig;
      // payout per view (rate card se, India default)
      let rc = 0;
      try { const r = await env.DB.prepare("SELECT cpm_usd FROM rate_card WHERE country_code='IN' LIMIT 1").first(); rc = r ? Number(r.cpm_usd) : 2; } catch (e) { rc = 2; }
      const payoutPerView = rc / 1000;
      const margin = revenuePerView - payoutPerView;
      const marginPct = revenuePerView > 0 ? (margin / revenuePerView) * 100 : 0;
      return json({
        ok: true,
        steps,
        impressions: { banners: bannerImpr, popunders: popImpr, vignettes: vigImpr, total: bannerImpr + popImpr + vigImpr },
        cpm: { banner: cpmBanner, popunder: cpmPop, vignette: cpmVig },
        revenue_breakdown_usd: { banners: Number(revBanner.toFixed(5)), popunders: Number(revPop.toFixed(5)), vignettes: Number(revVig.toFixed(5)) },
        revenue_per_view_usd: Number(revenuePerView.toFixed(5)),
        payout_per_view_usd: Number(payoutPerView.toFixed(5)),
        margin_per_view_usd: Number(margin.toFixed(5)),
        margin_percent: Number(marginPct.toFixed(1)),
        safe: margin > 0,
        warning: margin <= 0 ? 'Rate card is HIGHER than estimated ad revenue — you lose money on every view. Lower the rate card or raise real CPM.' : null,
        note: 'Estimates use est_cpm_banner and est_cpm_popunder settings. Compare with your real Adsterra/Monetag eCPM monthly.'
      });
    }

    if (p === '/api/admin/confirm-earnings' && m === 'POST') {
      try {
        const r = await confirmEarnings(env, 0, 'manual-' + Date.now().toString(36));
        return json({ ok: true, users: r.users, amount: r.amount, message: `Confirmed $${r.amount.toFixed(4)} for ${r.users} user(s).` });
      } catch (e) { return json({ error: String(e.message || e) }, 500); }
    }

    if (p === '/api/admin/cleanup' && m === 'POST') {
      const days = await numSetting(env, 'retention_days', 60);
      const r = await runCleanup(env, days);
      return json({ ok: true, deleted: r, kept_days: days, note: 'Users, links, ledger and withdrawals are never deleted.' });
    }

    if (p === '/api/admin/ads') {
      let rows = [];
      try { const r = await env.DB.prepare('SELECT id,network,label,format,step_no,status,snippet FROM ad_zones ORDER BY step_no,id').all(); rows = r.results || []; } catch (e) { rows = []; }
      const zones = rows.map((z) => ({
        id: z.id, network: z.network, format: z.format, step: z.step_no, status: z.status,
        has_script: /<script/i.test(z.snippet || ''),
        length: (z.snippet || '').length,
        preview: String(z.snippet || '').slice(0, 80)
      }));
      const active = zones.filter((z) => z.status === 'active');
      const sample = active.length ? active[0] : null;
      return json({
        ok: true,
        build: '2026-11-30-v100-dead',
        total: zones.length,
        active: active.length,
        zones,
        render_test: sample ? {
          format: sample.format,
          snippet_in_page: true,
          snippet_start: sample.preview
        } : null,
        hint: active.length ? 'Zones ready — open a real link on eliteofficial.in with ad blocker OFF.' : 'No active zones. Add a zone in Ad zones tab.'
      });
    }

    if (p === '/api/admin/schema') {
      const out = {};
      for (const t of ['users','links','click_sessions','ledger','withdrawals','referrals','otp_codes','ad_zones','settings']) {
        try {
          const r = await env.DB.prepare(`SELECT name FROM pragma_table_info('${t}')`).all();
          out[t] = (r.results || []).map((x) => x.name);
        } catch (e) { out[t] = 'ERROR: ' + String(e.message || e); }
      }
      return json({ ok: true, schema: out });
    }
    if (p === '/api/admin/otp' && m === 'GET') {
      const id = Number(url.searchParams.get('user_id') || 0);
      const r = await env.DB.prepare('SELECT code_plain, expires_at, used_at FROM otp_codes WHERE user_id=? ORDER BY id DESC LIMIT 1').bind(id).first();
      if (!r) return json({ ok: true, code: null });
      return json({ ok: true, code: r.code_plain || null, expires_at: r.expires_at, used: !!r.used_at });
    }
    /* ---------- DEAD USERS (7 din inactive + balance < $5) ---------- */
    if (p === '/api/admin/dead-users' && m === 'GET') {
      await ensureProfile(env);
      const days = Math.max(1, Math.min(365, Number(url.searchParams.get('days')) || 7));
      const cutoff = Math.floor(Date.now() / 1000) - days * 86400;
      let rows = [];
      try {
        const r = await env.DB.prepare(`
          SELECT u.id, u.name, u.email, u.username, u.status, u.created_at, u.last_login_at,
                 COALESCE(b.confirmed_usd,0) AS confirmed_usd,
                 COALESCE(b.estimated_usd,0) AS estimated_usd,
                 COALESCE(lk.c,0) AS links,
                 COALESCE(lk.clicks,0) AS clicks,
                 COALESCE(lk.valid,0) AS valid_views,
                 (SELECT COUNT(*) FROM click_sessions cs WHERE cs.user_id = u.id) AS sessions,
                 (SELECT COUNT(*) FROM ledger lg WHERE lg.user_id = u.id) AS ledger_rows,
                 (SELECT COUNT(*) FROM withdrawals wd WHERE wd.user_id = u.id) AS withdrawals,
                 MAX(COALESCE(u.last_login_at,0), COALESCE(u.created_at,0)) AS last_seen
          FROM users u
          LEFT JOIN v_user_balances b ON b.user_id = u.id
          LEFT JOIN (SELECT user_id, COUNT(*) AS c, COALESCE(SUM(clicks),0) AS clicks,
                            COALESCE(SUM(valid_views),0) AS valid
                     FROM links GROUP BY user_id) lk ON lk.user_id = u.id
          WHERE u.role <> 'admin'
          ORDER BY last_seen ASC
        `).all();
        rows = r.results || [];
      } catch (e) {
        try {
          const r = await env.DB.prepare(`
            SELECT u.id, u.name, u.email, u.status, u.created_at,
                   0 AS confirmed_usd, 0 AS estimated_usd, 0 AS links, 0 AS clicks,
                   0 AS valid_views, 0 AS sessions, 0 AS ledger_rows, 0 AS withdrawals,
                   COALESCE(u.created_at,0) AS last_seen
            FROM users u WHERE u.role <> 'admin'`).all();
          rows = r.results || [];
        } catch (e2) { rows = []; }
      }
      // last activity: login > link create > click > ledger
      const out = [];
      for (const u of rows) {
        let last = Number(u.last_seen || 0);
        try {
          const a = await env.DB.prepare(`SELECT MAX(t) AS t FROM (
            SELECT COALESCE(MAX(created_at),0) AS t FROM links WHERE user_id=?1
            UNION ALL SELECT COALESCE(MAX(created_at),0) FROM click_sessions WHERE user_id=?1
            UNION ALL SELECT COALESCE(MAX(created_at),0) FROM ledger WHERE user_id=?1
            UNION ALL SELECT COALESCE(MAX(created_at),0) FROM auth_sessions WHERE user_id=?1
          )`).bind(u.id).first();
          if (a && Number(a.t) > last) last = Number(a.t);
        } catch (e) {}
        const bal = Number(u.confirmed_usd || 0) + Number(u.estimated_usd || 0);
        const inactiveDays = last ? Math.floor((Math.floor(Date.now() / 1000) - last) / 86400) : 999;
        out.push({
          id: u.id, name: u.name, email: u.email, username: u.username || '',
          status: u.status, created_at: Number(u.created_at || 0),
          last_seen: last, inactive_days: inactiveDays,
          confirmed_usd: Number(u.confirmed_usd || 0),
          estimated_usd: Number(u.estimated_usd || 0),
          balance_usd: bal,
          links: Number(u.links || 0), clicks: Number(u.clicks || 0),
          valid_views: Number(u.valid_views || 0),
          sessions: Number(u.sessions || 0), ledger_rows: Number(u.ledger_rows || 0),
          withdrawals: Number(u.withdrawals || 0),
          deletable: (inactiveDays >= days && bal < 5)
        });
      }
      const dead = out.filter((x) => x.deletable).sort((a, b) => b.inactive_days - a.inactive_days);
      const protectedRows = out.filter((x) => !x.deletable && x.inactive_days >= days && x.balance_usd >= 5);
      return json({
        ok: true, days,
        dead,
        protected: protectedRows,
        stats: {
          total_users: out.length,
          dead_count: dead.length,
          protected_count: protectedRows.length,
          reclaimable_usd: dead.reduce((a, b) => a + b.balance_usd, 0)
        }
      });
    }

    if (p === '/api/admin/dead-users' && m === 'POST') {
      await ensureProfile(env);
      const b = await request.json().catch(() => ({}));
      const action = String(b.action || 'purge');
      const ids = Array.isArray(b.ids) ? b.ids.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
      if (!ids.length) return json({ error: 'No user selected.' }, 400);
      if (ids.length > 50) return json({ error: 'Ek baar mein 50 se zyada nahi.' }, 400);
      const results = [];
      for (const uid of ids) {
        const u = await env.DB.prepare('SELECT id,name,email,role FROM users WHERE id=?').bind(uid).first();
        if (!u) { results.push({ id: uid, ok: false, reason: 'not found' }); continue; }
        if (u.role === 'admin') { results.push({ id: uid, ok: false, reason: 'admin account — delete nahi hoga' }); continue; }
        // balance check
        let bal = 0;
        try { const v = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(uid).first(); bal = v ? Number(v.confirmed_usd || 0) + Number(v.estimated_usd || 0) : 0; } catch (e) {}
        if (bal >= 5 && action !== 'force') {
          results.push({ id: uid, ok: false, reason: 'balance $' + bal.toFixed(2) + ' — $5 se zyada, delete nahi hoga' });
          continue;
        }
        if (action === 'preview') { results.push({ id: uid, ok: true, preview: true, name: u.name }); continue; }
        // ---- purge ----
        const deleted = {};
        const tryDel = async (label, sql, ...args) => {
          try { const r = await env.DB.prepare(sql).bind(...args).run(); deleted[label] = (r.meta && r.meta.changes) || 0; }
          catch (e) { deleted[label] = 0; }
        };
        try {
          await tryDel('click_sessions', 'DELETE FROM click_sessions WHERE user_id=?', uid);
          await tryDel('link_daily_stats', 'DELETE FROM link_daily_stats WHERE link_id IN (SELECT id FROM links WHERE user_id=?)', uid);
          await tryDel('links', 'DELETE FROM links WHERE user_id=?', uid);
          await tryDel('link_folders', 'DELETE FROM link_folders WHERE user_id=?', uid);
          await tryDel('withdrawals', 'DELETE FROM withdrawals WHERE user_id=?', uid);
          await tryDel('referrals_in', 'DELETE FROM referrals WHERE referred_user_id=?', uid);
          await tryDel('referrals_out', 'DELETE FROM referrals WHERE referrer_id=?', uid);
          await tryDel('auth_sessions', 'DELETE FROM auth_sessions WHERE user_id=?', uid);
          await tryDel('otp_codes', 'DELETE FROM otp_codes WHERE user_id=?', uid);
          await tryDel('password_resets', 'DELETE FROM password_resets WHERE user_id=?', uid);
          await tryDel('profiles', 'DELETE FROM user_profiles WHERE user_id=?', uid);
          await tryDel('admin_actions', 'DELETE FROM admin_actions WHERE user_id=?', uid);
          // ledger — trigger temporarily hata ke
          let ledCount = 0;
          try {
            await env.DB.prepare('DROP TRIGGER IF EXISTS trg_ledger_no_delete').run();
            const r = await env.DB.prepare('DELETE FROM ledger WHERE user_id=?').bind(uid).run();
            ledCount = (r.meta && r.meta.changes) || 0;
          } catch (e) {}
          finally {
            try { await env.DB.prepare("CREATE TRIGGER IF NOT EXISTS trg_ledger_no_delete BEFORE DELETE ON ledger BEGIN SELECT RAISE(ABORT, 'ledger is append-only: rows can never be deleted'); END").run(); } catch (e) {}
          }
          deleted.ledger = ledCount;
          // last: user row
          await tryDel('users', 'DELETE FROM users WHERE id=?', uid);
          results.push({ id: uid, ok: true, name: u.name, email: u.email, deleted });
        } catch (e) {
          results.push({ id: uid, ok: false, reason: String(e && e.message || e) });
        }
      }
      const done = results.filter((r) => r.ok).length;
      return json({ ok: true, purged: done, results });
    }

    if (p === '/api/admin/users' && m === 'GET') {
      await ensureProfile(env);
      const r = await env.DB.prepare(`SELECT u.id,u.name,u.email,u.username,u.role,u.status,u.created_at,u.fraud_flag,u.fraud_note,COALESCE(u.rate_multiplier,1) AS rate_multiplier,
        COALESCE(b.confirmed_usd,0) AS confirmed_usd, COALESCE(b.estimated_usd,0) AS estimated_usd,
        COALESCE(v.valid,0) AS valid_views, COALESCE(v.invalid,0) AS invalid_views
      FROM users u
      LEFT JOIN v_user_balances b ON b.user_id = u.id
      LEFT JOIN (SELECT user_id, SUM(CASE WHEN is_valid=1 THEN 1 ELSE 0 END) AS valid,
                        SUM(CASE WHEN is_valid=0 AND status IN ('invalid','started') THEN 1 ELSE 0 END) AS invalid
                 FROM click_sessions GROUP BY user_id) v ON v.user_id = u.id
      ORDER BY COALESCE(b.confirmed_usd,0) DESC, COALESCE(b.estimated_usd,0) DESC, u.id DESC LIMIT 200`).all();
      return json({ ok: true, users: r.results });
    }
    if (p === '/api/admin/links') {
      const r = await env.DB.prepare('SELECT l.slug,l.destination_url,l.clicks,l.valid_views,l.status,u.email FROM links l JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 200').all();
      return json({ ok: true, links: r.results });
    }
    if (p === '/api/admin/settings' && m === 'GET') {
      const r = await env.DB.prepare('SELECT key,value FROM settings ORDER BY key').all();
      return json({ ok: true, settings: r.results });
    }
    if (p === '/api/admin/settings' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      const allowed = ['steps_count','countdown_seconds','creator_share','platform_share','min_withdrawal_usd','payout_hours','support_email','hold_days','show_destination','earning_mode','maintenance_mode','signup_enabled'];
      const saved = [];
      for (const k of Object.keys(b || {})) {
        if (!allowed.includes(k)) continue;
        await env.DB.prepare('INSERT INTO settings (key,value,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=?, updated_at=?')
          .bind(k, String(b[k]), Math.floor(Date.now() / 1000), String(b[k]), Math.floor(Date.now() / 1000)).run();
        saved.push(k);
      }
      if (!saved.length) return json({ error: 'No valid setting was provided.' }, 400);
      return json({ ok: true, saved });
    }
    if (p === '/api/admin/zones' && m === 'GET') {
      const r = await env.DB.prepare('SELECT id,network,label,format,step_no,status,snippet FROM ad_zones ORDER BY step_no,id').all();
      const zones = (r.results || []).map((z) => ({
        id: z.id, network: z.network, label: z.label, format: z.format, step_no: z.step_no, status: z.status,
        has_script: /<script/i.test(z.snippet || ''),
        len: (z.snippet || '').length,
        head: String(z.snippet || '').slice(0, 45)
      }));
      return json({ ok: true, build: '2026-11-30-v100-dead', zones });
    }
    if (p === '/api/admin/zones' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      if (!b.network || !b.format || !b.snippet) return json({ error: 'network, format and snippet are required' }, 400);
      await env.DB.prepare('INSERT INTO ad_zones (network,label,format,snippet,step_no,status) VALUES (?,?,?,?,?,?)')
        .bind(b.network, b.label || 'Zone', b.format, b.snippet, Number(b.step_no) || 1, 'active').run();
      return json({ ok: true });
    }

    if (p === '/api/admin/withdrawals' && m === 'GET') {
      const r = await env.DB.prepare('SELECT w.*, u.email, u.name FROM withdrawals w JOIN users u ON u.id=w.user_id ORDER BY w.id DESC LIMIT 100').all();
      return json({ ok: true, withdrawals: r.results });
    }
    if (p === '/api/admin/withdrawals' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      const id = Number(b.id);
      const action = String(b.action || '');
      const wd = await env.DB.prepare('SELECT * FROM withdrawals WHERE id=?').bind(id).first();
      if (!wd) return json({ error: 'Not found' }, 404);
      const now = Math.floor(Date.now() / 1000);
      // PAID LOCK — paid payout ko koi change nahi kar sakta
      if (wd.status === 'paid' && action !== 'paid' && action !== 'setstatus') {
        return json({ error: 'This payout is already marked paid and cannot be changed.' }, 400);
      }
      if (action === 'approve') {
        await env.DB.prepare("UPDATE withdrawals SET status='approved', processed_at=? WHERE id=?").bind(now, id).run();
        try { await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, wd.user_id, 'withdrawal_approve', wd.amount_usd || wd.amount_inr || 0, null).run(); } catch (e) {}
        try {
          const origin = fixSiteUrl(await setting(env, 'site_url', ''), new URL(request.url).origin);
          const uu = await env.DB.prepare('SELECT email FROM users WHERE id=?').bind(wd.user_id).first();
          if (uu && uu.email) {
            const amtA = Number(wd.amount_usd !== undefined ? wd.amount_usd : wd.amount_inr) || 0;
            const j = notifyWithdrawal(env, origin, uu.email, 'approved', amtA, wd.method);
            if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(j); else await j;
          }
        } catch (e) {}
        return json({ ok: true });
      }
      if (action === 'reject') {
        await env.DB.prepare("UPDATE withdrawals SET status='rejected', processed_at=?, admin_note=? WHERE id=?").bind(now, b.note || null, id).run();
        try { await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, wd.user_id, 'withdrawal_reject', wd.amount_usd || wd.amount_inr || 0, b.note || null).run(); } catch (e) {}
        const SCr = await schemaMap(env);
        const wAmtR = wd[SCr.wdAmt] !== undefined ? Number(wd[SCr.wdAmt]) : Number(wd.amount_usd || wd.amount_inr || 0);
        let balR = 0;
        try { const b = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(wd.user_id).first(); balR = b ? Number(b.confirmed_usd || 0) : 0; } catch (e) {}
        if (!balR) { try { const u2 = await env.DB.prepare(`SELECT ${SCr.usConf} AS b FROM users WHERE id=?`).bind(wd.user_id).first(); balR = u2 ? Number(u2.b || 0) : 0; } catch (e) {} }
        const after = balR + wAmtR;
        try {
          await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${SCr.lgAmt},${SCr.lgBal},ref_table,ref_id,reason) VALUES (?,'withdrawal_release','confirmed',?,?,'withdrawals',?,'withdrawal rejected')`)
            .bind(wd.user_id, wAmtR, after, String(id)).run();
          await env.DB.prepare(`UPDATE users SET ${SCr.usConf}=? WHERE id=?`).bind(after, wd.user_id).run();
        } catch (e) { console.error('reject refund failed', e.message); }
        return json({ ok: true });
      }
      if (action === 'setstatus') {
        const target = String(b.status || '');
        if (!['pending', 'approved', 'rejected', 'paid'].includes(target)) return json({ error: 'Invalid status' }, 400);
        if (wd.status === 'paid' && target !== 'paid') return json({ error: 'This payout is already marked paid and cannot be changed.' }, 400);
        const wc = await tableCols(env, 'withdrawals');
        const lc = await tableCols(env, 'ledger');
        const uc = await tableCols(env, 'users');
        const wAmt = wc.has('amount_usd') ? 'amount_usd' : 'amount_inr';
        const lAmt = lc.has('amount_usd') ? 'amount_usd' : 'amount_inr';
        const lBal = lc.has('balance_after_usd') ? 'balance_after_usd' : 'balance_after';
        const uBal = uc.has('balance_conf_usd') ? 'balance_conf_usd' : 'balance_conf_inr';
        const amt = Number(wd[wAmt] || wd.amount_usd || wd.amount_inr || 0);
        const wasHeld = wd.status !== 'rejected';
        const willHold = target !== 'rejected';
        let bal = 0;
        try { const v = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(wd.user_id).first(); bal = v ? Number(v.confirmed_usd || 0) : 0; } catch (e) {}
        if (!bal) { const u2 = await env.DB.prepare(`SELECT ${uBal} AS b FROM users WHERE id=?`).bind(wd.user_id).first(); bal = u2 ? Number(u2.b || 0) : 0; }
        let after = bal;
        if (wasHeld && !willHold) {
          after = bal + amt;
          await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${lAmt},${lBal},ref_table,ref_id,reason) VALUES (?,'withdrawal_release','confirmed',?,?,'withdrawals',?,'status changed to ' || ?)`)
            .bind(wd.user_id, amt, after, String(id), target).run();
        } else if (!wasHeld && willHold) {
          if (bal < amt) return json({ error: `User only has $${bal.toFixed(2)} available — cannot hold $${amt.toFixed(2)} again.` }, 400);
          after = bal - amt;
          await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${lAmt},${lBal},ref_table,ref_id,reason) VALUES (?,'withdrawal_hold','confirmed',?,?,'withdrawals',?,'status changed to ' || ?)`)
            .bind(wd.user_id, -amt, after, String(id), target).run();
        }
        if (after !== bal) await env.DB.prepare(`UPDATE users SET ${uBal}=? WHERE id=?`).bind(after, wd.user_id).run();
        await env.DB.prepare('UPDATE withdrawals SET status=?, processed_at=?, admin_note=? WHERE id=?')
          .bind(target, now, b.note || null, id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, wd.user_id, 'withdrawal_' + target, amt, b.note || null).run();
        try {
          const origin2 = fixSiteUrl(await setting(env, 'site_url', ''), new URL(request.url).origin);
          const uu3 = await env.DB.prepare('SELECT email FROM users WHERE id=?').bind(wd.user_id).first();
          if (uu3 && uu3.email) {
            const j = notifyWithdrawal(env, origin2, uu3.email, target, amt, wd.method);
            if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(j); else await j;
          }
        } catch (e) {}
        return json({ ok: true });
      }
      if (action === 'paid') {
        await env.DB.prepare("UPDATE withdrawals SET status='paid', processed_at=?, txn_ref=? WHERE id=?").bind(now, b.txn_ref || null, id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, wd.user_id, 'withdrawal_paid', wd.amount_usd, b.txn_ref || null).run();
        const uu2 = await env.DB.prepare('SELECT email,name FROM users WHERE id=?').bind(wd.user_id).first();
        if (uu2) await sendMail(env, uu2.email, 'Your EliteURL payout was sent',
          `<p>Hi ${uu2.name || 'there'},</p><p>We have sent <strong>$${Number(wd.amount_usd).toFixed(2)}</strong> to your ${String(wd.method).toUpperCase()} account.</p><p>Transaction reference: <strong>${b.txn_ref || '—'}</strong></p><p>— EliteURL</p>`);
        return json({ ok: true });
      }
      return json({ error: 'Unknown action' }, 400);
    }
    if (p === '/api/admin/users' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      const id = Number(b.id);
      const u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
      if (!u) return json({ error: 'User not found' }, 404);
      if (String(u.email || '').trim().toLowerCase() === ownerEmailOf(env))
        return json({ error: 'You cannot modify the owner account' }, 400);
      const now = Math.floor(Date.now() / 1000);
      const act = String(b.action || '');

      if (act === 'suspend') {
        await env.DB.prepare("UPDATE users SET status='suspended' WHERE id=?").bind(id).run();
        await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,note) VALUES (?,?,?,?)')
          .bind(user.id, id, 'suspend', b.note || null).run();
        return json({ ok: true });
      }
      if (act === 'activate') {
        await env.DB.prepare("UPDATE users SET status='active', fraud_flag=NULL, fraud_note=NULL WHERE id=?").bind(id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action) VALUES (?,?,?)')
          .bind(user.id, id, 'activate').run();
        return json({ ok: true });
      }
      if (act === 'rate') {
        const mult = Number(b.value);
        if (!Number.isFinite(mult) || mult < 0 || mult > 10) return json({ error: 'Rate must be between 0 and 10' }, 400);
        await env.DB.prepare('UPDATE users SET rate_multiplier = ? WHERE id = ?').bind(mult, id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, id, 'rate', mult, b.note || null).run();
        return json({ ok: true, rate_multiplier: mult });
      }
      if (act === 'block') {
        await env.DB.prepare("UPDATE users SET status='suspended', fraud_flag='blocked' WHERE id=?").bind(id).run();
        await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,note) VALUES (?,?,?,?)')
          .bind(user.id, id, 'block', b.note || null).run();
        return json({ ok: true });
      }
      if (act === 'flag') {
        await env.DB.prepare('UPDATE users SET fraud_flag=?, fraud_note=? WHERE id=?')
          .bind(b.flag || 'suspicious', b.note || null, id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,note) VALUES (?,?,?,?)')
          .bind(user.id, id, 'flag', b.note || null).run();
        return json({ ok: true });
      }
      if (act === 'resetlink') {
        const tok = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
        await env.DB.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)')
          .bind(id, await sha256Hex(tok), Math.floor(Date.now() / 1000) + 3600).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,note) VALUES (?,?,?,?)')
          .bind(user.id, id, 'reset_link', null).run();
        return json({ ok: true, link: `${url.origin}/reset?token=${tok}`, expires_in: 3600 });
      }
      if (act === 'adjust') {
        const amt = Number(b.amount);
        if (!Number.isFinite(amt) || amt === 0) return json({ error: 'Enter a non-zero amount' }, 400);
        const bal = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(id).first();
        const after = (bal ? Number(bal.confirmed_usd) : 0) + amt;
        await env.DB.prepare("INSERT INTO ledger (user_id,type,bucket,amount_usd,balance_after_usd,reason) VALUES (?,'adjustment','confirmed',?,?,?)")
          .bind(id, amt, after, b.note || 'admin adjustment').run();
        await env.DB.prepare('UPDATE users SET balance_conf_usd=? WHERE id=?').bind(after, id).run();
        await env.DB.prepare('INSERT INTO admin_actions (admin_id,user_id,action,amount_usd,note) VALUES (?,?,?,?,?)')
          .bind(user.id, id, 'adjust', amt, b.note || null).run();
        return json({ ok: true, confirmed_usd: after });
      }
      return json({ error: 'Unknown action' }, 400);
    }

    if (p === '/api/admin/reset-link' && m === 'POST') {
      const b = await request.json().catch(() => ({}));
      const u = await env.DB.prepare('SELECT id,email FROM users WHERE email=?').bind(String(b.email || '').toLowerCase()).first();
      if (!u) return json({ error: 'User not found' }, 404);
      const tok = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
      await env.DB.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?,?,?)')
        .bind(u.id, await sha256Hex(tok), Math.floor(Date.now() / 1000) + 3600).run();
      return json({ ok: true, link: `${url.origin}/reset?token=${tok}` });
    }
  }

  return json({ error: 'not_found' }, 404);
}

// ---------- short link ----------
async function openShortLink(request, env, rawSlug, forceFlow) {
  const s = rawSlug.replace(/\/+$/, '');
  if (!s || s.length > 64) return html(messagePage('Link not found', 'This short link does not exist.'), 404);
  const link = await env.DB.prepare("SELECT * FROM links WHERE slug = ? AND status = 'active'").bind(s).first();
  if (!link) return html(messagePage('Link not found', 'This short link does not exist or has been disabled.'), 404);
  if (link.expires_at && link.expires_at < Math.floor(Date.now() / 1000))
    return html(messagePage('Link expired', 'This short link has expired.'), 410);
  if (link.password_hash) {
    const given = String(new URL(request.url).searchParams.get('pw') || '');
    const ok = given ? await verifyPassword(given, link.password_hash) : false;
    if (!ok) return html(passwordPage(s, !!given, link.pw_hint || ''), 200);
  }

  // advanced link -> premium landing page (no ads)
  if (Number(link.advanced) === 1 && !forceFlow) {
    return html(landingPage(link, new URL(request.url).origin));
  }

  const ip = request.headers.get('cf-connecting-ip') || '0.0.0.0';
  const ua = request.headers.get('user-agent') || '';
  const ipHash = await sha256Hex(ip + (env.IP_SALT || 'salt'));
  const uaHash = await sha256Hex(ua);

  if (await rateLimited(env, `ip:${ipHash}`, 40, 3600))
    return html(messagePage('Too many requests', 'Please try again later.'), 429);

  const steps = Math.max(1, Math.min(8, await numSetting(env, 'steps_count', 7)));
  const sid = crypto.randomUUID();
  let invalidReason = null;
  if (looksBot(ua)) invalidReason = 'bot';
  if (!invalidReason) {
    const dup = await env.DB.prepare("SELECT 1 FROM click_sessions WHERE ip_hash=? AND link_id=? AND is_valid=1 AND created_at>? LIMIT 1")
      .bind(ipHash, link.id, Math.floor(Date.now() / 1000) - 86400).first();
    if (dup) invalidReason = 'duplicate_24h';
  }
  const cf = request.cf || {};
  // country: request.cf (Cloudflare) ya header fallback
  const geoCountry = String(cf.country || request.headers.get('cf-ipcountry') || 'XX').toUpperCase().slice(0, 2);
  await env.DB.prepare(`INSERT INTO click_sessions
    (id,link_id,user_id,ip_hash,ua_hash,country,device,browser,referrer,steps_required,status,is_valid,invalid_reason,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(sid, link.id, link.user_id, ipHash, uaHash, geoCountry, deviceOf(ua), '',
      request.headers.get('referer') || '', steps, invalidReason ? 'invalid' : 'started', 0, invalidReason,
      Math.floor(Date.now() / 1000)).run();
  if (invalidReason) {
    await env.DB.prepare('INSERT INTO fraud_events (session_id,user_id,rule,severity,action) VALUES (?,?,?,?,?)')
      .bind(sid, link.user_id, invalidReason, 'medium', 'counted_invalid').run();
  }
  await env.DB.prepare('UPDATE links SET clicks=clicks+1 WHERE id=?').bind(link.id).run();
  const t = await token(env.SESSION_SECRET, sid, 1);
  return Response.redirect(`${new URL(request.url).origin}/s/${sid}/1?t=${t}`, 302);
}

// ---------- direct download (no ads) ----------
async function directGo(request, env, rawSlug) {
  const s = String(rawSlug || '').replace(/\/+$/, '');
  const link = await env.DB.prepare("SELECT * FROM links WHERE slug = ? AND status = 'active'").bind(s).first();
  if (!link) return html(messagePage('Link not found', 'This short link does not exist or has been disabled.'), 404);
  if (link.expires_at && link.expires_at < Math.floor(Date.now() / 1000))
    return html(messagePage('Link expired', 'This short link has expired.'), 410);
  if (link.password_hash) {
    const given = String(new URL(request.url).searchParams.get('pw') || '');
    const ok = given ? await verifyPassword(given, link.password_hash) : false;
    if (!ok) return html(passwordPage(s, !!given, link.pw_hint || ''), 200);
  }
  await env.DB.prepare('UPDATE links SET clicks=clicks+1 WHERE id=?').bind(link.id).run();
  return Response.redirect(link.video_url || link.destination_url, 302);
}

// ---------- step page ----------
async function stepPage(request, env, url) {
  const parts = url.pathname.split('/').filter(Boolean);
  const sid = parts[1];
  const n = parseInt(parts[2] || '1', 10);
  const t = url.searchParams.get('t') || '';
  if (!sid || !Number.isFinite(n) || n < 1 || n > 8) return html(messagePage('Invalid link', ''), 400);
  if (t !== await token(env.SESSION_SECRET, sid, n)) return html(messagePage('Invalid link', 'Security check failed.'), 403);

  const sess = await env.DB.prepare('SELECT * FROM click_sessions WHERE id=?').bind(sid).first();
  if (!sess) return html(messagePage('Session not found', ''), 404);
  // idle timeout: 3 minute tak koi step na ho to restart (created_at nahi, last activity)
  const nowTs = Math.floor(Date.now() / 1000);
  let lastAct = sess.created_at || 0;
  try {
    const le = await env.DB.prepare('SELECT MAX(created_at) AS t FROM step_events WHERE session_id=?').bind(sid).first();
    if (le && le.t && le.t > lastAct) lastAct = le.t;
  } catch (e) {}
  const idle = nowTs - lastAct;
  const timeout = Math.max(60, await numSetting(env, 'session_timeout_seconds', 600));
  if (sess.status === 'started' && idle > timeout) {
    const lk = await env.DB.prepare('SELECT slug FROM links WHERE id=?').bind(sess.link_id).first();
    if (lk) return Response.redirect(`${new URL(request.url).origin}/d/${lk.slug}`, 302);
  }
  // ads: step ke hisaab se network — extra networks (Propeller/Hilltop/Clickadu) bhi
  // per-step: 1 Monetag popunder + 1 Monetag vignette + Adsterra banner
  const POPS = BUILTIN_ADS.filter((z) => z.network === 'monetag' && z.format === 'popunder');
  const VIGS = BUILTIN_ADS.filter((z) => z.network === 'monetag' && z.format === 'vignette');
  const BANS = BUILTIN_ADS.filter((z) => z.network === 'adsterra' && z.format === 'banner');
  const adNetwork = 'monetag';
  const wantNet = 'monetag';
  let zoneRows = [];
  if (POPS.length) zoneRows.push(POPS[(n - 1) % POPS.length]);
  if (VIGS.length) zoneRows.push(VIGS[(n - 1) % VIGS.length]);
  zoneRows = zoneRows.concat(BANS);
  // DB zones (agar admin ne extra add kiye hain)
  try {
    const src = await setting(env, 'ads_source', 'builtin');
    if (src === 'db') {
      const zres = await env.DB.prepare("SELECT network,label,format,snippet,step_no FROM ad_zones WHERE step_no=? AND status='active' ORDER BY id").bind(n).all();
      const dbRows = (zres.results || []).map((z) => ({ id: 'db' + z.step_no + z.label, network: z.network, format: z.format, label: z.label, snippet: z.snippet }));
      if (dbRows.length) zoneRows = dbRows;
    }
  } catch (e) {}
  if (!zoneRows.length) zoneRows = BUILTIN_ADS.slice();
  if (!zoneRows.length) zoneRows = BUILTIN_ADS.slice();

  const zones = { results: zoneRows };
  const countdown = Math.max(3, Math.min(60, await numSetting(env, 'countdown_seconds', 15)));
  const showDest = (await setting(env, 'show_destination', '0')) === '1';
  const link = showDest ? await env.DB.prepare('SELECT destination_url FROM links WHERE id=?').bind(sess.link_id).first() : null;
  const destHost = link ? new URL(link.destination_url).hostname : null;
  const stepToken = await token(env.SESSION_SECRET, sid, n);

  const nextUrl = (n >= sess.steps_required)
    ? `/access/${sid}?t=${await token(env.SESSION_SECRET, sid, 'access')}`
    : `/s/${sid}/${n + 1}?t=${await token(env.SESSION_SECRET, sid, n + 1)}`;
  return html(renderStep({
    sid, n, total: sess.steps_required, countdown, destHost,
    zones: zones.results, stepToken, isLast: n === sess.steps_required, nextUrl,
  }));
}

async function apiStep(request, env) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await request.json().catch(() => ({}));
  const step = parseInt(b.n, 10);
  if (!b.sid || !Number.isFinite(step)) return json({ error: 'bad_request' }, 400);
  if (b.t !== await token(env.SESSION_SECRET, b.sid, step)) return json({ error: 'bad_token' }, 403);
  const sess = await env.DB.prepare('SELECT * FROM click_sessions WHERE id=?').bind(b.sid).first();
  if (!sess) return json({ error: 'no_session' }, 404);
  if (sess.status === 'invalid') return json({ error: 'invalid_session' }, 403);
  // ad blocker mila -> session invalid, koi kamai nahi
  if (b.blocked === true) {
    const SC0 = await schemaMap(env);
    await env.DB.prepare(`UPDATE click_sessions SET status='invalid', is_valid=0, invalid_reason='adblock', ${SC0.csEst}=0 WHERE id=?`).bind(b.sid).run();
    try {
      await env.DB.prepare('INSERT INTO fraud_events (session_id,user_id,rule,severity,action) VALUES (?,?,?,?,?)')
        .bind(b.sid, sess.user_id, 'adblock', 'medium', 'no_earning').run();
    } catch (e) {}
    return json({ error: 'adblock', message: 'Ad blocker detected — no earning for this view.' }, 403);
  }
  // repeat click / double tap — error nahi, seedha next do (idempotent)
  if (sess.steps_completed < step - 1) return json({ error: 'out_of_order' }, 409);
  if (sess.steps_completed >= step) {
    const o1 = new URL(request.url).origin;
    if (step >= sess.steps_required) {
      return json({ ok: true, done: true, repeat: true, next: `${o1}/access/${b.sid}?t=${await token(env.SESSION_SECRET, b.sid, 'access')}` });
    }
    return json({ ok: true, done: false, repeat: true, next: `${o1}/s/${b.sid}/${step + 1}?t=${await token(env.SESSION_SECRET, b.sid, step + 1)}` });
  }
  if (Math.floor(Date.now() / 1000) - sess.created_at > 7200) return json({ error: 'expired' }, 410);

  await env.DB.prepare('INSERT INTO step_events (session_id,step_no,ad_fired,dwell_ms,created_at) VALUES (?,?,?,?,?) ON CONFLICT(session_id,step_no) DO UPDATE SET created_at=excluded.created_at, ad_fired=1')
    .bind(b.sid, step, 1, 0, Math.floor(Date.now() / 1000)).run();
  await env.DB.prepare('UPDATE click_sessions SET steps_completed=? WHERE id=?').bind(step, b.sid).run();

  const origin = new URL(request.url).origin;
  if (step >= sess.steps_required) {
    return json({ ok: true, done: true, next: `${origin}/access/${b.sid}?t=${await token(env.SESSION_SECRET, b.sid, 'access')}` });
  }
  return json({ ok: true, done: false, next: `${origin}/s/${b.sid}/${step + 1}?t=${await token(env.SESSION_SECRET, b.sid, step + 1)}` });
}

async function accessPage(request, env, url) {
  const parts = url.pathname.split('/').filter(Boolean);
  const sid = parts[1];
  const t = url.searchParams.get('t') || '';
  if (!sid) return html(messagePage('Invalid link', ''), 400);
  if (t !== await token(env.SESSION_SECRET, sid, 'access')) return html(messagePage('Invalid link', 'Security check failed.'), 403);
  const sess = await env.DB.prepare('SELECT * FROM click_sessions WHERE id=?').bind(sid).first();
  if (!sess) return html(messagePage('Session not found', ''), 404);
  const link = await env.DB.prepare('SELECT destination_url, video_url, tool_name FROM links WHERE id=?').bind(sess.link_id).first();
  const dest = link ? link.destination_url : '';
  const videoUrl = (link && link.video_url) ? String(link.video_url) : '';
  let host = '';
  try { host = new URL(dest).hostname.replace(/^www\./, ''); } catch (e) { host = dest; }
  const goUrl = `/go/${sid}?t=${await token(env.SESSION_SECRET, sid, 'go')}`;
  const origin = new URL(request.url).origin;

  return html(`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Your link is ready — EliteURL</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f6f7fb;color:#0e1121;line-height:1.6;overflow-x:hidden}
.wrap{max-width:520px;margin:0 auto;padding:18px 16px 40px}
/* banner: poori photo dikhe, crop na ho */
.hero-wrap{margin:0 auto 16px;background:#fff;border:1px solid #e3e6ef;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px -18px rgba(16,20,48,.28)}
.hero{width:100%;height:auto;max-height:none;object-fit:contain;display:block}
.hero-fb{flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:26px 18px;
  background:linear-gradient(140deg,#3b1fd6,#7b3ff2 45%,#a855f7);color:#fff}
.fb-logo{width:52px;height:52px;border-radius:14px;background:#fff;color:#5b21d6;display:grid;place-items:center;font-weight:900;font-size:26px;margin-bottom:12px}
.fb-name{font-size:17px;font-weight:900;letter-spacing:.13em}
.fb-name span{display:block;font-size:10px;letter-spacing:.22em;opacity:.8;margin-top:3px;font-weight:700}
.fb-tag{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;opacity:.85;margin:10px 0 14px}
.fb-row{font-size:15px;line-height:1.4;max-width:280px}
.fb-pills{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:16px}
.fb-pills span{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:4px 10px;font-size:10px;font-weight:800}
.badge{display:inline-flex;align-items:center;gap:6px;background:#e6f7ef;border:1px solid #bfe9d3;color:#047857;
  font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:5px 12px;border-radius:99px;margin-bottom:14px}
h1{font-size:24px;line-height:1.25;letter-spacing:-.025em;margin:0 0 8px;text-align:center;color:#0e1121;font-weight:800}
h1 span{color:#4f46e5}
.sub{font-size:13.5px;color:#667089;text-align:center;margin:0 0 20px}
.pills{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:20px}
.pill{background:#fff;border:1px solid #e3e6ef;border-radius:10px;padding:9px 13px;font-size:11px;color:#394057;font-weight:700;box-shadow:0 1px 2px rgba(16,20,48,.05)}
.pill b{display:block;color:#4f46e5;font-size:13px;margin-bottom:1px}
.timer{display:flex;align-items:center;justify-content:center;gap:9px;font-size:13px;color:#667089;margin-bottom:14px}
.ring{width:26px;height:26px;border-radius:50%;border:3px solid #e3e6ef;border-top-color:#4f46e5;animation:sp .9s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.btn{display:block;width:100%;text-align:center;text-decoration:none;font-weight:800;font-size:16px;letter-spacing:.02em;
  padding:18px;border-radius:12px;border:0;color:#fff;background:#4f46e5;
  box-shadow:0 12px 28px -14px rgba(79,70,229,.75);cursor:pointer;font-family:inherit;transition:.15s}
.btn:active{transform:translateY(1px)}
.btn.off{background:#e8ebf4;color:#9aa1b6;box-shadow:none;pointer-events:none}
.foot{text-align:center;font-size:11px;color:#9aa1b6;margin-top:20px;line-height:1.8}
.foot a{color:#4f46e5;text-decoration:none;font-weight:600}
@media(prefers-color-scheme:dark){body{background:#f6f7fb;color:#0e1121}}
</style></head><body></style></head><body>
<div class="wrap">
  <div class="hero-wrap">
    <img class="hero" id="heroimg" src="data:image/jpeg;base64,${BANNER_B64}" alt="EliteURL Shortener" loading="eager" onerror="document.getElementById('heroimg').style.display='none';document.getElementById('herofb').style.display='flex';">
    <div class="hero-fb" id="herofb" style="display:none">
      <div class="fb-logo">E</div>
      <div class="fb-name">ELITEURL <span>Shortener</span></div>
      <div class="fb-tag">Shorten links · Earn money</div>
      <div class="fb-row"><b>Shorten Links.</b> Get paid for every view.</div>
      <div class="fb-pills"><span>95%+ share</span><span>$5 min</span><span>12h payout</span><span>UPI</span></div>
    </div>
  </div>
  <div style="text-align:center"><span class="badge">✓ Verified &amp; Trusted</span></div>
  <h1>Your link is <span>ready</span></h1>
  <p class="sub">EliteURL Shortener — high CPM, instant payouts, trusted by creators.</p>

  <div class="pills">
    <div class="pill"><b>$0</b>Withdrawal fee</div>
    <div class="pill"><b>$5</b>Min payout</div>
    <div class="pill"><b>12h</b>Payout time</div>
  </div>

  <div class="timer" id="tm"><span class="ring"></span> Preparing your link — <b id="sec">5</b>s</div>
  <a class="btn off" id="go" href="${goUrl}">Access Link</a>

  <div class="foot">
    <a href="${origin}/register">Create your own links</a> · <a href="${origin}/earn">Earn with EliteURL</a>
    <div style="margin-top:6px">© 2026 EliteURL</div>
  </div>
</div>
<script>
(function(){
  var left = 5, btn = document.getElementById('go'), sec = document.getElementById('sec'), tm = document.getElementById('tm');
  var t = setInterval(function(){
    left--;
    if (sec) sec.textContent = left > 0 ? left : 0;
    if (left <= 0) {
      clearInterval(t);
      if (tm) tm.style.display = 'none';
      btn.className = 'btn';
      btn.textContent = 'Access Link →';
    }
  }, 1000);
})();
</script></body></html>`);
}

async function go(request, env, url) {
  const sid = url.pathname.split('/').filter(Boolean)[1];
  const t = url.searchParams.get('t') || '';
  if (!sid) return html(messagePage('Invalid link', ''), 400);
  if (t !== await token(env.SESSION_SECRET, sid, 'go')) return html(messagePage('Invalid link', ''), 403);
  const sess = await env.DB.prepare('SELECT * FROM click_sessions WHERE id=?').bind(sid).first();
  if (!sess) return html(messagePage('Session not found', ''), 404);
  const link = await env.DB.prepare('SELECT * FROM links WHERE id=?').bind(sess.link_id).first();
  if (!link) return html(messagePage('Link not found', ''), 404);

  if (sess.status === 'started' && sess.steps_completed >= sess.steps_required) {
    const now = Math.floor(Date.now() / 1000);
    const valid = sess.invalid_reason === null;
    const ownerStatus = await env.DB.prepare('SELECT status FROM users WHERE id = ?').bind(link.user_id).first();
    const ownerActive = !ownerStatus || ownerStatus.status === 'active';
    let zoneCount = 0;
    try { const zoneRow = await env.DB.prepare("SELECT COUNT(*) AS c FROM ad_zones WHERE status='active'").first(); zoneCount = zoneRow ? Number(zoneRow.c || 0) : 0; } catch (e) {}
    // builtin ads bhi gine jate hain — warna koi earning credit nahi hoti
    const builtinCount = (typeof BUILTIN_ADS !== 'undefined' && Array.isArray(BUILTIN_ADS)) ? BUILTIN_ADS.length : 0;
    const adsLive = (zoneCount + builtinCount) > 0;
    if (valid && adsLive && ownerActive) {
      const share = await numSetting(env, 'creator_share', 0.95);
      const mult0 = 1;
      const rc = await env.DB.prepare('SELECT cpm_usd FROM rate_card WHERE country_code=? AND device=? LIMIT 1')
        .bind(sess.country || 'ALL', 'all').first()
        || await env.DB.prepare("SELECT cpm_usd FROM rate_card WHERE country_code='ALL' LIMIT 1").first();
      // earning seedha USD mein: (CPM / 1000) * creator share
      // referrer commission (uske traffic ki kamai ka %)
      let refDeduct = 0;
      try {
        const ownerInfo = await env.DB.prepare('SELECT referred_by FROM users WHERE id = ?').bind(link.user_id).first();
        if (ownerInfo && ownerInfo.referred_by) {
          const rate = await numSetting(env, 'referral_commission', 0.10);
          const comm = ((rc ? rc.cpm_usd : 1.5) / 1000) * share * mult0 * rate;
          // commission creator ki kamai se kati jaati hai — platform loss nahi karta
          refDeduct = comm;
          if (comm > 0) {
            const rb = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id = ?').bind(ownerInfo.referred_by).first();
            const rafter = (rb ? Number(rb.confirmed_usd) : 0) + comm;
            await env.DB.prepare("INSERT INTO ledger (user_id,type,bucket,amount_usd,balance_after_usd,ref_table,ref_id,reason) VALUES (?,'referral','confirmed',?,?,?,?,?)")
              .bind(ownerInfo.referred_by, comm, rafter, 'click_sessions', sid, 'referral commission').run();
            await env.DB.prepare('UPDATE users SET balance_conf_usd = ? WHERE id = ?').bind(rafter, ownerInfo.referred_by).run();
            await env.DB.prepare("UPDATE referrals SET status='qualified', reward_usd = COALESCE(reward_usd,0) + ? WHERE referred_user_id = ?")
              .bind(comm, link.user_id).run();
          }
        }
      } catch (e) { console.error('ref commission failed', e); }
      const ownerRow = await env.DB.prepare('SELECT rate_multiplier FROM users WHERE id = ?').bind(link.user_id).first();
      const mult = ownerRow && Number.isFinite(ownerRow.rate_multiplier) ? ownerRow.rate_multiplier : 1;
      let earn = ((rc ? rc.cpm_usd : 1.5) / 1000) * share * mult;
      // referrer ka hissa creator ki kamai se minus (total payout kabhi revenue se zyada nahi)
      if (refDeduct > 0) earn = Math.max(0, earn - refDeduct);
      // daily cap per user
      try {
        const cap = await numSetting(env, 'daily_earning_cap_usd', 0);
        if (cap > 0) {
          const today = await env.DB.prepare("SELECT COALESCE(SUM(amount_usd),0) AS s FROM ledger WHERE user_id=? AND type='earning' AND created_at >= ?")
            .bind(link.user_id, Math.floor(Date.now() / 1000) - 86400).first();
          const used = today ? Number(today.s) : 0;
          if (used >= cap) earn = 0;
          else if (used + earn > cap) earn = cap - used;
        }
      } catch (e) {}
      const SC = await schemaMap(env);
      await env.DB.prepare(`UPDATE click_sessions SET status='completed', is_valid=1, ${SC.csEst}=?, completed_at=? WHERE id=?`)
        .bind(earn, now, sid).run();
      await env.DB.prepare('UPDATE links SET valid_views=valid_views+1 WHERE id=?').bind(link.id).run();
      try {
        await env.DB.prepare(`INSERT INTO link_daily_stats (link_id,day,clicks,valid_views,invalid_views,${SC.dsEarn})
          VALUES (?,date('now'),0,1,0,?) ON CONFLICT(link_id,day) DO UPDATE SET valid_views=valid_views+1, ${SC.dsEarn}=${SC.dsEarn}+?`)
          .bind(link.id, earn, earn).run();
      } catch (e) {}
      let after = 0;
      // auto_confirm_days = 0 -> seedha confirmed (turant withdrawal)
      const acd = await numSetting(env, 'auto_confirm_days', -1);
      const instant = (acd === 0);                 // 0 = instant, -1 = nightly, N = N din
      const bucket = instant ? 'confirmed' : 'estimated';
      const balCol = instant ? 'confirmed_usd' : 'estimated_usd';
      try { const bal = await env.DB.prepare('SELECT * FROM v_user_balances WHERE user_id=?').bind(sess.user_id).first(); after = (bal ? Number(bal[balCol] || 0) : 0) + earn; } catch (e) { after = earn; }
      try {
        await env.DB.prepare(`INSERT INTO ledger (user_id,type,bucket,${SC.lgAmt},${SC.lgBal},ref_table,ref_id,reason) VALUES (?,'earning',?,?,?,'click_sessions',?,'valid view')`)
          .bind(sess.user_id, bucket, earn, after, sid).run();
      } catch (e) {}
      try { await env.DB.prepare(`UPDATE users SET ${instant ? SC.usConf : SC.usEst}=? WHERE id=?`).bind(after, sess.user_id).run(); } catch (e) {}
    } else if (valid && (!adsLive || !ownerActive)) {
      // view valid hai par koi ad serve nahi hua -> koi earning nahi
      const SC2 = await schemaMap(env);
      await env.DB.prepare(`UPDATE click_sessions SET status='completed', is_valid=1, ${SC2.csEst}=0, completed_at=? WHERE id=?`).bind(now, sid).run();
      await env.DB.prepare('UPDATE links SET valid_views=valid_views+1 WHERE id=?').bind(link.id).run();
    } else {
      await env.DB.prepare("UPDATE click_sessions SET status='invalid', completed_at=? WHERE id=?").bind(now, sid).run();
      await env.DB.prepare('UPDATE links SET invalid_views=invalid_views+1 WHERE id=?').bind(link.id).run();
    }
  }
  // geo / device targeting
  let finalUrl = link.destination_url;
  try {
    const geo = parseRules(link.geo_rules);
    const dev = parseRules(link.device_rules);
    const ua = (request.headers.get('user-agent') || '').toLowerCase();
    const deviceKey = /iphone|ipad|ipod/.test(ua) ? 'IOS' : /android/.test(ua) ? 'ANDROID' : /mobile/.test(ua) ? 'MOBILE' : 'DESKTOP';
    const pick = pickTarget(dev, null, deviceKey) || pickTarget(geo, String(sess.country || '').toUpperCase(), deviceKey);
    if (pick && validUrl(pick)) finalUrl = pick;
  } catch (e) {}
  return Response.redirect(finalUrl, 302);
}

// ---------- step page render ----------
const STEP_CONTENT = [
  { h: 'What happens when you open a short link',
    b: `<p>A short link is a redirect. When you tap <strong>an EliteURL link</strong>, our server looks up the code, checks that the link is active and safe, then sends you to the original address.</p>
        <p>The sponsored blocks on this page are what pay for the service — they are how the person who created the link earns, and how EliteURL stays free for everyone.</p>
        <div class="cards"><div class="mini"><b>Safe by default</b><p>Destinations are screened before a link is created.</p></div>
        <div class="mini"><b>No sign-up needed</b><p>You never need an account to reach a destination.</p></div>
        <div class="mini"><b>No personal data</b><p>We never ask for a password or card number.</p></div></div>` },
  { h: 'How to stay safe with shortened links',
    b: `<ul><li><strong>Check the destination domain</strong> before you continue.</li>
        <li><strong>Never enter a password</strong> on a page reached through a short link.</li>
        <li><strong>Ignore “download ready” buttons</strong> that are really ads.</li>
        <li><strong>Close pop-ups</strong> using the small ✕, not the big colourful button.</li>
        <li><strong>Report suspicious links</strong> to our abuse address.</li></ul>
        <div class="callout"><strong>Good to know:</strong> a view only counts when a real person completes the steps. Automated traffic, VPNs and duplicate visits are filtered out, so honest creators are never penalised.</div>` },
  { h: 'Why advertising funds free link shortening',
    b: `<p>Hosting, fraud detection and payment processing all cost money. Instead of charging creators a subscription, EliteURL shows a small number of sponsored placements per page.</p>
        <p>That is the entire business model: advertisers pay for attention, creators keep almost all of what their links earn, and visitors pay nothing.</p>
        <p>We cap the number of placements per step so the page stays usable, and every sponsored block is clearly labelled.</p>` },
  { h: 'How creators earn on EliteURL',
    b: `<p>Creators keep almost all of the advertising revenue their links generate. A small share covers servers, fraud checks and payment processing.</p>
        <ul><li><strong>Minimum payout:</strong> $5</li><li><strong>Methods:</strong> PayPal, UPI and direct bank transfer</li>
        <li><strong>Processing:</strong> reviewed and sent within 12 hours</li></ul>
        <p>Earnings appear as <em>estimated</em> during the day, then move to <em>confirmed</em> automatically every night at 12:00 AM IST. Once confirmed, you can withdraw.</p>` },
  { h: 'Why we built this in India',
    b: `<p>India has one of the largest creator economies in the world, but most link monetisation platforms pay out through PayPal or crypto only — both awkward for a creator in Jaipur or Patna.</p>
        <p>EliteURL was built around UPI first. Earnings are denominated in US dollars because advertising is bought globally, and conversion happens at withdrawal.</p>
        <p>Every rupee and dollar that moves through the platform is written to an append-only ledger that can never be edited or deleted.</p>` },
  { h: 'Understanding your link statistics',
    b: `<p>Your dashboard shows four numbers: total clicks, valid views, invalid views and estimated earnings. They are not the same thing.</p>
        <ul><li><strong>Clicks</strong> — every time someone opened your link.</li>
        <li><strong>Valid views</strong> — clicks that passed the fraud checks and completed the steps.</li>
        <li><strong>Invalid views</strong> — bots, VPNs, duplicates and self-clicks.</li></ul>
        <p>Only valid views earn. Showing all four honestly is more useful than hiding the ones that do not pay.</p>` },
  { h: 'Payouts, taxes and records',
    b: `<p>Withdrawals are reviewed manually so every payment can be traced. Each payout carries a transaction reference you can verify with your bank or UPI app.</p>
        <p>Keep your own record of earnings for tax purposes. Depending on your income and jurisdiction, creator earnings may be taxable — speak to a chartered accountant.</p>
        <div class="callout"><strong>Note:</strong> EliteURL does not guarantee any level of income. What you earn depends entirely on your traffic and its geography.</div>` },
];

function renderStep({ sid, n, total, countdown, destHost, zones, stepToken, isLast, nextUrl }) {
  const VISIBLE = ['banner', 'inpage', 'native'];
  const inline = zones.filter((z) => z.network !== 'house');
  const house = zones.filter((z) => z.network === 'house');
  const sorted = inline.slice().sort((a, b) => (VISIBLE.includes(a.format) ? 0 : 1) - (VISIBLE.includes(b.format) ? 0 : 1));
  const pool = sorted.length ? sorted : house;
  const counts = {};
  // format groups — har network ke apne naam hote hain
  const POP_GROUP = ['popunder', 'socialbar', 'onclick', 'push', 'popup'];
  const BAN_GROUP = ['banner', 'native', 'inpage', 'display'];
  const VIG_GROUP = ['vignette', 'interstitial'];
  const inGroup = (fmt, group) => group.indexOf(String(fmt || '').toLowerCase()) !== -1;
  const CAPS = { banner: 6, native: 6, inpage: 6, interstitial: 6, display: 6, vignette: 6, popunder: 1, socialbar: 1, onclick: 1, push: 1, popup: 1 };
  const pick = (group) => {
    const cands = pool.filter((z) => inGroup(z.format, group));
    for (const c of cands) {
      const cap = c.cap || CAPS[String(c.format || '').toLowerCase()] || 1;
      if ((counts[c.id] || 0) < cap) return c;
    }
    return null;
  };
  const adSlot = (group) => {
    const z = pick(group);
    if (!z) return '';
    counts[z.id] = (counts[z.id] || 0) + 1;
    const small = inGroup(z.format, POP_GROUP);
    return `<div class="ad${small ? ' small' : ''}"><span class="adlabel">@d</span>${z.snippet}</div>`;
  };
  const vigZ = pool.find((z) => inGroup(z.format, VIG_GROUP));
  // vignette script seedha render hota hai (koi wrapper nahi — network aisa hi expect karta hai)
  const VIG = vigZ ? vigZ.snippet : '';
  const B1 = adSlot(BAN_GROUP), B2 = adSlot(BAN_GROUP);
  const P1 = adSlot(POP_GROUP), P2 = adSlot(POP_GROUP);
  const B3 = adSlot(BAN_GROUP), B4 = adSlot(BAN_GROUP);
  const P3 = adSlot(POP_GROUP), P4 = adSlot(POP_GROUP);
  const S1 = adSlot(BAN_GROUP), S2 = adSlot(BAN_GROUP);

  const maskAd = (s) => String(s)
    .replace(/\bAds\b/g, '@ds').replace(/\bads\b/g, '@ds')
    .replace(/\bAd\b/g, '@d').replace(/\bad\b/g, '@d')
    .replace(/\badvertising\b/g, '@dvertising')
    .replace(/\badvertisers\b/g, '@dvertisers')
    .replace(/\badvertiser\b/g, '@dvertiser');
  const c1 = { h: maskAd(STEP_CONTENT[(n - 1) % STEP_CONTENT.length].h), b: maskAd(STEP_CONTENT[(n - 1) % STEP_CONTENT.length].b) };
  const c2 = { h: maskAd(STEP_CONTENT[n % STEP_CONTENT.length].h), b: maskAd(STEP_CONTENT[n % STEP_CONTENT.length].b) };
  const c3 = { h: maskAd(STEP_CONTENT[(n + 1) % STEP_CONTENT.length].h), b: maskAd(STEP_CONTENT[(n + 1) % STEP_CONTENT.length].b) };

  const LABELS = ['Continue', 'Next', 'Continue to link', 'Verify and continue', 'Next step', 'Open my link', 'Get my link'];
  const label = LABELS[(n - 1) % LABELS.length];
  const nextLabel = ['Next', 'Continue', 'Go on', 'Next step'][(n - 1) % 4];
  const ACCENTS = ['#3b3ff2', '#7b5cff', '#0ea5e9', '#16a34a', '#f59e0b', '#ec4899', '#8b5cf6'];
  const accent = ACCENTS[(n - 1) % ACCENTS.length];

  let dots = '';
  for (let i = 1; i <= total; i++) dots += `<i class="${i <= n ? 'on' : ''}"></i>`;

  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Please wait — EliteURL</title>
<style>
:root{--ink:#0b0d1a;--body:#3f4459;--muted:#5b6076;--accent:${accent};--green:#16a34a;--line:#e8eaf3;--soft:#f7f8fc}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#fff;color:var(--ink);line-height:1.65;overflow-x:hidden}
.ad{display:block;width:100%;background:#f4f5fa;position:relative;padding:10px 0;text-align:center;min-height:0}
.ad svg,.ad img{display:block;max-width:100%;height:auto;margin:0 auto}
.ad iframe{display:block;border:0;max-width:100%;margin:0 auto}
.adlabel{position:absolute;top:4px;left:6px;font-size:8px;letter-spacing:.16em;text-transform:uppercase;color:#98a0b8;font-weight:800;background:rgba(255,255,255,.92);padding:2px 5px;border-radius:3px;pointer-events:none;z-index:2}
.ad.small{height:0;padding:0;margin:0;overflow:hidden;background:transparent;border:0}
.line{padding:20px 16px;text-align:center;font-size:16px;line-height:1.55;font-weight:800;background:#fff;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.line small{display:block;font-size:12.5px;font-weight:600;color:var(--muted);margin-top:5px}
.nextwrap{padding:16px;text-align:center;background:#fff;border-bottom:1px solid var(--line)}
.nextwrap.hide{display:none}
.nextbtn{display:inline-flex;align-items:center;gap:8px;padding:15px 34px;border-radius:12px;border:0;font-family:inherit;font-size:15px;font-weight:800;color:#fff;background:linear-gradient(100deg,var(--accent),#7b5cff);cursor:pointer;box-shadow:0 14px 30px -16px var(--accent)}
.nextbtn:active{transform:scale(.97)}
.wrap{max-width:720px;margin:0 auto;padding:0 18px}
.sec{padding:24px 0 8px}
.sec h2{font-size:20px;letter-spacing:-.025em;margin:0 0 10px;font-weight:800}
.sec p{font-size:14.5px;color:var(--body);margin:0 0 13px}
.sec ul{padding-left:20px;margin:0 0 13px}
.sec li{font-size:14.5px;color:var(--body);margin-bottom:7px}
.callout{background:var(--soft);border-left:3px solid var(--accent);border-radius:0 12px 12px 0;padding:13px 15px;margin:16px 0;font-size:14px;color:var(--body)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:11px;margin:16px 0}
.mini{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px}
.mini b{display:block;font-size:13px;margin-bottom:4px}
.mini p{margin:0;font-size:12px;color:var(--muted);line-height:1.5}
.bottom{padding:22px 18px 30px;text-align:center;background:#fff;border-top:1px solid var(--line);position:relative;z-index:2147482000;isolation:isolate}
.bottom .stat{font-size:12.5px;color:var(--muted);margin-bottom:12px}
.spinrow{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12.5px;color:var(--muted);margin-bottom:14px}
.spin{width:13px;height:13px;border:2px solid #dfe3ee;border-top-color:var(--accent);border-radius:50%;animation:sp .8s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.bigbtn{position:relative;z-index:2147482001;display:block;width:100%;max-width:400px;margin:0 auto;padding:19px 22px;font-size:17px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;border:0;border-radius:10px;background:#e3e7f2;color:#9aa0b8;cursor:not-allowed;font-family:inherit;transition:.2s}
.bigbtn.on{background:var(--green);color:#fff;cursor:pointer;box-shadow:0 12px 26px -14px rgba(22,163,74,.95)}
.foot{padding:15px;text-align:center;font-size:11px;color:#9aa0b8;border-top:1px solid var(--line);line-height:1.6}
.foot a{color:#9aa0b8;text-decoration:none;margin:0 7px}
.dots{display:flex;justify-content:center;gap:6px;margin-bottom:7px}
.dots i{width:6px;height:6px;border-radius:50%;background:#d9dcea;display:block;transition:.2s}
.dots i.on{background:var(--accent)}
.blocked{display:none;position:fixed;inset:0;z-index:99999;background:rgba(11,13,26,.97);color:#fff;align-items:center;justify-content:center;padding:26px;text-align:center;flex-direction:column}
.blocked.show{display:flex}
.blocked .ic{width:76px;height:76px;border-radius:50%;background:rgba(220,38,38,.15);border:2px solid #dc2626;display:grid;place-items:center;margin-bottom:18px}
.blocked .ic svg{width:36px;height:36px;fill:#dc2626}
.blocked h2{font-size:21px;margin:0 0 10px;color:#fecaca}
.blocked p{font-size:13.5px;color:#c7cbe4;margin:0 0 8px;max-width:340px;line-height:1.6}
.blocked .steps{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:14px 16px;margin-top:14px;text-align:left;font-size:12.5px;color:#c7cbe4;line-height:1.8;max-width:340px}
.blocked b{color:#fff}
</style></head><body>
<script>
/* ad-hijack guard: Next/Continue par koi ad ya redirect nahi.
   Button ka apna kaam yahin se chalta hai (ad ki listener block ho jati hai). */
(function(){
  var IDS = { go:1, nextbtn:1 };
  function btnOf(e){
    var t = e.target;
    if (!t) return null;
    if (IDS[t.id]) return t;
    if (t.closest) return t.closest('#go') || t.closest('#nextbtn');
    return null;
  }
  function fire(b){
    if (!b || typeof b.__act !== 'function') return;
    if (b.__lock) return;
    b.__lock = true;
    setTimeout(function(){ b.__lock = false; }, 150);
    try { b.__act(); } catch (err) {}
  }
  // window par capture — ad scripts se PEHLE chalta hai (document se bhi pehle)
  ['pointerdown','touchstart','mousedown','pointerup','mouseup','touchend','click','auxclick','contextmenu','keydown'].forEach(function(ev){
    window.addEventListener(ev, function(e){
      var b = btnOf(e);
      if (!b) return;
      if (ev === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      try { e.stopImmediatePropagation(); } catch (x) {}
      try { e.stopPropagation(); } catch (x) {}
      try { e.preventDefault(); } catch (x) {}
      if (ev === 'pointerdown' || ev === 'touchstart' || ev === 'click' || ev === 'keydown') fire(b);
    }, true);
  });
  // extra safety: button par koi bhi ad listener chipke to hata do
  function scrub(){
    ['go','nextbtn'].forEach(function(id){
      var b = document.getElementById(id);
      if (!b) return;
      b.onclick = null;
      try { b.setAttribute('onclick','return false'); } catch (x) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scrub);
  else scrub();
  setTimeout(scrub, 1200);
  setTimeout(scrub, 3000);
})();
</script>

${B1}
${B2}
${P1}
${VIG}

<div class="line" id="adline">
  Click the @d above 👆 and wait ${countdown} seconds
  <small>The button appears automatically</small>
</div>

<div class="nextwrap hide" id="nextwrap">
  <button class="nextbtn" id="nextbtn">${nextLabel} ↓</button>
</div>

${B3}
${B4}

<div class="wrap"><div class="sec"><h2>${c1.h}</h2>${c1.b}</div></div>

<div class="wrap"><div class="sec"><h2>${c2.h}</h2>${c2.b}</div></div>

<div class="wrap"><div class="sec"><h2>${c3.h}</h2>${c3.b}</div></div>

<div class="bottom" id="bottom">
  ${S1}
  ${S2}
  <div class="stat">Step ${n} of ${total} — scroll down to continue</div>
  <div class="spinrow" id="spinrow"><span class="spin"></span> Preparing your link</div>
  <button class="bigbtn" id="go" data-next="${nextUrl || ''}">Please wait…</button>
  <div id="taphint" style="display:none;margin-top:12px;font-size:11.5px;color:#8b90a6;line-height:1.5">
    A new tab may have opened. Close it and tap the button again.
  </div>
</div>

<div class="foot">
  <div class="dots">${dots}</div>
  <a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/help">Help</a>
  <div style="margin-top:6px">© 2026 EliteURL</div>
</div>

<div class="blocked" id="blocked">
  <div class="ic"><svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg></div>
  <h2>Please disable your @d blocker</h2>
  <p>This page is supported by @ds. @ds could not load, so we cannot verify this visit.</p>
  <div class="steps">
    <b>To continue, please:</b><br>
    1. Turn off your @d blocker or @d-blocking browser<br>
    2. Disable any VPN, proxy or private DNS<br>
    3. Use a real browser (Chrome, Safari, Edge)<br>
    4. Reload this page
  </div>
  <p style="margin-top:14px;font-size:12px;opacity:.7">No earning is counted for this visit.</p>
</div>

<script>
(function(){
  // ads asli mein render hue ya nahi — isse pata chalta hai blocker hai ya nahi
  function adsRendered(){
    var slots = document.querySelectorAll('.ad');
    for (var i = 0; i < slots.length; i++) {
      var el = slots[i];
      var kids = el.querySelectorAll('iframe, img, ins, video, canvas, div[style*="width"]');
      for (var j = 0; j < kids.length; j++) {
        var k = kids[j];
        if (k.offsetWidth > 20 && k.offsetHeight > 20) return true;
      }
      if (el.offsetHeight > 100) return true;
      if (el.querySelector('script') && el.offsetHeight > 60) return true;
    }
    return false;
  }
  var btn = document.getElementById('go'),
      nextWrap = document.getElementById('nextwrap'),
      nextBtn = document.getElementById('nextbtn'),
      adline = document.getElementById('adline'),
      blockedEl = document.getElementById('blocked'),
      bottomEl = document.getElementById('bottom'),
      left = ${countdown}, timer = null, ready = false;

  var blockedShown = false;
  function showBlocked(){
    if (blockedShown) return;
    blockedShown = true;
    blockedEl.classList.add('show');
    btn.textContent = '@ds blocked';
    btn.className = 'bigbtn';
    nextWrap.classList.add('hide');
    adline.classList.add('hide');
    if (timer) clearInterval(timer);
    fetch('/api/step', { method:'POST', headers:{'content-type':'application/json'},
      body: JSON.stringify({ sid:${JSON.stringify(sid)}, n:${n}, t:${JSON.stringify(stepToken)}, blocked:true }) }).catch(function(){});
  }

  function arm(){
    if (timer) return;
    timer = setInterval(function(){
      left--;
      if (left <= 0) {
        clearInterval(timer);
        // 15 second poore -> pehle check karo ads aaye ya nahi
        setTimeout(function(){
          if (!adsRendered()) { showBlocked(); return; }
          // ads theek hain -> sirf Next dikhao (Continue Next ke baad)
          adline.classList.add('hide');
          nextWrap.classList.remove('hide');
        }, 1800);
      }
    }, 1000);
  }

  if ('IntersectionObserver' in window && bottomEl) {
    var io = new IntersectionObserver(function(en){
      en.forEach(function(x){ if (x.isIntersecting) { io.disconnect(); arm(); } });
    }, { threshold: 0.2 });
    io.observe(bottomEl);
    setTimeout(arm, 4000);
  } else { arm(); }

  // ad network click hijack karta hai — isliye touch/pointer par hi scroll kar dete hain
  var scrolled = false;
  function doScroll(ev){
    if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} }
    if (ev) { try { ev.stopPropagation(); } catch (e) {} }
    if (scrolled) return;
    scrolled = true;
    nextWrap.classList.add('hide');
    try { if (bottomEl) bottomEl.scrollIntoView({ behavior:'smooth', block:'center' }); } catch (e) {}
    setTimeout(function(){
      ready = true;
      btn.className = 'bigbtn on';
      btn.textContent = ${JSON.stringify(label)};
      var sp2 = document.getElementById('spinrow');
      if (sp2) sp2.style.display = 'none';
      var th2 = document.getElementById('taphint');
      if (th2) th2.style.display = 'block';
    }, 700);
  }
  nextBtn.__act = function(){ doScroll(); };
  nextBtn.addEventListener('pointerdown', doScroll, { passive:false });
  nextBtn.addEventListener('touchstart', doScroll, { passive:false });
  nextBtn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); doScroll(e); });
  nextBtn.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); doScroll(e); } });

  var busy = false;
  var NEXT = btn.getAttribute('data-next') || '';
  function goNext(){
    if (!ready || busy) return;
    busy = true;
    if (!adsRendered()) { busy = false; showBlocked(); return; }
    btn.textContent = 'Loading…';
    var p = fetch('/api/step', { method:'POST', headers:{'content-type':'application/json'},
      body: JSON.stringify({ sid:${JSON.stringify(sid)}, n:${n}, t:${JSON.stringify(stepToken)} }) })
      .then(function(r){ return r.json(); })
      .catch(function(){ return null; });
    // 2.5s ke andar jawab na aaye to bhi aage badho
    var timer = new Promise(function(res){ setTimeout(function(){ res(null); }, 2500); });
    Promise.race([p, timer]).then(function(d){
      var target = (d && d.next) ? d.next : NEXT;
      if (target) {
        try { location.href = target; } catch (e) {}
        // agar 900ms tak navigate na hua (ad ne roka) to dobara force
        setTimeout(function(){ try { if (location.href.indexOf('/access/') === -1 && location.href !== target) location.replace(target); } catch (e) {} }, 900);
        return;
      }
      busy = false;
      btn.textContent = ${JSON.stringify(label)};
    });
  }
  btn.__act = function(){ goNext(); };
  btn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); goNext(); });
  btn.addEventListener('pointerup', function(e){ e.stopPropagation(); goNext(); }, { passive:true });
  btn.addEventListener('touchend', function(e){ e.preventDefault(); e.stopPropagation(); goNext(); }, { passive:false });
})();
</script></body></html>`;
}

function landingPage(link, origin) {
  const tool = escHtml(link.tool_name || 'Your file');
  const creator = escHtml(link.creator_name || '');
  const initial = escHtml(((link.creator_name || 'E').trim().charAt(0) || 'E').toUpperCase());
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#070b16">
<title>${tool} — EliteURL</title>
<style>
:root{color-scheme:dark;--bg:#070b16;--surface:#0f1424;--line:rgba(255,255,255,.09);--gline:rgba(240,190,80,.35);--txt:#f5f6fb;--mut:#98a0bd;--gold1:#ffe08a;--gold2:#f0b429;--gold3:#b9800d;--green:#4ade80}
html{scroll-padding-top:env(safe-area-inset-top,0px);background:var(--bg)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:radial-gradient(90% 50% at 50% 0%,#14204a,#0a1020 55%,#070b16);color:var(--txt);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;overflow-x:hidden;min-height:100vh;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
.fx{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.glow{position:absolute;border-radius:50%;filter:blur(90px);animation:drift 12s ease-in-out infinite}
.g1{width:280px;height:280px;background:rgba(240,180,41,.22);top:60px;left:-100px}
.g2{width:260px;height:260px;background:rgba(70,90,220,.28);top:380px;right:-110px;animation-delay:-6s}
@keyframes drift{50%{transform:translate(36px,30px) scale(1.12)}}
.fx b{position:absolute;bottom:-10px;width:3px;height:3px;border-radius:50%;background:var(--gold1);opacity:0;animation:up linear infinite}
@keyframes up{0%{transform:translateY(0);opacity:0}15%{opacity:.8}100%{transform:translateY(-105vh);opacity:0}}
.wrap{position:relative;z-index:1;max-width:430px;margin:0 auto;padding:14px 16px 32px}
.rise{opacity:0;transform:translateY(18px);animation:rise .7s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes rise{to{opacity:1;transform:none}}
.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
.brand{display:flex;align-items:center;gap:8px;font-weight:900;font-size:16px;letter-spacing:-.02em}
.brand i{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,var(--gold1),var(--gold2) 60%,var(--gold3));display:grid;place-items:center;color:#2a1c00;font-style:normal;font-size:13px;box-shadow:0 8px 20px -8px var(--gold2)}
.pill{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:800;letter-spacing:.04em;color:var(--green);background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.28);padding:6px 11px;border-radius:99px}
.pill b{width:7px;height:7px;border-radius:50%;background:var(--green);animation:ping 1.6s infinite}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(74,222,128,.6)}100%{box-shadow:0 0 0 9px rgba(74,222,128,0)}}
.card{position:relative;background:linear-gradient(180deg,#141a30,#0e1324);border:1px solid var(--line);border-radius:28px;padding:32px 18px 20px;text-align:center;box-shadow:0 40px 70px -40px rgba(0,0,0,.9),0 0 0 1px rgba(240,180,41,.06);overflow:hidden}
.card::before{content:"";position:absolute;left:12%;right:12%;top:0;height:2px;background:linear-gradient(90deg,transparent,var(--gold1),transparent);animation:glint 3.5s ease-in-out infinite}
@keyframes glint{50%{opacity:.35}}
.ico{position:relative;width:100px;height:100px;margin:0 auto 18px;display:grid;place-items:center}
.ring{position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--gold1),var(--gold3),var(--gold1),var(--gold2),var(--gold1));animation:spin 6s linear infinite}
.ring::after{content:"";position:absolute;inset:3px;border-radius:50%;background:#10162b}
.aura{position:absolute;inset:-12px;border-radius:50%;background:radial-gradient(circle,rgba(240,180,41,.35),transparent 68%);animation:breathe 3s ease-in-out infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes breathe{50%{transform:scale(1.15);opacity:.7}}
.ico svg{position:relative;z-index:2;width:40px;height:40px;fill:url(#gg);animation:bob 2.2s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(5px)}}
h1{margin:0 0 10px;font-size:25px;font-weight:900;letter-spacing:-.035em;word-break:break-word}
.by{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--mut);background:rgba(255,255,255,.05);border:1px solid var(--line);padding:5px 13px 5px 6px;border-radius:99px;margin-bottom:20px}
.by u{width:19px;height:19px;border-radius:50%;background:linear-gradient(135deg,var(--gold1),var(--gold2));display:grid;place-items:center;color:#2a1c00;font-size:9.5px;font-weight:900;text-decoration:none}
.by b{color:var(--gold1)}
.btn{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:9px;width:100%;padding:16px;border-radius:15px;font-size:15.5px;font-weight:800;text-decoration:none;font-family:inherit;margin-bottom:11px;transition:transform .15s}
.btn:active{transform:scale(.97)}
.btn svg{width:19px;height:19px;fill:currentColor}
.b1{color:#2a1c00;background:linear-gradient(100deg,var(--gold2),var(--gold1),var(--gold2));background-size:200% 100%;box-shadow:0 18px 36px -14px rgba(240,180,41,.75);animation:flow 4s linear infinite,pulse 2.6s ease-in-out infinite}
@keyframes flow{to{background-position:200% 0}}
@keyframes pulse{50%{transform:scale(1.02)}}
.b1::after{content:"";position:absolute;top:0;left:-70%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.6),transparent);transform:skewX(-20deg);animation:sweep 3s infinite}
@keyframes sweep{to{left:150%}}
.b2{color:var(--gold1);background:rgba(240,180,41,.06);border:1.5px solid var(--gline)}
.trust{display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:6px}
.trust div{display:flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:var(--mut)}
.trust svg{width:12px;height:12px;fill:var(--gold2)}
.how{margin-top:16px;background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:16px}
.how h4{margin:0 0 12px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2)}
.how p{margin:0 0 11px;font-size:13px;color:#d6d9ea;padding-left:32px;position:relative;line-height:1.5}
.how p:last-child{margin:0}
.how p b{position:absolute;left:0;top:0;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--gline);color:var(--gold1);font-size:11px;display:grid;place-items:center;background:rgba(240,180,41,.08)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;opacity:1!important;transform:none!important}}
</style></head><body>
<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#f0b429"/></linearGradient></defs></svg>
<div class="fx"><div class="glow g1"></div><div class="glow g2"></div><div id="d"></div></div>
<div class="wrap">
  <div class="top rise"><div class="brand"><i>E</i>EliteURL</div><div class="pill"><b></b>SERVER ONLINE</div></div>
  <div class="card rise" style="animation-delay:.1s">
    <div class="ico"><div class="aura"></div><div class="ring"></div><svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/></svg></div>
    <h1>${tool}</h1>
    ${creator ? `<div class="by"><u>${initial}</u>Created by <b>${creator}</b></div>` : '<div class="by"><u>E</u>Verified file</div>'}
    <a class="btn b1" href="/v/${link.slug}"><svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/></svg>Download Video</a>
    <a class="btn b2" href="/d/${link.slug}"><svg viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4a5 5 0 0 0 0-10z"/></svg>Download Link</a>
  </div>
  <div class="how rise" style="animation-delay:.25s"><h4>How to download</h4>
    <p><b>1</b>Tap <strong>Download Video</strong> to open the file instantly.</p>
    <p><b>2</b>Or tap <strong>Download Link</strong> and complete the short verification.</p>
    <p><b>3</b>Save the file from your browser.</p>
  </div>
</div>
<script>
var d=document.getElementById('d');
for(var i=0;i<18;i++){var e=document.createElement('b');e.style.left=Math.random()*100+'%';e.style.animationDuration=(8+Math.random()*8)+'s';e.style.animationDelay=(-Math.random()*10)+'s';d.appendChild(e);}
</script>
</body></html>`;
}

function passwordPage(slug, wrong, hint) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Protected link - EliteURL</title>
<style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#f7f8fc;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}
.card{background:#fff;border:1px solid #e6e8f2;border-radius:18px;padding:32px 26px;max-width:380px;width:100%;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{color:#5b6076;font-size:13.5px;margin:0 0 20px;line-height:1.5}
input{width:100%;padding:14px;border:1px solid #e6e8f2;border-radius:11px;font-size:15px;font-family:inherit;outline:none;margin-bottom:12px}
button{width:100%;padding:14px;border:0;border-radius:11px;background:#3b3ff2;color:#fff;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}
.err{color:#b3261e;font-size:13px;margin-bottom:12px}
.hintbox{background:#eef1ff;border:1px solid #d6dbff;color:#3b3ff2;font-size:12.5px;padding:10px 12px;border-radius:10px;margin-bottom:14px;text-align:left}
.getp{margin:14px 0 0;font-size:12.5px}.getp a{color:#5b6076}</style></head><body>
<div class="card"><h1>Protected link</h1><p>This link is password protected. Enter the password to continue.</p>
${hint ? `<div class="hintbox"><b>Hint:</b> ${escHtml(hint)}</div>` : ''}
${wrong ? '<div class="err">Wrong password. Try again.</div>' : ''}
<form method="get" action="/${slug}"><input name="pw" type="password" placeholder="Password" autofocus><button>Unlock</button></form>
<p class="getp"><a href="/d/${slug}">Get password</a></p>
</div></body></html>`;
}

function messagePage(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — EliteURL</title>
<style>body{font-family:Inter,system-ui,sans-serif;background:#f7f8fc;color:#0e1020;display:flex;min-height:100vh;
align-items:center;justify-content:center;margin:0;padding:24px}
.b{background:#fff;border:1px solid #e6e8f2;border-radius:18px;padding:32px;max-width:420px;text-align:center}
h1{font-size:20px;margin:0 0 8px}p{color:#5b6076;font-size:14px;margin:0 0 20px;line-height:1.5}
a{color:#3b3ff2;font-weight:600;text-decoration:none}</style></head>
<body><div class="b"><h1>${title}</h1><p>${body}</p><a href="/">Back to EliteURL</a></div></body></html>`;
}

// ---------- info pages ----------
const INFO_PAGES = {
  '/blog': 'Blog',
  '/blog/how-to-earn-with-link-shortening': 'How to earn with link shortening',
  '/blog/why-indian-creators-need-upi-payouts': 'Why Indian creators need UPI payouts',
  '/blog/staying-safe-with-short-links': 'Staying safe with short links',
  '/blog/cpm-explained': 'CPM explained: what advertisers actually pay',
  '/blog/valid-vs-invalid-views': 'Valid vs invalid views: why your payout is lower',
  '/blog/share-short-links-on-whatsapp-and-telegram': 'Sharing short links on WhatsApp and Telegram',
  '/help': 'Help Center',
  '/about': 'About',
  '/terms': 'Terms of Service',
  '/privacy': 'Privacy Policy',
  '/contact': 'Contact',
  '/how-it-works': 'How It Works',
  '/earnings': 'Earnings',
  '/report-abuse': 'Report abuse',
};

const INFO_TEXT = {
  '/blog': `<p>Notes on link monetisation, payouts and traffic quality — written for creators in India.</p>
    <h2 style="font-size:18px;margin:22px 0 8px"><a href="/blog/how-to-earn-with-link-shortening" style="color:#3b3ff2;text-decoration:none">How to earn with link shortening</a></h2>
    <p>What actually drives income on a shortener, and why traffic quality matters more than raw clicks.</p>
    <h2 style="font-size:18px;margin:22px 0 8px"><a href="/blog/why-indian-creators-need-upi-payouts" style="color:#3b3ff2;text-decoration:none">Why Indian creators need UPI payouts</a></h2>
    <p>PayPal and crypto leave most Indian creators out. Here is what we changed.</p>
    <h2 style="font-size:18px;margin:22px 0 8px"><a href="/blog/staying-safe-with-short-links" style="color:#3b3ff2;text-decoration:none">Staying safe with short links</a></h2>
    <p>Five habits that keep you safe when a link looks unfamiliar.</p>`,
  '/blog/how-to-earn-with-link-shortening': `<p>Every short link you share creates two kinds of value: an audience that trusts you, and an advertiser willing to pay for their attention. A shortener simply sits between the two.</p>
    <h2>What a view is worth</h2><p>Rates are quoted per thousand views (CPM) and depend almost entirely on the visitor's country. Tier-1 traffic earns several times what Tier-3 traffic does. That is not a policy choice — it is what advertisers bid.</p>
    <h2>Why quality beats volume</h2><p>Networks deduct invalid traffic before paying. Bots, VPNs and duplicate clicks inflate your numbers on paper and reduce them on payout day. Honest traffic earns more per view because it survives reconciliation.</p>
    <h2>What to do first</h2><p>Start with the audience you already have — a WhatsApp group, a Telegram channel, a YouTube description. Ten thousand genuine views will out-earn a hundred thousand automated ones, every month.</p>`,
  '/blog/why-indian-creators-need-upi-payouts': `<p>Most link monetisation platforms pay through PayPal, Payoneer or crypto. For a creator in Jaipur or Patna, that is three extra steps and often a fee.</p>
    <h2>The problem with PayPal</h2><p>Business accounts, withdrawal limits and currency conversion all add friction to a payout that might be twenty dollars.</p>
    <h2>What we built instead</h2><p>EliteURL pays to UPI first, with bank transfer and PayPal as alternatives. Earnings are denominated in US dollars because advertising is bought globally, and conversion happens at withdrawal.</p>
    <h2>Records that hold up</h2><p>Every payout carries a transaction reference, and every credit is written to an append-only ledger that cannot be edited or deleted.</p>`,
  '/blog/staying-safe-with-short-links': `<p>Shortened links are ordinary links. The habit that protects you is simple: check where a link goes before you act on it.</p>
    <h2>Five habits</h2><p>Check the destination domain. Never enter a password on a page you reached from a short link. Ignore "download ready" buttons that are really ads. Close pop-ups with the small cross. Report anything that looks wrong.</p>
    <h2>What a legitimate step looks like</h2><p>A sponsored step should be labelled, should show a timer, and should never hide its continue button or pretend to be a system message.</p>
    <h2>If something looks wrong</h2><p>Write to the abuse address on the site. We remove links that lead to malware or phishing.</p>`,
  '/blog/cpm-explained': `<p>CPM means cost per mille — the price an advertiser pays for one thousand ad impressions. As a creator you receive a share of that, so understanding CPM explains almost every difference in your earnings.</p>
    <h2>Why the same view pays differently</h2><p>An advertiser selling a $400 product in the United States can afford a much higher bid than one selling a $4 app in a lower-income market. Your rate follows their bid, not your effort. That is why two creators with identical traffic can earn very different amounts.</p>
    <h2>What moves your number</h2><p>Country of the visitor, device type, the ad format shown, how many steps the visitor completes, and the season all matter. December usually pays more than February because advertisers spend more.</p>
    <h2>What does not move it</h2><p>Refresh counts, repeat clicks from the same device, and traffic that arrives through proxies. Networks remove these before paying, so inflated numbers never become money.</p>`,
  '/blog/valid-vs-invalid-views': `<p>A click is not a view. A view counts only when a real person completes the sponsored steps and reaches the destination. Everything else is filtered out before your balance moves.</p>
    <h2>What gets marked invalid</h2><p>Automated browsers, known datacentre and VPN addresses, duplicate visits from the same device within 24 hours, and your own clicks on your own links. Each of these is recorded, but none of them earn.</p>
    <h2>Why your payout can look smaller</h2><p>Estimated earnings appear first and are reconciled before they become withdrawable. If a batch of traffic is later judged invalid, the estimated figure drops. That is normal and it protects the platform from paying for traffic advertisers will not fund.</p>
    <h2>How to keep your ratio healthy</h2><p>Share with people who actually want the link. Avoid buying clicks, avoid traffic exchanges, and never ask a group to open a link repeatedly. A steady 90% valid rate is worth far more than a spike at 40%.</p>`,
  '/blog/share-short-links-on-whatsapp-and-telegram': `<p>Most Indian link traffic moves through two apps: WhatsApp and Telegram. Both treat links slightly differently, and small habits change how many people actually open yours.</p>
    <h2>WhatsApp</h2><p>Send the link with one line explaining what is behind it. A bare short link in a group looks like spam and gets ignored. If you run a broadcast list, space messages out — identical links sent repeatedly are throttled.</p>
    <h2>Telegram</h2><p>Channels show a link preview pulled from the destination page, so make sure that page has a title and an image. Pin your most useful link so new members find it without scrolling.</p>
    <h2>Both</h2><p>Do not shorten the same destination into dozens of aliases for one audience. One clean link per offer is easier to trust and easier to track. And never promise money for clicking — that is incentivised traffic and it is not paid.</p>`,
  '/help': `<p><strong>Getting paid.</strong> Earnings appear as <em>estimated</em> during the day and move to <em>confirmed</em> automatically every night at 12:00 AM IST. You can request a withdrawal once your confirmed balance reaches $5. Payouts are reviewed and sent within 12 hours.</p>
    <p><strong>Payout methods.</strong> PayPal, UPI (India) and direct bank transfer. Enter your details in Dashboard → Withdrawals.</p>
    <p><strong>Why are my views not counting?</strong> Views are only counted when a real visitor completes the sponsored steps. Bots, VPNs, proxies, duplicate visits within 24 hours and your own clicks are filtered out.</p>
    <p><strong>Forgot password.</strong> Use the “Forgot password?” link on the sign-in page. A 6-digit code is emailed to you and expires in 10 minutes.</p>
    <p><strong>Still stuck?</strong> Email us and we reply within one business day.</p>`,
  '/about': `<p>EliteURL is a link shortening platform that pays creators for the traffic they generate. We shorten long URLs, show a short sponsored step before the destination, and share the advertising revenue with the person who created the link.</p>
    <p>The platform is operated from India and built for creators who share links on social media, messaging apps and content platforms.</p>`,
  '/how-it-works': `<ol><li><strong>Create a link.</strong> Paste any long URL into your dashboard.</li>
    <li><strong>Share it.</strong> Post the short link wherever your audience is.</li>
    <li><strong>Get paid.</strong> Every verified view earns you a share of the advertising revenue.</li></ol>
    <p>A view is verified only when a real visitor completes the sponsored step and reaches the destination. Duplicate, automated and proxy traffic is not counted.</p>`,
  '/earnings': `<p>Creators keep <strong>80%</strong> of verified advertising revenue. Rates depend on the visitor's country and device, and on the advertising network's current demand.</p>
    <p>Earnings are shown as <em>estimated</em> during the day. Every night at 12:00 AM IST they move automatically to <em>confirmed</em>, and only confirmed earnings can be withdrawn.</p>
    <p>We do not guarantee any level of income. What you earn depends on your traffic.</p>`,
  '/terms': `<p>By using EliteURL you agree to use the service lawfully. The following are prohibited: automated or incentivised traffic, clicking your own links to generate earnings, shortening links to malware, phishing pages, adult content, gambling or pirated material, and any attempt to manipulate view counts.</p>
    <p>Accounts that violate these terms may be suspended and unpaid balances withheld. We may change the service, rates and these terms at any time.</p>`,
  '/privacy': `<p>We collect the information you provide at registration (name, email, password hash) and technical data about visits to your links (hashed IP address, browser type, approximate country, timestamps).</p>
    <p>IP addresses are stored only as irreversible hashes. We do not sell personal data. Data is retained while your account is active and deleted on request.</p>`,
  '/contact': `<p>Support: <a href="mailto:support@eliteofficial.in">support@eliteofficial.in</a></p>
    <p>Abuse reports: <a href="mailto:abuse@eliteofficial.in">abuse@eliteofficial.in</a></p>
    <p>We reply within two business days.</p>`,
  '/report-abuse': `<p>EliteURL does not allow links to malware, phishing pages, adult content, gambling, pirated material or anything unlawful. If you received a short link that breaks these rules, please tell us.</p>
    <p><strong>What to include</strong></p>
    <ol><li>The full short link (for example <code>eliteofficial.in/Ab123X</code>).</li>
    <li>What happens when you open it.</li>
    <li>A screenshot, if you have one.</li></ol>
    <p>Email <a href="mailto:abuse@eliteofficial.in">abuse@eliteofficial.in</a> with these details. We review every report and disable links that break our terms, usually within one business day.</p>
    <p>For copyright complaints, include the original work and proof that you own it.</p>`,
};

const COUNTRY_NAMES = { US:'United States', GB:'United Kingdom', CA:'Canada', AU:'Australia', IN:'India', PK:'Pakistan', BD:'Bangladesh', AE:'UAE', SA:'Saudi Arabia', DE:'Germany', FR:'France', NL:'Netherlands', SG:'Singapore', MY:'Malaysia', ID:'Indonesia', PH:'Philippines', NG:'Nigeria', KE:'Kenya', ZA:'South Africa', BR:'Brazil', MX:'Mexico', TR:'Turkey', EG:'Egypt', LK:'Sri Lanka', NP:'Nepal', ALL:'Other countries' };
const COUNTRY_FLAGS = { US:'🇺🇸', GB:'🇬🇧', CA:'🇨🇦', AU:'🇦🇺', IN:'🇮🇳', PK:'🇵🇰', BD:'🇧🇩', AE:'🇦🇪', SA:'🇸🇦', DE:'🇩🇪', FR:'🇫🇷', NL:'🇳🇱', SG:'🇸🇬', MY:'🇲🇾', ID:'🇮🇩', PH:'🇵🇭', NG:'🇳🇬', KE:'🇰🇪', ZA:'🇿🇦', BR:'🇧🇷', MX:'🇲🇽', TR:'🇹🇷', EG:'🇪🇬', LK:'🇱🇰', NP:'🇳🇵', ALL:'🌍' };

async function getRates(env) {
  try { const r = await env.DB.prepare('SELECT country_code, cpm_usd FROM rate_card ORDER BY cpm_usd DESC').all(); return r.results || []; } catch (e) { return []; }
}

async function bioPage(env, origin, handle) {
  await ensureProfile(env);
  const u = await env.DB.prepare('SELECT id, name, username FROM users WHERE username=? AND status=\'active\'').bind(String(handle || '').toLowerCase()).first();
  if (!u) return new Response(messagePage('Page not found', 'This link-in-bio page does not exist.'), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  let links = [];
  try {
    let r = null;
    try {
      r = await env.DB.prepare("SELECT slug, title, tool_name, creator_name, destination_url, clicks FROM links WHERE user_id=? AND status='active' ORDER BY id DESC LIMIT 30").bind(u.id).all();
    } catch (e) {
      r = await env.DB.prepare("SELECT slug, title, destination_url FROM links WHERE user_id=? AND status='active' ORDER BY id DESC LIMIT 30").bind(u.id).all();
    }
    links = r.results || [];
  } catch (e) {}
  const esc2 = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const initial = esc2((u.name || 'U').trim().charAt(0).toUpperCase());

  // platform detect -> colour + letter
  const PLAT = [
    [/t\.me|telegram/i, '#229ED9', 'T'],
    [/instagram/i, 'linear-gradient(135deg,#f58529,#dd2a7b 55%,#8134af)', 'I'],
    [/youtube|youtu\.be/i, '#FF0033', 'Y'],
    [/whatsapp|wa\.me/i, '#25D366', 'W'],
    [/facebook|fb\.me/i, '#1877F2', 'F'],
    [/twitter|x\.com/i, '#0f1419', 'X'],
    [/drive\.google|docs\.google/i, '#0F9D58', 'D'],
    [/capcut/i, '#111', 'C'],
    [/github/i, '#24292f', 'G'],
    [/linkedin/i, '#0A66C2', 'L'],
    [/snapchat/i, '#FFFC00', 'S'],
    [/pinterest/i, '#E60023', 'P'],
    [/spotify/i, '#1DB954', 'S'],
    [/amazon/i, '#FF9900', 'A'],
    [/play\.google|apk/i, '#01875F', 'P'],
  ];
  const platOf = (host) => {
    for (const [re, colour, letter] of PLAT) if (re.test(host)) return { colour, letter };
    return { colour: 'linear-gradient(135deg,#4f46e5,#7c5cff)', letter: '' };
  };

  const items = links.map((l, i) => {
    let host = '';
    try { host = new URL(l.destination_url).hostname.replace(/^www\./, ''); } catch (e) {}
    const tn = String(l.tool_name || '').trim();
    const ti = String(l.title || '').trim();
    let label = tn || (ti.length > 3 ? ti : '') || host || l.slug;
    const p = platOf(host + ' ' + label);
    const letter = p.letter || (label || 'L').charAt(0).toUpperCase();
    const isGrad = p.colour.indexOf('gradient') !== -1;
    const bg = isGrad ? ('background:' + p.colour) : ('background:' + p.colour);
    return `<a class="lnk" href="${origin}/${esc2(l.slug)}" rel="noopener" style="--d:${(i * 55)}ms">
      <span class="ic" style="${bg};color:${p.letter === 'S' && /snapchat/i.test(host) ? '#111' : '#fff'}">${esc2(letter)}</span>
      <span class="tx"><b>${esc2(String(label).slice(0, 48))}</b><i>${esc2(host || 'link')}</i></span>
      <span class="ar" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>
    </a>`;
  }).join('');

  const count = links.length;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc2(u.name || u.username)} — Links | EliteURL</title>
<meta name="description" content="All links from ${esc2(u.name || u.username)} in one place.">
<meta name="robots" content="index,follow">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#080a14">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc2(u.name || u.username)} — All links">
<meta property="og:description" content="All links from ${esc2(u.name || u.username)} in one place.">
<meta property="og:image" content="${origin}/assets/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:Inter,-apple-system,system-ui,sans-serif;background:#080a14;color:#fff;line-height:1.6;
  min-height:100vh;display:flex;justify-content:center;padding:44px 18px 56px;position:relative;overflow-x:hidden}
/* animated backdrop */
.bg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.bg::after{content:"";position:absolute;inset:0;background:
  radial-gradient(60% 44% at 50% -8%,rgba(124,92,255,.34),transparent 72%),
  radial-gradient(42% 34% at 88% 22%,rgba(59,63,242,.20),transparent 70%),
  radial-gradient(46% 36% at 6% 62%,rgba(14,165,233,.16),transparent 72%)}
.orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.5;animation:float 16s ease-in-out infinite}
.o1{width:260px;height:260px;background:rgba(124,92,255,.55);top:-90px;left:-70px}
.o2{width:220px;height:220px;background:rgba(14,165,233,.42);bottom:6%;right:-80px;animation-delay:-7s}
.o3{width:180px;height:180px;background:rgba(236,72,153,.30);top:42%;left:-60px;animation-delay:-11s}
@keyframes float{50%{transform:translate(26px,-22px) scale(1.10)}}

.wrap{width:100%;max-width:430px;text-align:center;position:relative;z-index:1}

/* avatar */
.av-wrap{position:relative;width:96px;height:96px;margin:0 auto 16px;animation:pop .55s cubic-bezier(.2,.9,.25,1.2) both}
.av-ring{position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(from 0deg,#7c5cff,#22d3ee,#f472b6,#7c5cff);
  animation:spin 7s linear infinite;filter:blur(.4px)}
.av{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;font-size:38px;font-weight:900;
  font-family:"Plus Jakarta Sans",Inter,sans-serif;color:#fff;background:linear-gradient(150deg,#4f46e5,#7c3aed);
  box-shadow:0 20px 44px -18px rgba(124,92,255,.95),inset 0 1px 0 rgba(255,255,255,.22)}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pop{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}

h1{font-family:"Plus Jakarta Sans",Inter,sans-serif;font-size:21px;margin:0 0 5px;letter-spacing:-.025em;font-weight:800;
  animation:rise .5s .1s ease both}
.sub{font-size:13px;color:#9aa1c0;margin:0 0 6px;animation:rise .5s .16s ease both}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#c7cbf5;
  background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.13);border-radius:999px;padding:5px 12px;
  margin-bottom:26px;animation:rise .5s .22s ease both}
.chip i{width:6px;height:6px;border-radius:50%;background:#3ddc97;box-shadow:0 0 0 3px rgba(61,220,151,.18);font-style:normal}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

/* link cards */
.lnk{display:flex;align-items:center;gap:13px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.11);
  border-radius:16px;padding:13px 14px;margin-bottom:11px;text-decoration:none;color:#fff;text-align:left;
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  transition:transform .18s cubic-bezier(.2,.8,.3,1),background .18s,border-color .18s,box-shadow .18s;
  animation:rise .5s ease both;animation-delay:calc(.26s + var(--d,0ms))}
.lnk:hover,.lnk:focus-visible{background:rgba(255,255,255,.10);border-color:rgba(140,120,255,.55);
  transform:translateY(-2px);box-shadow:0 16px 34px -18px rgba(124,92,255,.85);outline:none}
.lnk:active{transform:translateY(0) scale(.985)}
.ic{width:40px;height:40px;border-radius:12px;flex:0 0 40px;display:grid;place-items:center;font-weight:900;font-size:16px;
  box-shadow:0 8px 18px -10px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.2)}
.tx{flex:1;min-width:0}
.tx b{display:block;font-size:14px;font-weight:750;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tx i{display:block;font-style:normal;font-size:11.5px;color:#8b90a8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px}
.ar{flex:0 0 auto;width:22px;height:22px;color:#6b7086;transition:transform .18s,color .18s}
.ar svg{width:100%;height:100%}
.lnk:hover .ar{color:#a9a6ff;transform:translateX(3px)}

.ft{margin-top:30px;font-size:11.5px;color:#6b7086;animation:rise .5s .5s ease both}
.ft a{color:#9a97ff;text-decoration:none;font-weight:800;letter-spacing:-.01em}
.empty{background:rgba(255,255,255,.045);border:1px dashed rgba(255,255,255,.16);border-radius:16px;padding:34px 20px;
  color:#9aa1c0;font-size:13.5px;animation:rise .5s .26s ease both}
@media (prefers-reduced-motion:reduce){
  *{animation:none!important;transition:none!important}
  .av-ring{animation:none}
}
</style></head><body>
<div class="bg" aria-hidden="true"><span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span></div>
<main class="wrap">
  <div class="av-wrap"><span class="av-ring"></span><span class="av">${initial}</span></div>
  <h1>${esc2(u.name || u.username)}</h1>
  <p class="sub">@${esc2(u.username)}</p>
  <div class="chip"><i></i>${count} link${count === 1 ? '' : 's'} · all in one place</div>
  ${items || '<div class="empty">No links yet.</div>'}
  <p class="ft">Powered by <a href="${origin}">EliteURL</a></p>
</main></body></html>`;
}

function apiDocsPage(origin) {
  const code = (s) => `<pre style="background:#0b0e1c;color:#d7d9f0;padding:14px 16px;border-radius:12px;overflow-x:auto;font-size:12.5px;line-height:1.65;font-family:ui-monospace,Menlo,monospace">${s}</pre>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>API documentation — EliteURL</title>
<meta name="description" content="EliteURL REST API: create short links programmatically. Simple JSON, one API key.">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#3b3ff2">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,-apple-system,system-ui,sans-serif;background:#f6f7fc;color:#0b0e1c;line-height:1.65;font-size:15px}
.hd{background:#0b0e1c;color:#fff;padding:32px 20px 36px;text-align:center}
.hd .lg{display:inline-block;width:44px;height:44px;line-height:44px;border-radius:12px;background:linear-gradient(135deg,#3b3ff2,#7b3cf2);font-weight:900;font-size:23px;margin-bottom:12px}
.hd h1{margin:0 0 7px;font-size:26px;letter-spacing:-.03em}
.hd p{margin:0;color:#9ba1c0;font-size:13.5px}
.wrap{max-width:760px;margin:0 auto;padding:26px 18px 50px}
.card{background:#fff;border:1px solid #e8eaf4;border-radius:16px;padding:22px;margin-bottom:18px}
h2{font-size:16px;margin:0 0 12px;letter-spacing:-.02em}
h3{font-size:13px;margin:20px 0 8px;text-transform:uppercase;letter-spacing:.07em;color:#8b90a8}
.m{display:inline-block;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:900;letter-spacing:.04em;color:#fff;background:#0f7a52;margin-right:8px;vertical-align:middle}
.m.get{background:#1d4ed8}
.path{font-family:ui-monospace,Menlo,monospace;font-size:13.5px;font-weight:700}
p{color:#3f4459;font-size:13.5px;margin:8px 0}
code{background:#eef0f8;padding:2px 6px;border-radius:5px;font-size:12.5px;font-family:ui-monospace,Menlo,monospace}
table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:10px}
th{text-align:left;padding:8px 10px;background:#fafbff;border-bottom:1px solid #e8eaf4;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:#8b90a8}
td{padding:9px 10px;border-bottom:1px solid #f2f4fa;font-family:ui-monospace,Menlo,monospace}
.note{background:#eef1ff;border:1px solid #d6dbff;border-radius:12px;padding:13px 15px;font-size:12.5px;color:#3f4459;margin-bottom:18px}
a.btn{display:inline-block;background:#3b3ff2;color:#fff;text-decoration:none;font-weight:800;padding:13px 22px;border-radius:11px;font-size:14px}
</style></head><body>
<div class="hd"><div class="lg">E</div><h1>API documentation</h1><p>Create short links programmatically</p></div>
<div class="wrap">
  <div class="note"><b>Base URL:</b> <code>${origin}</code><br>All endpoints return JSON. Rate limit: 60 requests per minute per account.</div>

  <div class="card">
    <h2><span class="m">POST</span><span class="path">/api/v1/shorten</span></h2>
    <p>Create a short link. Requires your API key in the <code>X-API-Key</code> header.</p>
    <h3>Headers</h3>
    ${code('X-API-Key: your_api_key\nContent-Type: application/json')}
    <h3>Body</h3>
    ${code('{\n  "url": "https://example.com/very/long/link",\n  "alias": "my-link"      // optional\n}')}
    <h3>Response 200</h3>
    ${code('{\n  "ok": true,\n  "slug": "my-link",\n  "short": "' + origin + '/my-link"\n}')}
    <h3>Errors</h3>
    <table><tr><th>Code</th><th>Meaning</th></tr>
      <tr><td>400</td><td>Invalid or missing URL</td></tr>
      <tr><td>401</td><td>Missing or wrong API key</td></tr>
      <tr><td>409</td><td>Alias already taken</td></tr>
    </table>
  </div>

  <div class="card">
    <h2><span class="m get">GET</span><span class="path">/api/v1/links</span></h2>
    <p>List your links with click counts.</p>
    ${code('curl -H "X-API-Key: your_api_key" \\\n  ' + origin + '/api/v1/links')}
    <h3>Response 200</h3>
    ${code('{\n  "ok": true,\n  "links": [\n    { "slug": "my-link", "clicks": 247, "valid_views": 189 }\n  ]\n}')}
  </div>

  <div class="card">
    <h2>Where do I find my API key?</h2>
    <p>Sign in, open <a href="${origin}/dashboard" style="color:#3b3ff2;font-weight:700">Dashboard → Account</a>. Your API key is shown there. Keep it secret — anyone with the key can create links on your account.</p>
  </div>

  <div class="card">
    <h2>Rate limits</h2>
    <p>60 requests per minute per account. Exceeding it returns <code>429</code>. If you need more, contact us.</p>
  </div>

  <a class="btn" href="${origin}/register">Create a free account</a>
</div></body></html>`;
}

async function ratesPage(env, origin) {
  const rates = await getRates(env);
  const min = await numSetting(env, 'min_withdrawal_usd', 5);
  const hrs = await numSetting(env, 'payout_hours', 12);
  const rows = rates.map((r) => {
    const code = String(r.country_code || '').toUpperCase();
    const name = COUNTRY_NAMES[code] || code;
    const flag = COUNTRY_FLAGS[code] || '🌍';
    const cpm = Number(r.cpm_usd || 0);
    return `<tr><td><span class="fl">${code === 'ALL' ? 'ALL' : code}</span>${name}</td><td class="rate">$${cpm.toFixed(2)}</td><td class="per">per 1,000 views</td></tr>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rate card — how much you earn | EliteURL</title>
<meta name="description" content="EliteURL rate card: earnings per 1,000 views by country. No withdrawal fee, $5 minimum payout, paid within 12 hours.">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,-apple-system,system-ui,sans-serif;background:#f7f8fc;color:#0e1020;line-height:1.6}
.hd{background:#0b0d1a;color:#fff;padding:30px 18px 34px;text-align:center}
.hd .logo{font-size:14px;font-weight:900;letter-spacing:.14em;color:#7c7fff;margin-bottom:10px}
.hd h1{margin:0 0 6px;font-size:24px;letter-spacing:-.02em}
.hd p{margin:0;font-size:13px;color:#9ba1c0}
.stats{display:flex;justify-content:center;gap:22px;margin-top:18px;flex-wrap:wrap}
.stats div{text-align:center}
.stats b{display:block;font-size:18px;color:#ffd76e}
.stats span{font-size:10px;color:#9ba1c0;text-transform:uppercase;letter-spacing:.08em}
.wrap{max-width:600px;margin:0 auto;padding:22px 16px 44px}
.card{background:#fff;border:1px solid #e6e8f2;border-radius:14px;overflow:hidden;margin-bottom:16px}
.card h2{font-size:12px;margin:0;padding:13px 16px;border-bottom:1px solid #eef0f7;text-transform:uppercase;letter-spacing:.07em;color:#5b6076}
table{width:100%;border-collapse:collapse}
td{padding:12px 16px;border-bottom:1px solid #f2f4fa;font-size:13px}
tr:last-child td{border-bottom:0}
.fl{display:inline-block;min-width:34px;text-align:center;margin-right:9px;font-size:9.5px;font-weight:900;letter-spacing:.04em;color:#3b3ff2;background:#eef1ff;border-radius:5px;padding:3px 5px;vertical-align:middle}
.rate{text-align:right;font-weight:900;color:#12833b;white-space:nowrap}
.per{text-align:right;font-size:10.5px;color:#8b90a6;white-space:nowrap;padding-left:6px}
.note{background:#eef1ff;border:1px solid #d6dbff;border-radius:12px;padding:14px;font-size:12.5px;color:#3f4459;line-height:1.7;margin-bottom:16px}
.note b{color:#3b3ff2}
.cta{display:block;text-align:center;background:#3b3ff2;color:#fff;text-decoration:none;font-weight:800;padding:16px;border-radius:12px;font-size:15px}
.tiny{font-size:11px;color:#8b90a6;text-align:center;margin-top:14px;line-height:1.7}
</style></head><body>
<div class="hd">
  <div class="logo">ELITEURL</div>
  <h1>Rate card</h1>
  <p>Up to this much per 1,000 verified views</p>
  <div class="stats">
    <div><b>$${min.toFixed(0)}</b><span>Min payout</span></div>
    <div><b>${hrs}h</b><span>Payout time</span></div>
    <div><b>$0</b><span>Withdrawal fee</span></div>
  </div>
</div>
<div class="wrap">
  <div class="note"><b>No withdrawal fee.</b> The rates below are the maximum for each country — you receive <b>95%</b> of the rate for the visitor's country. Most traffic is tier-2 and pays the "Other countries" rate. Minimum payout is $${min.toFixed(0)}, paid within ${hrs} hours. Earnings become withdrawable every night at 12:00 AM IST.</div>
  <div class="card"><h2>Maximum earnings by country</h2>
    <table>${rows || '<tr><td colspan="3" style="text-align:center;color:#8b90a6">Rate card not set yet.</td></tr>'}</table>
  </div>
  <a class="cta" href="${origin}/register">Start earning with EliteURL</a>
  <p class="tiny">Rates are per 1,000 valid views — a view counts only when a real visitor completes all steps. Bots, VPNs and duplicate visits earn nothing. Actual earnings depend on where your visitors come from.</p>
</div></body></html>`;
}

async function proofPage(env, origin) {
  let rows = [];
  try {
    const r = await env.DB.prepare(`SELECT w.id, w.method, w.payee_last4, w.processed_at,
        ${'amount_usd'} AS amt, u.name FROM withdrawals w JOIN users u ON u.id=w.user_id
      WHERE w.status IN ('paid','approved') ORDER BY w.processed_at DESC LIMIT 30`).all();
    rows = r.results || [];
  } catch (e) {
    try {
      const r = await env.DB.prepare(`SELECT w.id, w.method, w.payee_last4, w.processed_at, w.amount_inr AS amt, u.name
        FROM withdrawals w JOIN users u ON u.id=w.user_id
        WHERE w.status IN ('paid','approved') ORDER BY w.processed_at DESC LIMIT 30`).all();
      rows = r.results || [];
    } catch (e2) { rows = []; }
  }
  let total = 0, count = rows.length;
  const list = rows.map((x) => {
    const amt = Number(x.amt || 0); total += amt;
    const d = x.processed_at ? new Date(x.processed_at * 1000) : null;
    const when = d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'recent';
    const nm = String(x.name || 'Creator').split(' ')[0];
    return `<div class="row"><span class="who">${nm} · ${String(x.method || '').toUpperCase()} ••••${x.payee_last4 || '----'}</span>
      <span class="when">${when}</span><b>$${amt.toFixed(2)}</b></div>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Payout proof — EliteURL</title>
<meta name="description" content="Real payouts sent to EliteURL creators. Every withdrawal is reviewed and paid.">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,-apple-system,system-ui,sans-serif;background:#f7f8fc;color:#0e1020;line-height:1.6}
.hd{background:#0b0d1a;color:#fff;padding:26px 18px 30px;text-align:center}
.hd .logo{font-size:15px;font-weight:900;letter-spacing:.14em;color:#7c7fff;margin-bottom:10px}
.hd h1{margin:0 0 6px;font-size:23px;letter-spacing:-.02em}
.hd p{margin:0;font-size:13px;color:#9ba1c0}
.stats{display:flex;justify-content:center;gap:26px;margin-top:18px}
.stats div{text-align:center}
.stats b{display:block;font-size:19px;color:#fff}
.stats span{font-size:10.5px;color:#9ba1c0;text-transform:uppercase;letter-spacing:.08em}
.wrap{max-width:600px;margin:0 auto;padding:22px 16px 40px}
.card{background:#fff;border:1px solid #e6e8f2;border-radius:14px;overflow:hidden;margin-bottom:16px}
.card h2{font-size:13px;margin:0;padding:13px 16px;border-bottom:1px solid #eef0f7;text-transform:uppercase;letter-spacing:.07em;color:#5b6076}
.row{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #f2f4fa;font-size:12.5px}
.row:last-child{border-bottom:0}
.who{flex:1;color:#3f4459;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.when{color:#8b90a6;font-size:11px}
.row b{color:#12833b;font-size:13px}
.empty{padding:30px 16px;text-align:center;color:#8b90a6;font-size:12.5px}
.cta{display:block;text-align:center;background:#3b3ff2;color:#fff;text-decoration:none;font-weight:800;padding:16px;border-radius:12px;font-size:15px}
.note{font-size:11.5px;color:#8b90a6;text-align:center;margin-top:14px;line-height:1.6}
</style></head><body>
<div class="hd">
  <div class="logo">ELITEURL</div>
  <h1>Payout proof</h1>
  <p>Real withdrawals paid to real creators</p>
  <div class="stats">
    <div><b>$${total.toFixed(2)}</b><span>Paid out</span></div>
    <div><b>${count}</b><span>Payouts</span></div>
    <div><b>12h</b><span>Avg. time</span></div>
  </div>
</div>
<div class="wrap">
  <div class="card"><h2>Recent payouts</h2>
    ${list || '<div class="empty">No payouts yet — be the first. Your payout will appear here.</div>'}
  </div>
  <a class="cta" href="${origin}/register">Start earning with EliteURL</a>
  <p class="note">Payout details are partially masked for privacy. Each entry is a real, approved withdrawal.</p>
</div></body></html>`;
}

async function earnPage(env, origin) {
  const rl = await getRates(env);
  const rates = rl.map((r) => {
    const code = String(r.country_code || '').toUpperCase();
    return `<tr><td><span class="cc">${code === 'ALL' ? 'ALL' : code}</span> ${COUNTRY_NAMES[code] || code}</td><td class="r">$${Number(r.cpm_usd || 0).toFixed(2)}</td></tr>`;
  }).join('') || '<tr><td>Rate card not set yet</td><td class="r">—</td></tr>';
  const options = rl.map((r) => {
    const code = String(r.country_code || '').toUpperCase();
    return `<option value="${Number(r.cpm_usd || 0)}">${COUNTRY_NAMES[code] || code}</option>`;
  }).join('') || '<option value="1.5">Other countries</option>';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Earn money with your links — EliteURL</title>
<meta name="description" content="Turn any link into income. No withdrawal fee, $5 minimum, UPI PayPal and bank, paid within 12 hours.">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Inter,-apple-system,system-ui,sans-serif;background:#0b0d1a;color:#f5f6fb;line-height:1.65}
.wrap{max-width:640px;margin:0 auto;padding:34px 18px 50px}
.logo{font-size:14px;font-weight:900;letter-spacing:.14em;color:#7c7fff;margin-bottom:26px}
h1{font-size:29px;line-height:1.2;letter-spacing:-.03em;margin:0 0 12px}
h1 em{color:#ffd76e;font-style:normal}
.sub{font-size:14.5px;color:#9ba1c0;margin:0 0 26px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:26px}
.box{background:#12172a;border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:15px}
.box b{display:block;font-size:20px;color:#ffd76e;margin-bottom:3px}
.box span{font-size:11.5px;color:#9ba1c0}
.steps{margin-bottom:28px}
.step{display:flex;gap:13px;margin-bottom:16px}
.num{width:26px;height:26px;border-radius:50%;background:#3b3ff2;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:900;flex-shrink:0}
.step b{display:block;font-size:14px;margin-bottom:2px}
.step p{margin:0;font-size:12.5px;color:#9ba1c0}
.cta{display:block;text-align:center;background:linear-gradient(100deg,#3b3ff2,#7b5cff);color:#fff;text-decoration:none;font-weight:900;padding:17px;border-radius:12px;font-size:16px;box-shadow:0 16px 34px -18px #3b3ff2}
.cta2{display:block;text-align:center;color:#9ba1c0;text-decoration:none;font-size:13px;margin-top:14px}
.faq{margin-top:30px;border-top:1px solid rgba(255,255,255,.09);padding-top:22px}
.faq h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#7c7fff;margin:0 0 14px}
.q{margin-bottom:14px}
.q b{display:block;font-size:13.5px;margin-bottom:3px}
.q p{margin:0;font-size:12.5px;color:#9ba1c0}
.rates{margin-bottom:26px}
.rates h2,.calc h2{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#7c7fff;margin:0 0 12px}
.rates table{width:100%;border-collapse:collapse;background:#12172a;border:1px solid rgba(255,255,255,.09);border-radius:14px;overflow:hidden}
.rates td{padding:11px 14px;font-size:12.5px;border-bottom:1px solid rgba(255,255,255,.06)}
.rates tr:last-child td{border-bottom:0}
.rates td.r{text-align:right;font-weight:900;color:#4ade80;white-space:nowrap}
.rates .cc{display:inline-block;min-width:32px;text-align:center;font-size:9px;font-weight:900;color:#7c7fff;background:rgba(124,127,255,.14);border-radius:5px;padding:2px 5px;margin-right:7px}
.calc{background:#12172a;border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:16px;margin-bottom:26px}
.calc label{display:block;font-size:11px;color:#9ba1c0;margin:10px 0 5px;text-transform:uppercase;letter-spacing:.06em}
.calc input,.calc select{width:100%;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:#0b0d1a;color:#fff;font-family:inherit;font-size:14px}
.calc .out{display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.1)}
.calc .out span{font-size:12px;color:#9ba1c0}
.calc .out b{font-size:20px;color:#ffd76e}
.calc .small{font-size:11px;color:#7b80a0;margin:8px 0 0;line-height:1.5}
</style></head><body>
<div class="wrap">
  <div class="logo">ELITEURL</div>
  <h1>Turn your links into <em>real income</em></h1>
  <p class="sub">Share any link. Your audience sees a short, clean page. No withdrawal fee. You keep what you earn.</p>

  <div class="grid">
    <div class="box"><b>$0</b><span>Withdrawal fee</span></div>
    <div class="box"><b>$5</b><span>Minimum payout</span></div>
    <div class="box"><b>12h</b><span>Payout window</span></div>
    <div class="box"><b>3</b><span>Payout methods</span></div>
  </div>

  <div class="steps">
    <div class="step"><div class="num">1</div><div><b>Create a free account</b><p>Email and password. No card, no documents.</p></div></div>
    <div class="step"><div class="num">2</div><div><b>Paste any link</b><p>Your file, video, Telegram channel or website. We generate a short link.</p></div></div>
    <div class="step"><div class="num">3</div><div><b>Share it anywhere</b><p>Instagram, YouTube, Telegram, WhatsApp — wherever your audience is.</p></div></div>
    <div class="step"><div class="num">4</div><div><b>Withdraw from $5</b><p>UPI, PayPal or bank transfer. Reviewed and paid within 12 hours.</p></div></div>
  </div>

  <a class="cta" href="${origin}/register">Create my free account</a>
  <a class="cta2" href="${origin}/rates">See the full rate card →</a>
  <a class="cta2" href="${origin}/payouts">See real payout proof →</a>

  <div class="rates">
    <h2>Up to this much per 1,000 views</h2>
    <table>${rates}</table>
  </div>

  <div class="calc">
    <h2>Earnings calculator</h2>
    <p class="small" style="margin:0 0 12px">You receive <b style="color:#ffd76e">95%</b> of the rate for your visitors' country.</p>
    <label>Views per day</label>
    <input id="cv" type="number" value="1000" min="1" inputmode="numeric">
    <label>Country</label>
    <select id="cc">${options}</select>
    <div class="out"><span>Monthly estimate</span><b id="cout">$0.00</b></div>
    <p class="small">Estimate only. Real earnings depend on valid views, country mix and advertiser demand.</p>
  </div>

  <div class="faq">
    <h2>Common questions</h2>
    <div class="q"><b>Is there a withdrawal fee?</b><p>No. You keep everything you earn. The minimum payout is $5 and requests are paid within 12 hours.</p></div>
    <div class="q"><b>When can I withdraw?</b><p>Earnings become withdrawable every night at 12:00 AM IST. Once your confirmed balance reaches $5 you can request a payout.</p></div>
    <div class="q"><b>When do I get paid?</b><p>Request a withdrawal any time above $5. Requests are reviewed and paid within 12 hours on business days.</p></div>
    <div class="q"><b>What is not allowed?</b><p>Bots, VPN traffic, self-clicks and fake views earn nothing and will close your account. Every view is checked.</p></div>
    <div class="q"><b>Do I need a website?</b><p>No. Any link works — a Telegram channel, a Google Drive file, a video, or a page you own.</p></div>
  </div>
</div>
<script>
(function(){
  var v=document.getElementById('cv'), c=document.getElementById('cc'), o=document.getElementById('cout');
  function calc(){
    var views=Number(v.value||0), cpm=Number(c.value||0);
    var monthly=views*30/1000*cpm;
    o.textContent='$'+monthly.toFixed(2);
  }
  if(v) v.addEventListener('input',calc);
  if(c) c.addEventListener('change',calc);
  calc();
})();
</script></body></html>`;
}

function infoPage(path) {
  const title = INFO_PAGES[path];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — EliteURL</title>
<style>
:root{--ink:#0e1020;--muted:#5b6076;--accent:#3b3ff2;--line:#e6e8f2;--bg:#f7f8fc}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.65}
header{background:#fff;border-bottom:1px solid var(--line);padding:15px 18px}
.h{max-width:1080px;margin:0 auto;display:flex;justify-content:space-between;align-items:center}
.brand{font-weight:800;letter-spacing:.1em;color:var(--accent);font-size:14px;text-decoration:none}
nav a{color:var(--muted);text-decoration:none;font-size:13px;margin-left:16px}
main{max-width:680px;margin:0 auto;padding:44px 20px 60px}
h1{font-size:30px;letter-spacing:-.02em;margin:0 0 20px}
p,li{font-size:15px;color:#33364a}
a{color:var(--accent)}
footer{border-top:1px solid var(--line);padding:24px;text-align:center;color:var(--muted);font-size:12px}
</style></head><body>
<header><div class="h"><a class="brand" href="/">ELITEURL</a>
<nav><a href="/how-it-works">How it works</a><a href="/earnings">Earnings</a><a href="/login">Sign in</a></nav></div></header>
<main><h1>${title}</h1>${INFO_TEXT[path] || ''}</main>
<footer>© 2026 EliteURL · eliteofficial.in</footer></body></html>`;
}
