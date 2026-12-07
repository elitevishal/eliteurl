# FIX 7 — code page par dikhna (asli bug)

## Kya hua tha

Meri galti. Popunder ka code page mein is tarah daala tha:

```
var POPQ = ${JSON.stringify(POP_LIST)};
```

Popunder snippet ke andar `<script>` aur `</script>` hote hain.
JSON string ke andar wo literal aa jate hain:

```
var POPQ = ["<script>(function(s){...})()</script>"];
```

Browser `<script>` tag ke andar `</script>` dekh leta hai
aur outer script wahin band kar deta hai.

**Result:**
```
Outer script toot gaya
     ↓
Baaki saara JS page par TEXT ban ke dikhne laga
     ↓
═══════════════════════════════════════
Isliye:
  • Code page par dikha
  • 15 second baad Next button nahi aaya (JS mar gaya)
  • Vignette ad nahi aaya (JS mar gaya)
═══════════════════════════════════════
```

Ek bug, teen problem.

---

## Fix

`<` ko `\u003c` mein badal diya:

```js
var POPQ = ${JSON.stringify(POP_LIST).replace(/</g, "\\u003c")};
```

Ab HTML mein aisa jata hai:

```
["\u003cscript>(function(s){...})()\u003c/script>"]
```

Koi literal `</script>` nahi — outer script safe.
JS jab parse karta hai to `\u003c` wapas `<` ban jata hai. Kaam same.

**Test kiya:** script blocks intact, code leak nahi.

---

## Ab kya sahi hoga

```
✅ 15 second baad Next button aayega
✅ Vignette ad (close button wala) aayega
✅ Code page par nahi dikhega
✅ Khali jagah click par ad nahi khulega
✅ Next/Continue par ad nahi khulega
✅ "Click the @d above and wait 15 seconds" dikhega
```

---

## Ads — kuch nahi toota

```
15 ads intact
m1..m7  Monetag popunder  (sirf ad click par)
v1..v7  Monetag vignette  (page load par, close button ke saath)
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

build: 2026-12-07-blog7
```

---

## Test

```
1. Short link kholo
   -> Code nahi dikhega
   -> "Click the @d above and wait 15 seconds" dikhega

2. 15 second wait karo
   -> Next button aayega

3. Next dabao
   -> Ad nahi khulega, seedha next step

4. Vignette ad
   -> Full screen ad aayega close button ke saath

5. Khali jagah click karo
   -> Koi ad nahi
```
