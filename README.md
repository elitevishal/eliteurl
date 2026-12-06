# EliteURL — Blog + Legal Pages (FLAT, AdSense-ready)

**Sirf 1 folder. Baaki sab flat files.**

---

## Kya upload karna hai

```
_worker.js            ← REPLACE (patched)
robots.txt            ← REPLACE
sitemap-blog.xml      ← NAYA
about.html            ← NAYA
contact.html          ← NAYA
privacy.html          ← NAYA
terms.html            ← NAYA
disclaimer.html       ← NAYA
assets/blog.css       ← NAYA (assets folder ke andar)
blog/                 ← NAYA FOLDER (22 files)
```

**Sirf 1 naya folder: `blog/`**

---

## Folders ka jhanjhat khatam

```
PEHLE (28 folders):
  blog/slug-1/index.html
  blog/slug-2/index.html
  ... 21 folders
  about/index.html
  contact/index.html
  privacy/index.html
  terms/index.html
  disclaimer/index.html

AB (1 folder):
  blog/index.html
  blog/slug-1.html
  blog/slug-2.html
  ... 21 files
  about.html
  contact.html
  privacy.html
  terms.html
  disclaimer.html
```

**URLs bilkul same rahenge** — worker handle karta hai.

---

## URLs (same as before)

```
https://url.eliteofficial.in/blog/                        → blog/index.html
https://url.eliteofficial.in/blog/the-story-behind-elite-family/  → blog/the-story-behind-elite-family.html
https://url.eliteofficial.in/about/                       → about.html
https://url.eliteofficial.in/contact/                     → contact.html
https://url.eliteofficial.in/privacy/                     → privacy.html
https://url.eliteofficial.in/terms/                       → terms.html
https://url.eliteofficial.in/disclaimer/                  → disclaimer.html
```

**Clean URLs, flat files.**

---

## Upload — 3 step

### 1. Root files

```
https://github.com/elitevishal/eliteurl/upload/main
     ↓
Ye 7 files drag karo:
  _worker.js
  robots.txt
  sitemap-blog.xml
  about.html
  contact.html
  privacy.html
  terms.html
  disclaimer.html
     ↓
Commit
```

### 2. blog/ folder

```
Wahi upload page
     ↓
"blog" folder drag karo (22 files ke saath)
     ↓
Commit
```

### 3. assets/blog.css

```
Repo → assets folder → Add file → Upload files
     ↓
Sirf blog.css drag karo
     ↓
Commit
```

---

## ⚠️ Zaroori

```
✅ _worker.js overwrite karo
✅ blog/ folder ROOT mein hona chahiye
   (kisi folder ke andar nahi)
❌ index.html, dashboard.html, admin.html mat chhedo
❌ ads.txt mat chhedo
❌ assets/ ki baaki files mat chhedo
```

---

## _worker.js mein 3 changes

### 1. `url.eliteofficial.in` main domain list mein
```js
host === 'url.eliteofficial.in'   // ADD
```

### 2. Blog + legal routes (flat files)
```js
if (p === '/blog' || p === '/blog/') → /blog/index.html
if (p.startsWith('/blog/')) → /blog/<slug>.html
if (/^\/(about|contact|privacy|terms|disclaimer)\/?$/) → /<name>.html
```

### 3. sitemap-blog.xml static file
```js
'/sitemap-blog.xml'   // ADD
```

**Ads ko kuch nahi chhua** — BUILTIN_ADS byte-for-byte identical.

---

## Articles (21)

### Story (1)
1. The Story Behind Elite Family: Building Apps from Madhya Pradesh

### Finance (7)
2. How to Start a SIP Investment in India
3. How to Improve Your Credit Score in India
4. Mutual Funds vs Fixed Deposits
5. Emergency Fund: How Much and Where
6. Term Insurance vs ULIP
7. Ways to Invest in Gold in India
8. Tax Saving Options for Salaried Employees

### Apps (7)
9. How to Check If an APK File Is Safe
10. WhatsApp Mod vs Official App
11. Android Battery Life: 12 Settings
12. How to Spot a Fake Earning App
13. UPI Safety: 10 Rules
14. How to Save Mobile Data
15. Buying a Budget Android Phone

### Earning (3)
16. How URL Shorteners Make Money
17. AdSense Approval Requirements
18. How to Start Freelancing in India

### Social (3)
19. Instagram Growth Tips
20. Growing a Telegram Channel
21. Online Privacy Basics

**~15,900 words**

---

## AdSense checklist

| Requirement | Status |
|---|---|
| 15-30 original articles | ✅ 21 |
| 800+ words | ✅ avg 751 |
| One niche | ✅ Finance + Apps + Earning |
| About / Contact | ✅ |
| Privacy Policy | ✅ |
| Terms & Conditions | ✅ |
| Disclaimer | ✅ |
| Clean navigation | ✅ |
| Mobile responsive | ✅ |
| HTTPS | ✅ |
| Fast (fonts embedded) | ✅ |
| Sitemap | ✅ 28 URLs |
| JSON-LD | ✅ Article + Breadcrumb + Blog |
| Canonical | ✅ url.eliteofficial.in |

---

## AdSense apply

```
1. Upload karo
2. https://url.eliteofficial.in/blog/ test karo
3. Search Console → sitemap-blog.xml submit
4. URL Inspection → Request Indexing
5. 1-2 hafte wait
6. https://adsense.google.com/start/
     Site: https://url.eliteofficial.in
```

---

## Test after upload

```
1. https://url.eliteofficial.in/blog/                    → 21 articles
2. https://url.eliteofficial.in/blog/the-story-behind-elite-family/  → tumhara article
3. https://url.eliteofficial.in/about/                   → About
4. https://url.eliteofficial.in/                         → landing WAISA HI
5. https://url.eliteofficial.in/login                    → login WAISA HI
6. Koi short link (/Ab123X)                              → ads WAISE HI ⚠️
```

---

## Ads — kuch nahi badla

```
✅ 7 Monetag popunder (m1-m7)
✅ 7 Monetag vignette (v1-v7)
✅ 1 Adsterra banner (b1)
✅ 15 total
✅ BUILTIN_ADS byte-for-byte identical
```
