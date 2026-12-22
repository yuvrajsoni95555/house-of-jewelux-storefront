# House of Jewelux jewellery storefront

Static jewellery site (GitHub Pages or Vercel). No build step.

- `index.html`: women-first home. `women.html` and `men.html`: the two collection pages. The men's showcase hero (`jewels/`) now lives on `men.html`.
- `theme.css`: every colour, in one place. Home (ivory) is the default; `data-theme="women"` and `data-theme="men"` switch palettes. Product pages follow the product's `collection`.
- Adding a women's (or men's) piece: see `docs/ADD-PRODUCT.md`.
- `data/content.json`: products, journal posts, settings. Publish with `node server.mjs --publish`.
- The legacy storefront owner panel has been retired. Staff access is through HQ.
- Tests: `node --test "test/*.mjs"`

## Not live yet

- Online payments are not connected. See Checkout order requests for the review flow.
- Legal pages, GST, shipping charges and material details need owner input.
- On Vercel, content comes from Blob storage: replace `content.json` there.

## Online checkout setup

Checkout uses hosted Razorpay Payment Links. The server checks catalogue prices,
reserves stock in private Blob storage and checks the payment link against
Razorpay before marking the order paid. India shipping is free. The final
price uses the business's approved 3% GST treatment.

1. Set server-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RESEND_API_KEY`
   and `ORDER_EMAIL_FROM` in Vercel. Verify the sender in Resend. Production
   requires live Razorpay keys. Preview requires test keys and an explicit
   `CHECKOUT_ORIGIN` matching the preview URL.
2. Set `CHECKOUT_GST_MODE` to `included` or `added` after agreeing how the
   confirmed prices should appear on the invoice. Confirm the applicable
   classification and the invoice setup before accepting payments.
3. Set a random server-only `CHECKOUT_WEBHOOK_TOKEN` of at least 32 characters.
   Register `/api/payment-webhook?token=<token>` with Razorpay for payment link
   paid, expired and cancelled events. The endpoint retrieves payment status
   from Razorpay. Configure creation-rate limits on `POST /api/checkout`.
4. Use test keys in a preview deployment to verify pending and paid states,
   inventory holds, webhook delivery, confirmation email, and order handoff
   to staff. Set `ONLINE_CHECKOUT_ENABLED=true` in production only once those
   checks and the production merchant setup are complete.

The order records, including shipping details, are in the private Blob store.
Keep access restricted to fulfilment staff. The production ledger is
`online-orders/production.json`. Keep a stalled reservation until the payment
provider confirms that its link never existed or can no longer be paid.

Workshop video (home page): add `assets/making.mp4` (muted loop) and `assets/making-poster.webp`. The section stays hidden until the video file exists.
