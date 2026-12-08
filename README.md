# BREW & BITES — Cafe QR Ordering + Retention System

Mobile-first cafe website built for selling to cafes/restaurants in India.
Customers order from their phone by scanning a table QR code. Orders appear
live in Admin. Every customer's number is saved for repeat business.

## How to run (2 minutes)

1. Install Node.js 18 or above (nodejs.org) — one time only.
2. Open this folder in a terminal / VS Code terminal.
3. Run:

```
node server.js
```

4. Open in browser:
   - Customer site:  http://localhost:3000
   - Table 5 QR view: http://localhost:3000/?table=5
   - Admin: open the site and tap **Admin** in the top bar (demo version has no password)

No `npm install` is needed — the server uses only Node.js built-in modules.
Data is saved in `data/db.json` (auto-created on first run with 22 demo menu items).
To reset demo data, delete `data/db.json` and restart.

## What is inside

| Part | What it does |
|---|---|
| Homepage | Premium coffee design, Most Loved items, story, loyalty offer |
| QR Ordering | Table 1–8 from the QR link, categories, search, size variants (250ml/350ml etc.), ADD + quantity, cart |
| Checkout | Only Name + Mobile + Instructions + Number of Guests. No login, no OTP |
| Call Waiter | One tap from the table page, alert appears in Admin |
| Order Tracking | Customer enters mobile number and sees live order status |
| Admin — Live Orders | Status flow Pending → Confirmed → Preparing → Ready → Served → Completed, auto-refresh every 5 sec |
| Admin — Menu | Add item, change availability (Hide/Show), delete item. Price changes reflect instantly |
| Admin — Customers | Auto-saved from every order: visits, total spent, stamp card (5th coffee free reward) |
| Admin — Come Back List | Customers away 21+ days, one-tap WhatsApp offer button |
| Admin — Settings | Cafe name, phone, WhatsApp, hours — resell the same code to the next cafe by only changing settings |
| Admin — Table QR Links | QR image for every table, ready to print and stick on tables |

## Files

```
server.js          Backend API + server (Node, no dependencies)
public/index.html  All pages: Home, Menu & Order, My Orders, Admin
public/app.js      Customer + Admin logic
public/styles.css  Mobile-first warm coffee design
data/db.json       Database file (auto-created, your orders/customers/menu live here)
```

## Server-side safety

Prices are recalculated on the server from the menu for every order —
a customer cannot change a price from the browser and get a cheaper bill.

## Next steps for production (paid version)

- Add admin login (password) before giving it to a real cafe
- Move data from db.json to MongoDB Atlas
- Add Razorpay test-mode payment for pickup/delivery orders
- Deploy: backend on Render, and point each cafe's domain to it

---
Demo brand: BREW & BITES • Tagline: Good Coffee. Great Food. Better Moments.

## v3 changes (Dec 8, 2026)
- Admin is hidden: no Admin button in the menu. Open it only via `/#admin` at the end of the site link, e.g. `https://your-site/#admin`.
- Admin login: default username `admin`, password `admin123`. Change it first in Admin > Change Admin Password (min 6 characters). All admin pages and admin API routes now need the login token.
- New look (v2): dark coffee hero with gold accents, serif headings, food thumbnails on the menu, "Why order from your table?" and "Visit Us" sections. QR ordering flow is unchanged.
- Fix: server now creates the `data/` folder on first run, so a fresh deploy works.

## v4 changes (Dec 8, 2026) — "less AI-generated" redesign
- Real photos everywhere (bundled in public/images/, free Unsplash photos, no hotlinking): hero cafe photo, story photo, and a real photo for every menu category + featured item. Emoji food icons removed from the customer side.
- Typography: Fraunces (display serif) + Inter (body) from Google Fonts, with Georgia/system fallbacks.
- Copy rewritten in a human voice: "Slow coffee, fast ordering." No generic slogans, no emoji in customer UI.
- Sticky bottom cart bar on mobile ("2 items • ₹240 — View order"), like real food apps.
- Veg mark is now a proper green-square symbol (CSS), not an empty span.
- Admin login + footer Staff Login link unchanged from v3.1. Server unchanged.

## v5 changes (Dec 8, 2026)
- Every menu item now has its own photo (22 items, 27 images total in public/images/) — no more shared category photos.
- All Hinglish removed — the whole site is English now.
- Admin redesigned: tabbed dashboard (Live Orders / Customers / Menu / Settings), stat cards, coloured status pills, menu rows with photos, and a proper labelled Add Item form. Menu rows also have an inline price edit (change price + Save).
- Server unchanged from v3.1 (admin login admin/admin123).
