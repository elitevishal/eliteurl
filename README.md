# FIX 11 — code leak root se khatam

## Asli wajah

Pichhle fix mein maine popunder ko JS mein embed kiya tha.
Us code ke andar `<script>` aur `</script>` text tha.
Browser `</script>` dekh ke page ka main script band kar deta tha.
Baaki saara JS page par TEXT ban ke dikhta tha.

## Fix — poora deferral hata diya

Popunder wapas seedha HTML mein inline hota hai, jaise shuru mein tha.
Koi JS embed nahi, koi base64 nahi, koi `<script>` string nahi.

```
PEHLE (toota):
  POP_LIST -> JSON -> page ke script ke andar -> </script> -> TOOT GAYA

AB:
  adSlot() -> snippet seedha HTML mein -> bilkul safe
```

**Verify:** template mein `<script>` = 3, `</script>` = 3. Balanced.

---

## Layout — 4 ads upar, 2 neeche

```
B1   <- banner slot 1
B2   <- banner slot 2
B3   <- banner slot 3
B4   <- banner slot 4
VIG  <- vignette (full screen, close ke saath)

"Click the @d above and wait 15 seconds"
[Next ↓]

ARTICLE (lamba)

S1   <- banner slot 5
S2   <- banner slot 6
[Please wait...] -> [Continue]
```

---

## Kitne ads sach mein dikhenge

Tumhare paas abhi **1 Adsterra banner zone** hai.

| Ad type | Zones | Page par |
|---|---|---|
| Adsterra banner | 1 | 1 banner |
| Monetag vignette | 7 | 1 full-screen |
| Monetag popunder | 7 | 1 background tab |

**6 slot hain, banner 1 dikhega.**

Kyun: wahi ek zone 6 baar repeat hota hai. Adsterra ek hi baar render karta hai.

**6 banner chahiye to Adsterra mein 5 aur banner zones banao, codes bhejo.**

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
   -> Cloudflare -> Purge Everything
   -> Phone Chrome cache clear
```

---

## Verify

```
https://url.eliteofficial.in/api/health

build: 2026-12-07-blog11
```
