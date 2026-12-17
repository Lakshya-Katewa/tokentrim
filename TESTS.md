# Automated checks

Run `npm test` with Node 22.18. The built-in Node test runner executes tests/baseline.test.mjs without an external API key.

1. Standard rates per million, including both input and output.
2. Switching the sample from Sonnet to Haiku.
3. Preserving sub-cent values until display.
4. Rejecting unknown model names.
5. Rejecting missing, negative, zero-volume, fractional and oversized usage.

The same command runs tests/catalog.test.mjs.

6. Six providers, unique names, tier counts and positive rates.
7. DeepSeek peak share and invalid percentage handling.
8. Claude Haiku 5.5 long-prompt boundary.
9. Pricing documentation matches the catalog. Regenerate using `node --experimental-strip-types scripts/pricing.mjs > PRICING_SOURCES.md`.

The same command runs tests/workloads.test.mjs.

10. Multiple model totals without hypothetical discounts.
11. Incomplete draft recovery and prevention of partial totals.
12. Original single-workload migration.
13. Percentage and choice validation.
14. Corrupted storage and workload count limits.

## Deployment smoke check

Run `node scripts/check-live.mjs` or select **Check public calculator** in GitHub Actions and run the workflow on main. The check requests the public Vercel URL without cookies, rejects unexpected redirects and checks the initial calculator content, six provider groups and $1,350 sample. After a production build, use `node scripts/check-live.mjs --local` to check the generated HTML offline. Neither check exercises interactive browser controls.

## Chrome checks on 2026-12-17

Checked the production build and public deployment in temporary Chrome profiles. Confirmed no horizontal page overflow at 320, 390, 768 and 1440 CSS pixels. On desktop, duplicate the sample to get $2,700. Set the duplicate to 50,000 calls, save and reload to get $2,025. Add an incomplete workload to suppress the total. Restore the saved snapshot and clear local data to return to the $1,350 sample.
