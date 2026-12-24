# LAHZA 2.0 — QA status and production backend requirements

## Changes included in this delivery

- Improved mobile layout for the five-step builder, including larger touch targets, safer spacing, and a sticky action row that respects device safe areas.
- The builder now moves keyboard focus to the first invalid field when validation fails.
- Current step and progress values are exposed to assistive technology.
- Photo selection is limited to six image files, each no larger than 5 MB. Invalid files are rejected; selected photos can be previewed and removed individually.
- The UI clearly explains that selected photos are local previews and are not uploaded or attached to WhatsApp automatically.
- Fixed duplicated broken-link copy on the gift page.
- Corrected gift-link privacy wording: anyone with the link can view it, and the payload is encoded rather than encrypted.
- Updated cache-busting versions for the changed frontend assets.

## Verified in this delivery

- JavaScript syntax checks pass for `site.js`, `site-late.js`, and `gift.js`.
- `index.html` and `gift.html` parse successfully and contain no duplicate IDs.
- All local assets referenced by the two main pages exist.
- All 15 design pages parse and their local referenced assets exist.

A full interactive device test could not be completed in this environment. Before public release, test on real iOS Safari and Android Chrome at 320, 360, 390, 430, 768, and desktop widths. Specifically test file selection/removal, all builder steps, gallery filters/viewer, Arabic/English, dark/light themes, QR generation, WhatsApp handoff, and valid/invalid gift links.

## Production features that cannot be honestly enabled by frontend-only files

The current site is static. The following require a real backend and service credentials:

1. Permanent gift records and stable gift URLs.
2. Private image upload and storage, with file-size/type validation and access rules.
3. Secure editing and deletion of a gift after creation.
4. Admin authentication and order-management dashboard.
5. Payment initiation, webhook verification, refunds, and payment status.
6. Rate limiting, abuse protection, server-side validation, logging, and backups.

## Suggested implementation on the existing Cloudflare Pages deployment

The current public preview uses Cloudflare Pages, so a compatible production architecture could be:

- Cloudflare Pages Functions for API endpoints.
- Cloudflare D1 for gifts, orders, payment status, and audit metadata.
- Cloudflare R2 for uploaded images.
- Short random public gift IDs; never place the full gift payload in a query string or hash.
- Signed upload URLs or authenticated upload endpoints; verify MIME type and actual file signature server-side.
- Admin-only routes protected by an authentication provider and role checks.
- A payment provider selected for the business's Egyptian merchant account. Payment must be confirmed by a verified server webhook, never by a browser redirect alone.

### Suggested data entities

- `gifts`: id, public_token_hash, recipient_name, sender_name, message, occasion, experience, theme, scheduled_open_at, created_at, updated_at, status.
- `gift_media`: id, gift_id, object_key, mime_type, byte_size, sort_order, created_at.
- `orders`: id, gift_id, customer_contact, status, quoted_amount, currency, created_at, updated_at.
- `payments`: id, order_id, provider, provider_reference, amount, currency, status, verified_at, created_at.
- `admin_users`: managed by the chosen identity provider; do not store plaintext passwords.

### API outline

- `POST /api/gifts` — validate and create a gift draft.
- `GET /api/gifts/:publicId` — return only fields intended for the recipient.
- `PATCH /api/gifts/:id` — edit a draft after owner verification.
- `DELETE /api/gifts/:id` — delete a gift and schedule associated media deletion.
- `POST /api/gifts/:id/uploads` — issue a restricted upload authorization.
- `POST /api/orders` — create an order linked to a gift.
- `POST /api/payments/checkout` — create a payment session on the server.
- `POST /api/payments/webhook` — verify provider signature and update payment status idempotently.
- `/admin/*` — authenticated order and gift management interface.

## Decisions required before enabling production backend

- Confirm that Cloudflare Pages is the intended production host and that D1/R2 can be enabled on the account.
- Choose the payment provider and confirm the merchant account is approved for live payments.
- Confirm the customer-support WhatsApp number and order workflow.
- Define gift privacy: unlisted public link, optional passcode, or recipient verification.
- Define retention/deletion rules for uploaded photos and customer messages.

No payment credentials, account permissions, or database resources were present in the supplied ZIP, so no live payment or server-side storage has been activated in this delivery.
