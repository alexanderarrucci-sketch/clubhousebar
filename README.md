# Clubhouse Sports Bar & Lounge — website

Avenue N, Brooklyn. A static site built with [Vite](https://vite.dev), [Three.js](https://threejs.org) for the 3D hero, and [Lenis](https://lenis.darkroom.engineering) for smooth scrolling. It's set up for Cloudflare Pages, but **nothing is deployed and no domain is connected**.

## Run it locally

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve dist/ to check the production build
```

## Where things live

| What | File |
| --- | --- |
| All page copy, tonight's games, menu, events, visit info | `index.html` (look for `EDIT ME` comments) |
| Colors, type, layout | `src/style.css` (tokens at the top) |
| Smooth scroll, reveals, nav | `src/main.js` |
| The 3D props (tumbler, old fashioned, tap handle, baseball, puck, football, betting slip, remote) | `src/scene/objects.js` |
| Prop drift, amber trails, blur layers | `src/scene/layer.js`, `src/scene/hero.js` |
| Cloudflare headers / config | `public/_headers`, `wrangler.toml` |

The headline's lit "scoreboard bulb" letters are the `<span class="bulb" data-l="g">g</span>` spans in `index.html`. To light a different letter, move the span and update `data-l` to match.

### Adding real photos

Every photo spot is a `<figure class="photo ...">` with a `PHOTO SLOT` comment describing the shot. Put the image in `public/photos/` and swap the placeholder div for an image:

```html
<figure class="photo photo--wide">
  <img src="/photos/screen-wall.jpg" alt="The screen wall during a Rangers game" loading="lazy" />
</figure>
```

`photo--wide` is 3:2 and `photo--tall` is 4:5; the image is cropped to fill.

## Before launch: replace placeholders

- [ ] Street number (Visit → Where)
- [ ] Opening hours
- [ ] Phone number (use a `tel:` link)
- [ ] Tonight's games: the current listings are **sample data**
- [ ] Drinks menu: items are sample copy; add prices if wanted
- [ ] Events: days/times are sample
- [ ] Six photo slots
- [ ] Add `streetAddress`, `telephone`, `openingHours` to the JSON-LD in `<head>`
- [ ] Social links (none are on the page yet)

## Deploying to Cloudflare Pages (only when approved)

Not done yet, and nothing here runs on its own. When the owner says go, either:

- **Dashboard:** Cloudflare → Workers & Pages → Create → Pages → connect this GitHub repo. Build command `npm run build`, output directory `dist`.
- **CLI:** `npm run build && npx wrangler pages deploy dist`

That gives a free `*.pages.dev` URL. A custom domain is a separate, paid step.

## Motion and accessibility

- With "reduce motion" turned on, smooth scrolling, drifting props, trails and reveals are off; the hero shows a single still frame.
- The 3D layers pause when the hero is off screen or the tab is hidden, and render at lower resolution on phones.
- Without WebGL the canvases are removed and the headline stands alone.
