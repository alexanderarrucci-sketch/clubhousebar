# Clubhouse Sports Bar & Lounge — website

A one-page site for the bar on Avenue N, Brooklyn: name, hours, contact buttons, socials, a few photos.
Built with [Vite](https://vite.dev) and set up for Cloudflare Pages. **Nothing is deployed and no domain is connected.**

## Run it locally

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
```

## Editing

Everything you'd change is in `index.html`; look for `EDIT ME` comments. Colors and fonts are at the top of `src/style.css`.

**Photos:** put images in `public/photos/` and replace a placeholder `<div class="photo__slot">…</div>` with
`<img src="/photos/bar.jpg" alt="Clubhouse on a game night" />`.

## Before launch

The page currently shows **made-up placeholder details** so it looks finished: hours, the address 1234 Avenue N, the phone (718) 555-0100 (a number reserved for fiction), and Tue–Fri happy hour. Every one is marked `PLACEHOLDER` in `index.html`. Replace them all before going live.

- [ ] Phone number: the **Call** button (`href="tel:+1718…"`) and the Find us section
- [ ] Instagram handle: the **Instagram** button and the footer link
- [ ] Facebook link, or delete it
- [ ] Hours: set `data-hours="16:00-02:00"` (or `"closed"`) on each day in the Hours table header. The board, today's light and the "Open now" sign all update from those, in New York time.
- [ ] Street number
- [ ] Happy hour, or delete the Specials section
- [ ] Three photos (the strip swipes on phones)
- [ ] Add `streetAddress`, `telephone`, `openingHours` to the JSON-LD in `<head>`
- [ ] Make the Google Maps listing (Google Business Profile) match the site

## Deploying to Cloudflare Pages (only when approved)

- **Dashboard:** Workers & Pages → Create → Pages → connect this repo. Build command `npm run build`, output `dist`.
- **CLI:** `npm run build && npx wrangler pages deploy dist`

That gives a free `*.pages.dev` address. A custom domain is a separate, paid step.
