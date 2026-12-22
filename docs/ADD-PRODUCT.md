# Add a product (women's or men's)

The women's pages show "Coming soon" until at least one published product has `"collection": "women"`.
As soon as one exists, it appears on the home page ("New for her"), on `women.html`, in the category count,
and its product page switches to the rose theme. Nothing else needs to change.

## Steps

1. Put the photos in `jewels/` as `.webp` (a front photo on a plain background works best), for example
   `jewels/w01-pearl-studs.webp`.
2. Open `data/content.json` and add one entry to `"products"`. Copy this and fill in only what is true.
   Leave a field as `""` if you do not know it yet: the product page then asks customers to confirm it.

```json
{
  "id": "w01-pearl-studs",
  "collection": "women",
  "name": "NEEDED",
  "kind": "Earrings",
  "color": "Silver tone",
  "price": 0,
  "stockQuantity": 1,
  "description": "NEEDED",
  "image": "jewels/w01-pearl-studs.webp",
  "flat": "jewels/w01-pearl-studs.webp",
  "back": "",
  "metalType": "",
  "metalPurity": "",
  "gemstone": "",
  "weight": "",
  "dimensions": "",
  "availableSizes": "",
  "certification": "",
  "careInstructions": "",
  "published": true,
  "demo": false
}
```

   - `id`: lowercase letters, numbers and dashes, unique.
   - `kind`: Rings, Earrings, Necklaces, Pendants or Bracelets (the home page categories).
   - `color`: Silver tone, Gold tone or Rose tone (used by the Silver and Gold menu links).
   - `price`: whole rupees, e.g. `45000`. `0` shows "Price on discussion" and cannot be added to the bag.
   - `availableSizes`: rings only, e.g. `"8, 10, 12"`.
   - Only fill `certification` with a certificate you actually hold.
3. Check locally: `node server.mjs --publish`, then `node --test test/`.
4. On Vercel the live site reads `content.json` from Blob storage: replace `content.json` there with this file
   (Vercel dashboard, Storage, Blob). Commit the photos to the branch so they deploy.
