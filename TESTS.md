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
