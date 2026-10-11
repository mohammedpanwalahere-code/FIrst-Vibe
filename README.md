# Rozana

One hadith from Sahih al-Bukhari to memorize and one sunnah to practice every day, with a daily streak.
Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Files

- `index.html`: the page
- `style.css`: design (light and dark)
- `data.js`: the 30 hadith and 30 sunnahs. Add or change entries here.
- `app.js`: daily picks, streaks, backup

## Run it on your computer

Open `index.html` in a browser, or run `npx serve .` in this folder.

## Deploy to Vercel

### Option A: GitHub (best for updates)

1. Create a new GitHub repository and upload these files at the root of the repo.
2. Go to vercel.com, sign in, and choose **Add New > Project**.
3. Import the repository.
4. Leave **Framework Preset** as **Other**. Leave Build Command and Output Directory empty.
5. Click **Deploy**. You get a URL like `rozana-yourname.vercel.app`.

Every later `git push` redeploys automatically.

### Option B: Vercel CLI (fastest from a laptop)

```bash
npm install -g vercel
cd rozana
vercel          # first run: log in and accept the defaults
vercel --prod   # publish to your live URL
```

When asked, answer: link to existing project? **No**. Directory? **./**. Override settings? **No**.

### Add it to your phone's home screen

Open the Vercel URL in Chrome, tap the menu, then **Add to Home screen**.

## Good to know

- Progress is saved in the browser's local storage, per device. Clearing site data erases it. Use **Streak > Download backup** to keep a copy or move to another phone.
- A day resets at the device's own midnight.
- Before sharing widely, check hadith numbers against sunnah.com and have a trusted scholar review `data.js`.
- To sync across devices later, add a small backend such as Vercel KV or Supabase and replace `load()` and `save()` in `app.js`.
