# FilmSoo — একবার পোস্ট, সব জায়গায় সিঙ্ক (Vercel + WordPress + Blogspot)

এই গাইডটা শুধু তোমার (সাইটের মালিকের) জন্য। ধীরে ধীরে, একটা একটা করে ধাপ শেষ করো। কোথাও আটকে গেলে স্ক্রিনশট পাঠিও।

---

## ১. কোন ফাইল কোথায় যাবে (আগে এটা বুঝে নাও)

| ফাইল | কোথায় যাবে | কীভাবে |
|---|---|---|
| **এই সোর্স কোড (zip)** | তোমার GitHub রিপো → Vercel (filmsoo.vercel.app) | zip খুলে ফাইলগুলো দিয়ে GitHub রিপোর পুরোনো ফাইল replace করো, তারপর Vercel নিজে থেকে redeploy করবে (অথবা Vercel Dashboard → Deployments → Redeploy) |
| **WordPress প্লাগইন zip** (আলাদা ফাইল, Muse দেবে) | moviepeck.gt.tc-এর WordPress | WP Admin → Plugins → Add New → Upload Plugin → zip আপলোড → Activate |
| **Blogspot** | কোনো ফাইল আপলোড নেই | শুধু Google Cloud থেকে ৪টা গোপন মান (env var) Vercel-এ বসাতে হবে — নিচে ধাপে ধাপে আছে |

**ক্রম (order):** প্রথমে এই সোর্স GitHub-এ দিয়ে Vercel redeploy করো → তারপর WordPress প্লাগইন বসাও → শেষে Blogspot-এর env var বসিয়ে আবার redeploy করো। Blogspot পরে করলেও সমস্যা নেই; env var না থাকলে Blogspot সিঙ্ক নিজে থেকেই বন্ধ থাকে, বাকি সব আগের মতোই চলে।

> ⚠️ **সতর্কতা:** এই সোর্স কোড/zip **কখনো থিমের ক্রেতাদের দিও না**। এর ভিতরে (`src/lib/types.ts`) তোমার নিজের Adsterra বিজ্ঞাপনের কোড বসানো আছে। ক্রেতাদের জন্য শুধু লাইসেন্সসহ থিম zip-টাই যাবে, এটা নয়।

---

## ২. সিঙ্কটা কীভাবে কাজ করে

- **Vercel অ্যাডমিনই মাস্টার।** তুমি শুধু filmsoo.vercel.app-এর অ্যাডমিনে একবার মুভি পোস্ট/এডিট করবে। WordPress বা Blogspot-এ আলাদা করে কিছু পোস্ট করতে হবে না।
- **WordPress (moviepeck.gt.tc) টেনে নেয় (pull):** প্লাগইনটা Vercel সাইটের `GET /api/sync/movies` ঠিকানা থেকে সব published মুভির তালিকা পড়ে নিজের সাইটে মিলিয়ে নেয়। তাই WordPress-এ নতুন মুভি দেখাতে একটু দেরি হতে পারে (প্লাগইন কতক্ষণ পরপর চেক করে, তার ওপর নির্ভর করে) — এটা স্বাভাবিক, ভাঙা কিছু নয়।
- **Blogspot-এ ঠেলে পাঠানো হয় (push):** অ্যাডমিনে মুভি save করার সঙ্গে সঙ্গেই Vercel সার্ভার Blogger API দিয়ে Blogspot-এ পোস্ট তৈরি/আপডেট করে দেয়। একটা মুভির জন্য Blogspot-এ সবসময় একটাই পোস্ট থাকে — এডিট করলে সেই পোস্টটাই আপডেট হয়, নতুন ডুপ্লিকেট পোস্ট হয় না।
- **Draft / Delete:** মুভি draft করলে বা delete করলে Blogspot পোস্টটা মুছে যায়, আর WordPress-এর তালিকা থেকেও সরে যায় (পরের pull-এ)। Draft মুভি কখনোই বাইরে যায় না।
- **Blogspot ব্যর্থ হলে:** Google-এর সার্ভার ডাউন থাকলে বা টোকেনের মেয়াদ শেষ হলে, অ্যাডমিনে save তবুও সফল হবে — মুভি Vercel-এ ঠিকঠাক সেভ হবে, শুধু Blogspot-এ যাবে না। সমস্যা ঠিক হলে নিচের "সব আবার সিঙ্ক" (resync) চালালেই বাকিগুলো চলে যাবে।

---

## ৩. Blogspot সেটআপ — Google Cloud (ফোন থেকেই করা যাবে)

Blogspot-এর ঠিকানা (blog address) এখনো দেওয়া হয়নি — ঠিকানা লাগবে না, শুধু নিচের **Blog ID**-টা লাগবে। পুরো কাজটা ব্রাউজারে হবে। যে Google অ্যাকাউন্ট দিয়ে Blogspot ব্লগটা তৈরি, **সব জায়গায় সেই একই অ্যাকাউন্ট** ব্যবহার করো।

### ধাপ ১ — Google Cloud প্রজেক্ট তৈরি
1. ব্রাউজারে যাও: **console.cloud.google.com**
2. ব্লগের মালিক Google অ্যাকাউন্ট দিয়ে লগইন করো।
3. উপরে প্রজেক্টের নামের জায়গায় ক্লিক → **New Project** → নাম দাও যেমন `filmsoo-blogger` → **Create**।
4. তৈরি হলে সেই প্রজেক্টটাই সিলেক্ট করা আছে কিনা দেখে নাও।

### ধাপ ২ — Blogger API চালু করা
1. উপরের সার্চ বাক্সে লেখো **Blogger API v3** → ফলাফলে ক্লিক করো।
2. **Enable** বাটনে ক্লিক করো।

### ধাপ ৩ — OAuth consent screen
1. বাম মেনু (☰) → **APIs & Services → OAuth consent screen** (কোথাও "Google Auth Platform" নামেও থাকতে পারে)।
2. User type: **External** সিলেক্ট করে **Create / Get started**।
3. App name দাও (যেমন `FilmSoo Sync`), নিজের ইমেইল দাও যেখানে চায়, সেভ করে এগিয়ে যাও।
4. **Test users** অংশে **Add users** → নিজের (ব্লগ মালিকের) ইমেইল যোগ করো। এটা না করলে পরে authorize করা যাবে না।

### ধাপ ৪ — OAuth Client ID তৈরি
1. **APIs & Services → Credentials → + Create Credentials → OAuth client ID**।
2. Application type: **Web application**। নাম দাও যেমন `filmsoo-blogger-sync`।
3. **Authorized redirect URIs**-এ **Add URI** করে হুবহু এইটা বসাও:
   `https://developers.google.com/oauthplayground`
4. **Create** → একটা বাক্সে **Client ID** আর **Client Secret** দেখাবে। দুটোই কোথাও নিরাপদে নোট করে রাখো (নিজের নোট অ্যাপে)। **কাউকে পাঠিও না, চ্যাটে দিও না, GitHub-এ তুলো না।**

### ধাপ ৫ — OAuth Playground থেকে Refresh Token নেওয়া
1. ব্রাউজারে যাও: **developers.google.com/oauthplayground**
2. ডানদিকে উপরে **গিয়ার (⚙) আইকনে** ক্লিক → **Use your own OAuth credentials**-এ টিক দাও → ধাপ ৪-এর **Client ID** আর **Client Secret** বসাও → Close।
3. বামদিকে **Step 1**-এর বাক্সে scope হিসেবে হুবহু এইটা লেখো:
   `https://www.googleapis.com/auth/blogger`
4. **Authorize APIs** → ব্লগ মালিকের Google অ্যাকাউন্ট সিলেক্ট করো। "Google hasn't verified this app" ধরনের সতর্কতা এলে **Advanced → Go to … (unsafe)** দিয়ে এগিয়ে যাও (এটা তোমার নিজেরই অ্যাপ, তাই ঠিক আছে) → অনুমতি দাও (Allow/Continue)।
5. ফিরে এলে **Step 2**-তে **Exchange authorization code for tokens** বাটনে ক্লিক করো।
6. নিচে **Refresh token** দেখাবে — সেটা কপি করে নিরাপদে নোট রাখো। এটাই সবচেয়ে গোপন জিনিস; কারো সঙ্গে শেয়ার করো না।

### ধাপ ৬ — Blog ID বের করা
1. **blogger.com**-এ গিয়ে তোমার ব্লগটা খোলো।
2. ব্রাউজারের ঠিকানা (URL) দেখো — এমন দেখাবে: `blogger.com/blog/posts/1234567890123456789` — শেষের বড় সংখ্যাটাই **Blog ID**।
3. না পেলে: Blogger → **Settings** → নিচের দিকে Blog ID পাওয়া যায়।

---

## ৪. Vercel-এ env var বসানো

1. **vercel.com** → তোমার FilmSoo প্রজেক্ট → **Settings → Environment Variables**।
2. নিচের ৪টা একটা একটা করে যোগ করো (নাম হুবহু এই বানানে, মান নিজের নোট থেকে):

   | নাম | মান |
   |---|---|
   | `BLOGGER_BLOG_ID` | ধাপ ৬-এর Blog ID |
   | `GOOGLE_CLIENT_ID` | ধাপ ৪-এর Client ID |
   | `GOOGLE_CLIENT_SECRET` | ধাপ ৪-এর Client Secret |
   | `GOOGLE_REFRESH_TOKEN` | ধাপ ৫-এর Refresh Token |

3. Environment: **Production** (চাইলে Preview-ও) সিলেক্ট করে Save।
4. **Redeploy করো** (Deployments → সর্বশেষটার পাশে ⋯ → Redeploy)। Env var যোগ করার পর redeploy না করলে নতুন মান কাজ করবে না।

> 🔒 এই ৪টা মান **শুধু Vercel-এর Environment Variables-এই** থাকবে। চ্যাটে পাঠিও না, GitHub-এ তুলো না, কোডে লিখো না। ভুল করে কোথাও প্রকাশ হয়ে গেলে Google Cloud থেকে client secret reset করে নতুন refresh token নিতে হবে।

---

## ৫. টেস্ট করা

1. অ্যাডমিনে একটা **টেস্ট মুভি** published করে save করো (বা আগের একটা মুভি সামান্য এডিট করে save করো)।
2. Blogspot ব্লগটা খুলে দেখো — পোস্ট এসেছে কিনা: পোস্টার, বিবরণ, ডাউনলোড বাটন, "More on FilmSoo" লিংকসহ।
3. একই মুভি আবার এডিট করে save করো — Blogspot-এ **একই পোস্ট আপডেট** হবে, নতুন পোস্ট তৈরি হবে না।
4. মুভিটা draft করে save করো — Blogspot পোস্ট মুছে যাবে। আবার published করলে আবার আসবে।
5. WordPress সাইটে (moviepeck.gt.tc) কিছুক্ষণ পর মুভিটা দেখা যাবে (pull-এর দেরির কারণে সঙ্গে সঙ্গে নাও আসতে পারে)।

---

## ৬. সব মুভি একবারে আবার সিঙ্ক (resync)

Blogspot প্রথমবার যুক্ত করার পর আগের সব মুভি একসঙ্গে পাঠাতে, বা কোনো কারণে কিছু মুভি Blogspot-এ না গেলে, এই resync চালাও:

1. কম্পিউটার/ফোনের ব্রাউজারে **অ্যাডমিন হিসেবে লগইন** করা অবস্থায় filmsoo.vercel.app খোলো।
2. ব্রাউজারের **Developer Console** খোলো (কম্পিউটারে F12 বা Ctrl+Shift+J; ফোনে কঠিন হলে কম্পিউটার থেকে করো, অথবা Muse-কে বলো)।
3. নিচের লাইনটা কপি করে console-এ পেস্ট করে Enter দাও:

   ```js
   fetch('/api/admin/sync/blogger', { method: 'POST' }).then(r => r.json()).then(console.log)
   ```

4. ফলাফলে দেখবে: মোট কয়টা (`total`), কয়টা সফল (`ok`), কয়টা ব্যর্থ (`failed`), আর প্রতিটার তালিকা (`results`)। ব্যর্থগুলোর পাশে কারণ (`error`) লেখা থাকবে।
5. শুধু সেটআপ ঠিক আছে কিনা দেখতে চাইলে:

   ```js
   fetch('/api/admin/sync/blogger').then(r => r.json()).then(console.log)
   ```

   `configured: true` মানে ৪টা env var-ই বসানো আছে। `missing`-এ যেগুলোর নাম থাকবে, সেগুলো এখনো বসানো হয়নি।

---

## ৭. সীমাবদ্ধতা — যা জানা দরকার

- **Refresh token-এর মেয়াদ (সবচেয়ে গুরুত্বপূর্ণ):** OAuth consent screen যদি **"Testing"** অবস্থায় থাকে, Google test user-দের refresh token **প্রায় ৭ দিন পর মেয়াদ শেষ** হয়ে যেতে পারে। তখন Blogspot সিঙ্ক হঠাৎ বন্ধ হয়ে যাবে (অ্যাডমিন save তবু চলবে)। সমাধান দুটো: হয় consent screen **Publish** করে দাও (OAuth consent screen → Publish app; নিজের একটা অ্যাকাউন্টের জন্য সাধারণত verification ছাড়াই চলে), নয়তো সিঙ্ক বন্ধ হলে ধাপ ৫ আবার করে নতুন refresh token নিয়ে Vercel-এ বদলে redeploy করো। টোকেন revoke করলেও একইভাবে আবার নিতে হবে।
- **Blogger API quota:** Google প্রতিদিন নির্দিষ্ট সংখ্যক API call-এর সীমা দেয়। স্বাভাবিক ব্যবহারে (দিনে কয়েকটা মুভি) সমস্যা হবে না। শত শত মুভি নিয়ে বারবার resync চালালে সীমায় আটকাতে পারে — তখন পরদিন আবার চালালেই হবে।
- **WordPress-এ দেরি:** WordPress নিজে থেকে টেনে নেয় বলে নতুন/বদলানো মুভি সেখানে দেখাতে কিছুটা সময় লাগতে পারে। Vercel আর Blogspot-এ সঙ্গে সঙ্গেই হয়।
- **Blogspot পোস্ট হাতে এডিট করো না:** Blogspot-এ সরাসরি পোস্ট বদলালে পরের অ্যাডমিন save-এ সেটা Vercel-এর তথ্য দিয়ে overwrite হয়ে যাবে। সব বদল Vercel অ্যাডমিন থেকেই করো। Blogspot পোস্ট হাতে delete করে ফেললেও সমস্যা নেই — পরের save/resync-এ নতুন করে তৈরি হয়ে যাবে।
- **একদিকের সিঙ্ক:** WordPress বা Blogspot-এ করা বদল Vercel-এ ফিরে আসে না। Vercel-ই সবসময় আসল (master)।

---

## ৮. সমস্যা হলে

| লক্ষণ | সম্ভাব্য কারণ ও সমাধান |
|---|---|
| Blogspot-এ কিছুই যাচ্ছে না | env var বসানো হয়নি বা redeploy হয়নি। ধারা ৬-এর দ্বিতীয় fetch দিয়ে `configured`/`missing` দেখো। |
| আগে চলত, হঠাৎ বন্ধ | Refresh token-এর মেয়াদ শেষ (Testing অবস্থায় ~৭ দিন)। ধারা ৭ দেখো — consent screen Publish করো অথবা নতুন token নাও। |
| Resync-এ `error`-এ 401/403 | ভুল অ্যাকাউন্টের token, বা Blogger API Enable করা হয়নি, বা Blog ID ভুল। ধাপ ২, ৫, ৬ আবার মিলিয়ে দেখো। |
| WordPress-এ মুভি আসছে না | Pull-এর দেরি হতে পারে; প্লাগইনের সেটিংসে Vercel-এর ঠিকানা ঠিক আছে কিনা দেখো। ব্রাউজারে `https://filmsoo.vercel.app/api/sync/movies` খুললে মুভির তালিকা দেখা উচিত। |

কিছু বুঝতে না পারলে স্ক্রিনশটসহ Muse-কে জানিও — তবে **Client Secret বা Refresh Token কখনো স্ক্রিনশটে/চ্যাটে দিও না**।
