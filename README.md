# House of Jewelux jewellery storefront

Static jewellery site (GitHub Pages or Vercel). No build step.

- `jewellery.html` and `jewels/`: the jewellery edit. Do not change.
- `data/content.json`: products, journal posts, settings. Publish with `node server.mjs --publish`.
- The legacy storefront owner panel has been retired. Staff access is through HQ.
- Tests: `node --test "test/*.mjs"`

## Not live yet

- Online payments are not connected. See Checkout order requests for the review flow.
- Legal pages, GST, shipping charges and material details need owner input.
- On Vercel, content comes from Blob storage: replace `content.json` there.

## Checkout order requests

Checkout can accept unpaid requests for manual review. The Vercel handler stores
each request in private Blob storage under orders/ and shows an acknowledgement
only after storage succeeds. Orders are subject to availability and a final
quote. The subtotal excludes pending shipping and taxes.

Before enabling requests, confirm the review workflow, access and retention for
private order records, shipping and taxes, and the verified Resend sender. Set
ORDER_EMAIL_FROM and RESEND_API_KEY as server-only production variables, configure
abuse controls for the public endpoint, and verify the flow in a non-production
environment. Set CHECKOUT_REQUESTS_ENABLED=true only when ready to accept real
requests. This flow does not collect payments.
