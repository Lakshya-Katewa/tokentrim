# TokenTrim

[Open TokenTrim on Vercel](https://tokentrim-indol.vercel.app/)

TokenTrim helps developers estimate the monthly cost of language model calls. Enter workloads manually or describe them in English, review costs across seven providers, then share a report with model recommendations and estimated savings.

## Local setup

Use Node 22.18 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. Manual entry works without credentials. See service configuration below for optional integrations. For production run `npm run build` then `npm start`. To deploy, import this repository into Vercel with the Next.js preset.

## Verification

Run `npm run lint`, `npm run typecheck` and `npm test`. The example uses 100,000 calls with 2,000 input and 500 output tokens each. Claude Sonnet 4.6 should cost $600 for input and $750 for output. See [rates](PRICING_SOURCES.md).

## Multiple workloads

Add or duplicate up to ten workloads. Select a workload to edit it or compare prices for that line. The total covers all valid lines and is withheld while any line is incomplete. Drafts and one snapshot are stored in this browser. The baseline uses standard rates. Task and quality determine which models qualify for comparison.

## Calculator previews

![Desktop cost comparison with monthly and annual savings](docs/dashboard.png)

[Mobile cost comparison](docs/dashboard-mobile.png)

Switch between monthly and annual estimates to compare costs and the four sources of savings. Annual values assume twelve identical months. Percentages compare savings with the uncached list-price baseline. The longest bar represents the largest absolute contribution in the current plan. Read the signed amounts for increases or reductions. Optional contract discounts are excluded from the headline.

[Plain-English input](docs/description.png) · [Draft review with synthetic data](docs/ai-review.png)

![Desktop landing page with current and proposed example costs](docs/landing-desktop.png)

[Mobile landing page](docs/landing-mobile.png)

[Desktop calculator](docs/calculator.png) · [Mobile layout](docs/mobile.png) · [Savings example](docs/savings.png)

## Service configuration

The baseline calculator works without external credentials. For planned integrations, copy `.env.example` to `.env.local` only if the latter does not already exist. Set the Supabase project URL and backend-only service key, Resend key and verified sender, and a dedicated inference key and model. Keep AI disabled until spending controls are verified. Generate a separate random 32-byte rate-limit secret per environment. Set production values privately in Vercel. Never commit real credentials.

### Supabase setup

Run `supabase/migrations/202612180001_initial.sql` once in the project's SQL Editor. The migration creates four new tables in a transaction. It does not replace existing tables. Only backend routes should use SUPABASE_SECRET_KEY. Run `node scripts/check-supabase.mjs` for connectivity or add `--tables` to check server access and anonymous denial using NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. The checks do not read stored rows.

## Reproduce the savings estimate

Start with the Sonnet 4.6 example. Enter 100% repeated prefix, 80% expected cache hits and 25% of calls able to wait. These are illustrative assumptions. The $1,350 list estimate becomes $879.75 per month. Of 75,000 synchronous calls, 60,000 read the prefix and 15,000 pay the cache write rate. That saves $301.50. Batching the other 25,000 calls saves $168.75. Annual savings are $5,643. The optional 20% Meterline illustration applies only to the remaining spend.

We compare caching alone against a split with uncached batch requests and separately calculated synchronous cache hits. Each workload starts cold. Hit rates default to zero. Existing discounts and explicit storage charges are outside this scenario. Use measured eligible prefixes for automatic caches. Unsupported or unverified combinations contribute zero. Model comparisons still show list prices, without task-specific eligibility judgments.

Regenerate pricing references with `node --experimental-strip-types scripts/pricing.mjs > PRICING_SOURCES.md`. Recheck Gemini 4 write fees before January 12, 2027.

## Task quality

The comparison filters list prices using [task-specific evidence](MODEL_TIERS.md). Expand a model's explanation for its source and review the suggested pilot check. Showing excluded prices does not lower the floor. The original model remains editable as a baseline. Regenerate the table after evidence changes with `node --experimental-strip-types scripts/tiers.mjs > MODEL_TIERS.md`.

## Automatic recommendations

[Ranked alternatives](docs/recommendations.png) · [Mobile cards](docs/recommendations-mobile.png) · [Quality evidence](MODEL_TIERS.md)

For each valid workload, the calculator filters candidates by task and quality, then sorts by monthly cost after eligible batch pricing and any verified current-model reuse. Ties prefer the current model, then model name. A different endpoint starts at zero cache hits. Keep the original workload for comparison. For the example, Qwen3.5 9B costs $46.50 at list rates. When all calls can wait, Mistral Small 4 drops from $60 to $30, changing the ranking.

The combined plan subtracts only the chosen model's discounts from its list cost. Additional savings compare against already optimising the current models. Never add the two estimates. An unchanged baseline may fail the quality floor. If so, the UI reports the conflict. Above 32,000 combined tokens or 4,096 output tokens per request, automatic switching pauses for manual review. These are conservative application limits, not provider guarantees. Confirm context capacity, features, tokenizer differences and quality on real requests before migration.

## Routing simulation

[Example split](docs/routing.png). Select a share of easy calls, such as fixed-template requests identified by intent before inference. Classification starts at 20% as an editable pilot assumption because repetitive labels can be isolated with simple rules. Other tasks start at zero. Changing task resets the share. No real requests are routed.

The calculator rounds easy calls down and keeps the remainder on the current model. It assumes identical average lengths, a free rule-based classifier, and equal batch eligibility in each group. It recomputes batch counts and cold starts independently. Compact models are explicitly listed in src/engine/recommend.ts. Both endpoints must meet the same task floor. Compare the cheapest qualifying split with keeping the current model and switching all calls. Prefer the simpler option on a tie. Enable “Keep difficult calls on the current model” to rule out a full switch while difficult calls remain.

Use the default chat example with 20% easy and retention enabled. Qwen3.5 9B handles 20,000 calls for $9.30. Sonnet handles the remaining 80,000 for $1,080. With 100% prefix, 80% hits and 25% batch, the total becomes $713.10. The $260.70 routing contribution measures list-price changes. The incremental benefit against optimising Sonnet alone is $166.65. These figures use different baselines and must never be added. Validate classification errors, latency and provider limits before rollout.

## DeepSeek hosting

The [direct API](https://api-docs.deepseek.com/api/list-models) lists Flash and V4 Pro. Old Flash aliases share the current endpoint. The request for three distinct first-party tiers remains an exception. [DeepInfra](https://deepinfra.com/deepseek) separately offers DeepSeek V4 Pro, V3.2 and V4 Flash 0731. Choose the provider that bills the workload. Hosted and direct endpoints have different rates. The catalog counts billing options, not unique model weights.

### Usage limits

After the initial migration, run `supabase/migrations/202612180002_usage_gate.sql` once in Supabase SQL Editor. Verify with `node scripts/check-supabase.mjs --tables --gate`. The probe reserves nothing. Keep AI_ENABLED=false until the production configuration and provider adapter are verified.

Use validatePost and guardWrite before report or lead writes. Use withIntakeBudget for extraction. Production requires the Vercel client IP header and an exact APP_URL origin. The database sees keyed hashes for IPv4 addresses, IPv6 /64 networks and normalized recipients. Each network gets 3 extractions per 10 minutes and 6 per 24 hours, 30 reports per 10 minutes and 3 leads per 10 minutes. Leads also have limits of 3 per recipient per hour and 90 globally per 24 hours.

The RPC serializes reservations in PostgreSQL. It retains AI request IDs to prevent reuse, including after provider timeouts. A $4.50 ceiling permits 12 reservations of $0.37 ($4.44) in 24 hours plus five minutes of overlap. This bounds application reservations only. Use a dedicated project and recheck [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) before activation. The estimate assumes Gemini 3.1 Flash-Lite, standard text rates of $0.25/$1.50 per million input/output tokens, up to 1,048,576 input and 65,536 output tokens ($0.360448), one candidate, no tools and no retries.

### Shareable reports

Choose Create shareable report to publish structured inputs and server-computed estimates. Anyone with the URL can view the report. Clearing browser data does not remove published reports. The API accepts only versioned workloads and a random request UUID. Its SHA-256 digest, scoped to report v1 and formatted as a UUID, supplies the existing table's primary key. Concurrent retries reuse one row. The normalized inputs and catalog are compared on conflict. A fresh action after editing produces a new link.

Production needs APP_URL set to the canonical HTTPS origin, SUPABASE_URL, SUPABASE_SECRET_KEY and RATE_LIMIT_SECRET in Vercel. Apply the initial and usage gate migrations. No further migration is necessary. The report renderer reads only created_at and snapshot. Preserve the v1 decoder when adding versions. The server returns noindex metadata and generates the social preview from stored savings. To remove a published report an administrator must handle deletion in Supabase, including any dependent records.

### Private contact requests

Run `supabase/migrations/202612180003_lead_delivery.sql` once after the usage gate. Check with `node scripts/check-supabase.mjs --tables --gate --leads`. The probe creates no lead. Reload the report after applying the migration.

The form uses the saved monthly savings before any contract discount. Above $1,000 it offers a Meterline callback request. Below $50 it records price-drop interest. Both require separate, explicit permission. Neither schedules a meeting or runs an alert service. Contact data remains separate from the public report.

Keep MAIL_ENABLED=false until a verified sender domain and approved testing inbox are available. Set MAIL_FROM to a bare verified email address and RESEND_API_KEY to a server-only sending key. Public mail rejects resend.dev. To enable delivery set MAIL_ENABLED=true and redeploy. Test with an authorized inbox and verify the link. Resend acceptance does not establish receipt.

A request UUID binds one lead to one payload. A report reservation inserts the lead and delivery together. Transient failures permit up to three explicit attempts within 23 hours using the [same Resend key](https://resend.com/docs/dashboard/emails/idempotency-keys). Quotas also apply to retries. A timeout or an unconfirmed status write leaves a pending record. Check the provider activity before reconciling manually. Do not resend ambiguous submissions. A newly submitted form with a fresh UUID is a new request.

### Optional Brevo delivery

The assignment names Resend, Postmark and SES. Resend remains the default. Confirm that an alternative is acceptable before using Brevo for submission. For a domain-free demo, verify a personal sender in Brevo and check transactional account activation. Brevo may substitute a compliant sender address. See [sender requirements](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders).

Set MAIL_PROVIDER=brevo, BREVO_API_KEY and MAIL_FROM privately. Keep MAIL_ENABLED=false until an approved inbox test. The adapter uses the Brevo transactional endpoint and request UUID. Only explicit rate-limit responses allow retry on Brevo. Server errors and uncertain outcomes remain pending for manual reconciliation. Never switch providers to retry an uncertain delivery.

### Gemini production intake

Use a dedicated project. Set LLM_MODEL to gemini-3.1-flash-lite and add LLM_API_KEY as a sensitive production variable. AI_ENABLED=true enables the production route. Set it to false and redeploy to suspend extraction. Keep previews disabled. Free-tier AI is for adult professional users in supported countries. The server checks Vercel's country header before reserving usage and declines unknown locations. Review [regional availability](https://ai.google.dev/gemini-api/docs/available-regions) and [Gemini service terms](https://ai.google.dev/gemini-api/terms) when updating the allowlist. Google may review free-tier text. Omit confidential and personal information. Manual entry and the offline example require no Gemini request.

### Public report walkthrough

[Open the synthetic report](https://tokentrim-indol.vercel.app/r/19a69d1f-b7ee-4356-a9f0-4c037df7282e) · [Desktop](docs/public-report.png) · [Mobile](docs/public-mobile.png) · [Preview image](docs/social-preview.png) · [Sample PDF](docs/sample-report.pdf)

Use Copy link or the browser share menu where available. Print / Save PDF opens the browser print dialog. The printed report includes the public link, assumptions and model shortlist. Keep the link and PDF away from anyone who should not see your usage. Choosing Use these inputs asks before replacing your local draft and uses the current catalog.

### Scoped quota locks

After the first three migrations, apply `supabase/migrations/202612190001_scoped_usage_locks.sql` with writes paused and in-flight requests drained. Run `node scripts/check-supabase.mjs --gate` and confirm “Scoped quota locks active” before resuming writes. The app accepts either gate version. The original migration serializes every reservation. The new function serializes intake against its global budget, leads against their global cap and report creation per network. Each call collects at most 64 expired rate events. The AI reservation ledger is retained. Run concurrency tests only on the disposable CI database.
