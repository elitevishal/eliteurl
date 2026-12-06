# FIX — Blog 308 redirect

## Problem

`/blog/` khulta nahi tha — **HTTP 308 redirect loop**.

```
Browser → /blog/
     ↓
Worker → /blog/index.html fetch
     ↓
Pages → 308 → /blog/
     ↓
Worker → /blog/index.html fetch
     ↓
═══════════════════════════════════
LOOP ❌
═══════════════════════════════════
```

**Kyun:** Cloudflare Pages "pretty URLs" use karta hai — `.html` path ko clean URL par redirect karta hai. Worker ne `.html` path fetch kiya, isliye loop bana.

---

## Fix — 2 files

### 1. `_worker.js` (REPLACE)

Blog block ab 5 candidate try karta hai aur **sirf 200 accept** karta hai:

```js
const cands = [p, bare, bare + '/', bare + '.html', bare + '/index.html'];
// 200 mile to return, warna next
```

**Purana bug:** `r.status < 400` — 308 bhi accept kar leta tha → loop.

### 2. `_redirects` (NAYA)

Cloudflare Pages rewrites (status 200 = proxy, URL same rehta hai):

```
/blog/          → /blog/index.html     200
/blog/:slug/    → /blog/:slug.html     200
/about/         → /about.html          200
/contact/       → /contact.html        200
/privacy/       → /privacy.html        200
/terms/         → /terms.html          200
/disclaimer/    → /disclaimer.html     200
```

**Ye asset layer par resolve hota hai** — worker se pehle.

---

## Upload

```
https://github.com/elitevishal/eliteurl/upload/main
     ↓
2 files:
  _worker.js    ← REPLACE
  _redirects    ← NAYA
     ↓
Commit changes
     ↓
Cloudflare → Purge cache
```

**Blog files dobara upload nahi karne** — wo already hain.

---

## Verify — build marker

Health check mein build badal jayega:

```
https://url.eliteofficial.in/api/health

PEHLE:  "build": "2026-11-30-v100-dead"
AB:     "build": "2026-12-06-blog1"     ← ye dikhe = naya worker live
```

---

## Test after upload

```
1. https://url.eliteofficial.in/api/health
   → build: 2026-12-06-blog1

2. https://url.eliteofficial.in/blog/
   → 21 articles, header "EliteURL"

3. https://url.eliteofficial.in/blog/the-story-behind-elite-family/
   → Tumhara article

4. https://url.eliteofficial.in/about/
   → About page

5. https://url.eliteofficial.in/privacy/
   → Privacy Policy

6. https://url.eliteofficial.in/
   → Landing WAISA HI

7. Koi short link (/Ab123X)
   → Ads WAISE HI ⚠️
```

---

## Ads — kuch nahi badla

```
✅ 15 ads intact (m1-m7, v1-v7, b1)
✅ BUILTIN_ADS byte-for-byte identical
✅ 7 steps, 15 second, Continue — same
```
