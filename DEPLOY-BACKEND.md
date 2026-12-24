# LAHZA backend deployment checklist (Cloudflare Pages)

> This project has not been deployed by this package. The following commands require access to the owner's Cloudflare account.

## One-time setup

1. Install Node.js LTS, then run `npm install --save-dev wrangler` in this folder (or use `npx wrangler`).
2. Authenticate: `npx wrangler login`.
3. Create the D1 database: `npx wrangler d1 create lahza-production`. Copy the returned database ID into `wrangler.toml` where it says `REPLACE_WITH_D1_DATABASE_ID`.
4. Create image storage: `npx wrangler r2 bucket create lahza-media`.
5. Apply the schema: `npx wrangler d1 migrations apply lahza-production --remote`.
6. Set the admin secret: `npx wrangler pages secret put ADMIN_TOKEN --project-name lahza-site`. Use a long random secret; do not put it in HTML, JavaScript, or Git.
7. Deploy: `npx wrangler pages deploy . --project-name lahza-site`.
8. Verify `https://YOUR-DOMAIN/api/health` returns `{ "ok": true }` and test a gift with non-sensitive sample data before publishing.

## What is enabled in this backend package

- Permanent gift records with random public IDs.
- Private owner token stored as a SHA-256 hash; token is returned once at gift creation.
- Image upload to R2: up to 6 images, JPEG/PNG/WebP/GIF, 5 MB each, with server-side MIME and file-signature checks.
- Public recipient link loads gift data and images from the API.
- Order creation and an admin order list with status updates.
- Basic per-IP request limiting and input size limits.

## Not enabled yet

- Live payment processing. `/api/payments/checkout` deliberately returns `PAYMENTS_NOT_CONFIGURED` until a merchant account and provider credentials are selected and a signed webhook is implemented.
- Customer account login, owner editing UI, admin user/role management, customer contact capture, refunds, email notifications, retention automation, and backup policy.
- End-to-end device testing against the deployed environment.

## Production safety checklist

- Keep `ADMIN_TOKEN` only as a Cloudflare secret and rotate it if exposed.
- Restrict Cloudflare account access to trusted maintainers; enable MFA.
- Test unauthorized admin access (must return 401), invalid uploads, oversized uploads, missing gift IDs, and rate limiting.
- Configure a retention/deletion policy for gifts and photos and a scheduled cleanup process.
- Set D1 backups and review R2 lifecycle/backup requirements.
- Before accepting money, implement provider signature verification, idempotency, payment state transitions, refunds, and reconciliation.
