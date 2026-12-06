# Step page — ab LAMBA, article ke saath (ShortIN jaisa)

## Problem

Step page bahut chhota tha — ek scroll mein khatam. Bas ads + "PLEASE WAIT".

Reference site (ShortIN) par har step page par **poora article** hota hai.

---

## Fix — `_worker.js` (sirf 1 file)

### 1. `STEP_CONTENT` — 21 poore articles

```
PEHLE:  7 chhote blocks (~150 words each)
AB:     21 poore articles (~750 words each)
        Total: 15,909 words
```

Har step page par **ek poora article** dikhega, ads ke saath.

### 2. Ek article per page

```js
const art = STEP_CONTENT[(n - 1) % STEP_CONTENT.length];
const c1 = { h: maskAd(art.h), b: maskAd(art.b) };
const c2 = { h: '', b: '' };
const c3 = { h: '', b: '' };
```

**Step 1** → article #1
**Step 2** → article #2
**Step 3** → article #3
...
**Step 7** → article #7

Har step par **alag article** — content hamesha fresh.

### 3. CSS — article styling

```css
.sec h3      — sub-headings
.sec .note   — highlight boxes
.sec .cards  — mini cards
.sec ol      — numbered lists
```

---

## Ads — bilkul same

```
✅ 7 Monetag popunder (m1-m7)
✅ 7 Monetag vignette (v1-v7)
✅ 1 Adsterra banner (b1)
✅ Total: 15
✅ BUILTIN_ADS block: 4,761 chars — byte-for-byte identical
```

**Ads ka code ek byte bhi nahi badla.**

---

## Page ka layout — ab

```
┌─────────────────────────────────┐
│  Step 1 / 7                     │
│                                 │
│  [Ad banner 1]                  │
│  [Ad banner 2]                  │
│                                 │
│  ─────────────────────────────  │
│  How to Start a SIP Investment  │
│  in India (Beginner Guide)      │
│                                 │
│  A Systematic Investment Plan,  │
│  or SIP, is the simplest way... │
│                                 │
│  What exactly is a SIP?         │
│  ─────────────────────          │
│  A SIP is not a product...      │
│                                 │
│  [Ad banner 3]                  │
│  [Ad banner 4]                  │
│                                 │
│  [Continue ↓]                   │
│                                 │
│  Step 1 of 7 — scroll down      │
│  [PLEASE WAIT...]               │
│                                 │
│  Terms  Privacy  Help           │
└─────────────────────────────────┘
```

**Ab page lamba hai — article padhne layak.**

---

## Upload

```
https://github.com/elitevishal/eliteurl/upload/main
     ↓
_worker.js  ← REPLACE
     ↓
Commit changes
     ↓
Cloudflare → Purge Cache
```

**Sirf 1 file. Aur kuch nahi.**

---

## Verify — build marker

```
https://url.eliteofficial.in/api/health

PEHLE:  "build": "2026-12-06-blog1"
AB:     "build": "2026-12-06-blog2"    ← ye dikhe = naya worker live
```

---

## Test

```
1. Koi short link kholo
   → Step 1 par POORA ARTICLE dikhna chahiye
   → Page lamba — 2-3 scroll

2. Continue dabao → Step 2
   → ALAG article dikhna chahiye

3. Ads check karo:
   → Monetag popunder (background tab)
   → Monetag vignette (full screen + close ✕)
   → Adsterra banner

4. 7 steps complete karo
   → Destination par pahuncho

5. /api/health
   → build: 2026-12-06-blog2
```

---

## Kya nahi badla

```
✅ 7 steps
✅ 15 second wait
✅ Continue button
✅ 15 ads
✅ Earnings / withdrawal
✅ Login / Dashboard / Admin
✅ Blog pages (/blog, articles, legal)
✅ Short links
```

---

## AdSense ke liye fayda

**Step pages ab content-rich hain** — 750+ words per page.

```
AdSense reviewer dekhega:
  "Is page par real content hai" ✅
     ↓
  Approval ka chance badhega
     ↓
  (ShortIN bilkul yahi karta hai)
```
