# Secure Question Paper Viewer — NY BOTS

An animated, key-locked viewer for a 75-question paper, built with Next.js and
Framer Motion, designed to deploy on Vercel.

Developed by **NY BOTS** — Owner: **Nischay**

---

## How the security actually works

Unlike a static HTML file, this is a real client/server app:

- The access key (`NISCHAY` by default) is checked **on the server**
  (`app/api/unlock/route.js`), never inside the JavaScript sent to the
  browser. It's not in view-source anywhere.
- On a correct key, the server issues a signed, `httpOnly` session cookie
  (HMAC-SHA256, see `lib/auth.js`). The browser can't read or forge it.
- Every question image is served through `app/api/image/[id]/route.js`,
  which checks that signed cookie **before** returning any image bytes.
  Without a valid session, the endpoint returns `401 Unauthorized` — the
  images are not sitting in a public folder and cannot be fetched or
  guessed at directly.
- On top of that server-side gate, the UI also disables right-click,
  drag-saving, copy/cut, common devtools shortcuts, and has a basic
  devtools-open heuristic.

**Honest limitation:** once a real session is unlocked, the browser is by
definition receiving actual image bytes to display them, so a logged-in
user can still save what's on their own screen (browser devtools network
tab, screenshots, etc.) — no client-facing app can prevent that. What this
setup *does* guarantee is that **nobody gets the images at all without the
correct key**, checked server-side, which is the meaningful difference from
a static/offline file.

---

## Project structure

```
app/
  page.js                  → lock screen + animated viewer (client component)
  layout.js                → root layout, fonts, metadata
  globals.css               → Tailwind + cyber/OSINT visual effects
  api/
    unlock/route.js         → verifies key, issues signed cookie
    status/route.js         → checks if current session is valid
    logout/route.js         → clears the session cookie
    image/[id]/route.js     → serves one question image, auth-gated
lib/
  auth.js                   → key check + HMAC session token logic
data/
  images.json                → all 75 question images, base64-encoded
```

---

## 1. Local setup

```bash
npm install
cp .env.example .env.local
# edit .env.local — set ACCESS_KEY and generate a real SESSION_SECRET:
openssl rand -hex 32
npm run dev
```

Visit `http://localhost:3000`, enter the key, and you're in.

---

## 2. Deploy to Vercel

### Option A — Vercel CLI
```bash
npm i -g vercel
vercel login
vercel
# then set env vars when prompted, or via the dashboard (step below)
vercel --prod
```

### Option B — GitHub + Vercel dashboard
1. Push this folder to a new GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new), import the repo.
3. Before deploying (or right after, then redeploy), go to
   **Project → Settings → Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `ACCESS_KEY` | `NISCHAY` (or whatever key you want) |
   | `SESSION_SECRET` | a long random string (`openssl rand -hex 32`) |

4. Deploy. That's it — Vercel builds and hosts it on HTTPS automatically,
   which is required for the `secure` cookie flag to work.

---

## 3. Changing the key later

Just update the `ACCESS_KEY` environment variable in the Vercel dashboard
and redeploy (or it takes effect on the next cold start) — no code changes
needed.

## 4. Rotating images

Regenerate `data/images.json` as a flat object mapping question number
(as a string) to a base64-encoded JPEG string, e.g. `{ "1": "/9j/4AAQ...", "2": "..." }`.
