# Responsors

Where Creators Meet Sponsors. Single-page app hosted on GitHub Pages.

## Structure
```
responsors-site/
├── index.html          <- page shell, header, footer, dialogs
├── 404.html
├── css/style.css       <- all styling (palette variables at the top)
├── js/app.js           <- data and logic
├── js/views.js         <- screens and components
├── js/addons.js        <- owner prices, one-time usernames, payment help, find people
├── js/spatial.js       <- pointer depth and screen transitions
├── js/bg.js            <- animated contour-line background (canvas)
├── images/, logo/, fonts/, download/
├── manifest.webmanifest, robots.txt, sitemap.xml
└── .github/workflows/pages.yml
```

## Deploy
1. Create a GitHub repo and upload the CONTENTS of this folder (index.html at the root).
2. Settings -> Pages -> Source: "Deploy from a branch" -> `main` / `(root)` -> Save.
3. Open https://USERNAME.github.io/REPO-NAME/ after 1-2 minutes.

## After deploying
Replace `YOUR-USERNAME` and `YOUR-REPO-NAME` in `robots.txt` and `sitemap.xml`.

## Notes
- Only the Sora and Figtree fonts load from Google Fonts; system fonts are used if they cannot load.
- Data is saved in each visitor's browser (localStorage), not shared between users.

## Owner tools
- Owner accounts are listed in `OWNER_EMAILS` (js/app.js).
- Owners see Remove / Set Offline buttons on every want and offer card, plus the Owner panel.
- **Revenue** page: total revenue, plans bought (daily / weekly / monthly), payment log, and the payout address form (UPI, PayPal, bank, wallet).
- Revenue page also has Logs & storage switches (payment log on/off, save payout details on/off), plus erase log, reset revenue and wipe-all buttons.
- Payments are simulated and everything is stored in the browser (localStorage). A backend + real gateway is needed for real money and site-wide removals.
