# LoadUp

Demo game top-up store. Payment and delivery are simulated, and all games are made up.

Stack: Next.js (App Router), TypeScript, Tailwind CSS, Prisma 7, PostgreSQL. Node 22.18 or newer.

## Deploy to Vercel
1. Import this repo in Vercel. A first build started before steps 2 and 3 will fail; redeploy after them.
2. In the project's **Storage** tab, add **Neon** and connect it. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. In **Settings > Environment Variables**, add `ADMIN_USERNAME`, `ADMIN_PASSWORD` (12+ characters) and `SESSION_SECRET` (32+ characters).
4. Deploy. The build runs migrations and adds demo games if the database has none.

Admin is at `/admin`. Preview deployments that share the production database also migrate it, so give previews their own database.

## Run locally
```bash
cp .env.example .env   # fill it in
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

## Checks
`npm run typecheck`, `npm run lint`, `npm run build`, `npm test` (local database only; it leaves hidden test data, so use a throwaway database).

## Try the failure paths
On the payment page, use **Demo controls** to decline payment or fail delivery. Then retry or refund the failed order in admin.

## Demo limitations
- No rate limiting. Add it before any real use.
- One admin account, no roles.
- Games and packages are hidden rather than deleted, to keep order history.
- A real delivery provider must accept the order code as an idempotency key.
