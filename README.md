# FIX 4 — Page lamba + click hijack band

## 1. Page chhota dikh raha tha

Article page ke NEECHE tha — next button ke baad.

```
PEHLE (order):
  ads
  "Click the ad above"
  [Next ↓]
  ads
  ARTICLE        <- yahan tha, neeche
  [Please wait]

AB (order):
  ads
  ARTICLE        <- ab UPAR hai
  ads
  "Scroll down and wait"
  [Next ↓]
  [Please wait]
```

Ab pehli screen par hi article dikhega — page lamba lagega.

---

## 2. Next/Continue par ad khul raha tha

Monetag popunder document ke har click par fire hota hai.
Button click bhi usi mein aa jata tha — ad khul jata tha.

**Fix:** button par capture-phase guard lagaya.

```js
[btn, nextBtn].forEach(function (el) {
  ['pointerdown','touchstart','mousedown','click'].forEach(function (ev) {
    el.addEventListener(ev, function (e) { e.stopPropagation(); }, true);
  });
});
```

Capture phase document se pehle chalta hai.
`stopPropagation()` se click document tak pahunchta hi nahi.

**Result:** button dabao -> ad nahi khulega, seedha next step.

---

## Ads — kuch nahi badla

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

Sirf 1 file.

---

## Verify

```
https://url.eliteofficial.in/api/health

build: 2026-12-07-blog3    <- ye dikhe = naya live
```

---

## Test

```
1. Short link kholo
   -> Article upar dikhna chahiye
   -> Page lamba

2. Neeche scroll karo
   -> [Next] button milega

3. Next dabao
   -> Ad NAHI khulna chahiye
   -> Seedha step 2 par jana chahiye

4. Ads check karo
   -> Popunder (background tab)
   -> Vignette (full screen + close)
   -> Banner
```

---

## AdSense approval — sach

```
Blog ready hai:
  21 articles, 5 legal pages, sitemap, schema

Par ye kaam abhi baaki hai:
  1. Search Console me sitemap submit
  2. URL Inspection -> Request Indexing
  3. 1-2 hafte indexing ka wait
  4. Phir AdSense apply

Approval Google deta hai — 2-4 hafte.
Guarantee nahi, par saari requirements poori hain.
```
