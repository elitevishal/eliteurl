# FIX 6 — teeno problem

## 1. Khali jagah click karne par ad khulna — BAND

**Asli wajah:** Monetag popunder page load par hi chalu ho jata tha.
Wo document ke HAR click par fire karta hai — khali jagah, button, kuch bhi.

**Fix:** popunder ab page load par nahi chalta.

```
PEHLE:
  page khulta -> popunder script load -> har click par ad

AB:
  page khulta -> popunder script load NAHI hota
  user ad banner par click kare -> tab popunder chalta hai
  khali jagah click -> kuch nahi
  Next/Continue click -> kuch nahi
```

Code:

```js
document.addEventListener('click', function (e) {
  var t = e.target;
  while (t && t !== document.body) {
    if (t.classList && t.classList.contains('ad')) { firePop(); return; }
    t = t.parentNode;
  }
}, true);
```

Sirf `.ad` container ke andar click ho to popunder fire hota hai.

---

## 2. Next/Continue par ad khulna — BAND

Do layer ka guard:

1. `pointerdown` capture phase -> navigate pehle
2. `stopImmediatePropagation()` -> ad script ko event milta hi nahi

---

## 3. "Click the @d above and wait 15 seconds" nahi dikh raha tha

**Wajah:** maine article ko upar move kiya tha, text uske neeche chala gaya.
Page lamba hone ki wajah se text bahut neeche tha.

**Fix:** text aur button ab ads ke turant baad hain.

```
NAYA LAYOUT:
  [Banner 1]
  [Banner 2]
  "Click the @d above and wait 15 seconds"   <- yahan
  [Next ↓]                                    <- yahan
  ARTICLE (lamba)
  [Banner 3]
  [Banner 4]
  [Please wait...]
```

Pehli screen par hi text aur button dikhega.
Article neeche hai — page lamba rahega.

---

## Ads — kuch nahi toota

```
15 ads intact
m1..m7  Monetag popunder  (ab ad click par)
v1..v7  Monetag vignette  (page load par, full screen)
b1      Adsterra banner   (visible)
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

build: 2026-12-07-blog6
```

---

## Test

```
1. Short link kholo
   -> "Click the @d above and wait 15 seconds" turant dikhe

2. Khali jagah click karo
   -> Koi ad nahi khulega

3. Next dabao
   -> Ad nahi khulega, seedha next step

4. Ad banner par click karo
   -> Popunder khulega (ye intended hai)
```
