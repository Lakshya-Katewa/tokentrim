# TokenTrim

[Open TokenTrim on Vercel](https://tokentrim-indol.vercel.app/)

TokenTrim helps developers estimate the monthly cost of language model calls. The first working version compares standard text rates across six providers and saves a local workload snapshot for later review.

## Local setup

Use Node 22.18 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. This version needs no credentials. For production run `npm run build` then `npm start`. To deploy, import this repository into Vercel with the Next.js preset.

## Verification

Run `npm run lint`, `npm run typecheck` and `npm test`. The example uses 100,000 calls with 2,000 input and 500 output tokens each. Claude Sonnet 4.6 should cost $600 for input and $750 for output. See [rates](PRICING_SOURCES.md).

## Multiple workloads

Add or duplicate up to ten workloads. Select a workload to edit it or compare prices for that line. The total covers all valid lines and is withheld while any line is incomplete. Drafts and one snapshot are stored in this browser. Task, quality, repeated prefix and delay tolerance are recorded for future optimization. The current estimate uses standard rates.

## Calculator previews

[Desktop calculator](docs/calculator.png) · [Mobile layout](docs/mobile.png)

## Service configuration

The baseline calculator works without external credentials. For planned integrations, copy `.env.example` to `.env.local` only if the latter does not already exist. Set the Supabase project URL and backend-only service key, Resend key and verified sender, and a dedicated inference key and model. Keep AI disabled until spending controls are verified. Generate a separate random 32-byte rate-limit secret per environment. Set production values privately in Vercel. Never commit real credentials.

### Supabase setup

Run `supabase/migrations/202612180001_initial.sql` once in the project's SQL Editor. The migration creates four new tables in a transaction. It does not replace existing tables. Only backend routes should use SUPABASE_SECRET_KEY. Run `node scripts/check-supabase.mjs` for connectivity or add `--tables` to check server access and anonymous denial using NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. The checks do not read stored rows.
