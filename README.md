# FIX 9 — layout pahle jaisa

## Layout ab bilkul pahle jaisa

```
${B1}        <- banner slot 1
${B2}        <- banner slot 2
${P1}        <- popunder slot (khali, kyunki popunder ab ad-click par)
${VIG}       <- vignette (full screen, close button ke saath)

"Click the @d above and wait 15 seconds"
[Next ↓]

${B3}        <- banner slot 3
${B4}        <- banner slot 4

ARTICLE (c1, c2, c3)

${S1}        <- banner slot 5
${S2}        <- banner slot 6
[Please wait...] -> [Continue]
```

Ye wahi order hai jo pehle tha.

---

## Ek page par kitne ads dikhte hain — sach

Tumhare paas abhi **1 Adsterra banner zone** hai.

| Ad type | Kitne hain | Page par kya hota hai |
|---|---|---|
| Adsterra banner | 1 zone | 1 banner dikhta hai |
| Monetag vignette | 7 | 1 full-screen ad (close button ke saath) |
| Monetag popunder | 7 | 1 background tab (ad click par) |

**Page par 6 banner SLOT hain, par banner sirf 1 dikhta hai.**

Kyun: wahi ek zone 6 baar repeat hota hai. Adsterra ek hi baar render karta hai.

---

## 6 banner dikhane ke liye kya chahiye

Adsterra mein 6 alag banner zones banao:

```
publishers.adsterra.com
   -> Websites -> site chuno
   -> Add new ad unit
   -> Banner 300x250
   -> Name: Banner 1
   -> Create -> code copy
   -> Repeat: Banner 2, 3, 4, 5, 6
```

Har zone ka code alag hoga. Saare 6 codes bhejo.
Main BUILTIN_ADS mein daal dunga.

**Tab:** 6 banner dikhenge, 6 slot bhar jayenge.

---

## Ads — kuch nahi toota

```
15 ads intact
m1..m7  Monetag popunder
v1..v7  Monetag vignette
b1      Adsterra banner
```

---

## Upload

```
https://github.com/elitevishal/eliteurl/upload/main
   -> _worker.js  REPLACE
   -> Commit
   -> Cloudflare -> Purge Everything
   -> Phone browser cache clear
```

---

## Verify

```
https://url.eliteofficial.in/api/health

build: 2026-12-07-blog10
```
