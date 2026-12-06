# Gullak 🪙

A simple money tracker for India. Set a monthly budget, log spending in seconds, read bills item by item with AI, see who pays you what, and get honest reviews of your month.

## Get the app

**Android:** open the [latest release](../../releases/latest) on your phone, tap **Gullak.apk**, and install it. If Chrome asks, allow "Install unknown apps" first.

**iPhone or any browser:** open the web version at **https://asimsahilk-debug.github.io/money-app-Gullak/**, then use **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android Chrome). The web version can't read SMS, but you can paste messages in.

Updates: the app tells you when a new version is out. Install it over the old one and your data stays.

## What it does
- **Home:** what's left in your gullak this month, safe to spend today, quick add (from bill, type it, your two most-used), this week's spending, earnings by source
- **Add:** the phone keyboard opens straight away, most-used shortcuts, suggestions as you type, your own categories, need/want, business/personal, how you paid, receipt photos
- **From bill (AI):** pick a photo, screenshot or PDF, take a picture, or share a bill to Gullak from any app. Gemini reads every item and price; you can edit, remove or add anything before it's saved as one entry with the items inside
- **Type it (AI):** write "chai 20, auto 60, kal swiggy pe 450" and get three entries
- **Earnings:** each client or source gets its own color, with monthly totals, a 6-month view, average per month, last payment and a "paying late" flag
- **Insights:** spending by category with limits, what you actually buy (from bills), wants %, no-spend days, subscriptions, how you paid, last 6 months, biggest expenses
- **Reviews (AI):** an honest review of any month, and ask questions about your own money
- **Lent and borrowed, subscriptions, backup and restore, CSV export and import, optional [Google Sheet backup](SETUP-SHEET.md), paste bank SMS to add payments**

AI features use Google Gemini with your own free key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (Settings → AI bill reading). Everything else works without it.

## Privacy
Your data is stored only on your phone. Bills, typed notes and questions you send to the AI go to Google Gemini under your own key; on the free tier Google may use them to improve its products. Google Sheet backup, if you turn it on, goes to your own sheet. There are no accounts, no Gullak servers and no tracking.

## How it's built
- `www/index.html` loads `www/app.css` (the clay design, light and dark) and `www/app.js` (all app logic). No framework
- `android/` holds the Android wrapper ([Capacitor](https://capacitorjs.com)) with two small native plugins in `android/app/src/main/java/in/gullak/app/`: `ShareInPlugin.java` (bills shared from other apps) and `SmsReaderPlugin.java`
- `tools/icons.py` draws the app icon and splash screen
- `.github/workflows/build.yml` runs on every push to `main`: it builds a signed APK, publishes it as a new release, and updates the web version on GitHub Pages
- `sheet/Code.gs` is the optional Google Sheet backup script

To change the app, edit the files in `www/` and push to `main`. GitHub builds and publishes the new version in about 10 minutes.
