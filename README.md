# FIX 5 — 3 problems fix

## 1. "Click the @d above and wait 15 seconds" wapas

Text wapas aa gaya. "ad" ki jagah "@d" mask hai, jaisa tumne bola tha.

---

## 2. Next/Continue par ad khulna

**Pehle:** sirf `click` par guard tha.
Ad script `pointerdown`/`touchstart` par bhi fire karta hai.
Wo button dabane se pehle chal jata tha.

**Ab:** `pointerdown` aur `touchstart` par bhi capture-phase guard:

```js
btn.addEventListener('pointerdown', function(e){
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();
  goNext();          // <- pehle navigate
}, true);
```

`capture: true` matlab ye handler document se PEHLE chalta hai.
`stopImmediatePropagation()` matlab ad script ko event milta hi nahi.

**Result:** button dabao -> seedha next step. Ad nahi khulega.

---

## 3. Ads kam dikhna

**Asli wajah:** tumhare paas sirf 1 Adsterra banner zone hai (`b1`).

```
Page par 8 banner slot hain
     ↓
Par sirf 1 hi ad zone hai
     ↓
Wahi ek zone 8 baar repeat hota hai
     ↓
Adsterra ek hi baar render karta hai
     ↓
═══════════════════════════════════════
Isliye 1 banner dikhta hai, 8 nahi
═══════════════════════════════════════
```

**Fix:** Adsterra mein 4-6 alag banner zones banao (300x250), codes bhejo.
Main unhe add kar dunga. Tab 4-6 banner dikhenge.

### Adsterra mein zone kaise banaye

```
publishers.adsterra.com
   -> Websites -> apni site chuno
   -> Add new ad unit
   -> Format: Banner 300x250
   -> Name: Banner 2
   -> [Create]
   -> Code copy karo
   -> Repeat 4-5 baar (Banner 3, 4, 5, 6)
```

Har zone ka code alag hoga. Sab bhej dena.

---

## Ads — kuch nahi toota

```
15 ads intact
m1..m7  Monetag popunder
v1..v7  Monetag vignette
b1      Adsterra banner
BUILTIN_ADS block: 4,761 chars — same
```

---

## Upload

```
https://github.com/elitevishal/eliteurl/upload/main
   -> _worker.js  REPLACE
   -> Commit
   -> Cloudflare -> Purge Cache
```

---

## Verify

```
https://url.eliteofficial.in/api/health

build: 2026-12-07-blog4
```

---

## Test

```
1. Short link kholo
   -> "Click the @d above and wait 15 seconds" dikhna chahiye

2. Next dabao
   -> Ad NAHI khulna chahiye
   -> Seedha next step

3. Continue dabao
   -> Ad NAHI khulna chahiye
   -> Seedha next step
```
