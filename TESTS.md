# Automated checks

Run `npm test` with Node 22.18. The built-in Node test runner executes tests/baseline.test.mjs without an external API key.

1. Standard rates per million, including both input and output.
2. Switching the sample from Sonnet to Haiku.
3. Preserving sub-cent values until display.
4. Rejecting unknown model names.
5. Rejecting missing, negative, zero-volume, fractional and oversized usage.

The same command runs tests/catalog.test.mjs.

6. Seven providers, unique names, tier counts and positive rates.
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

Run `node scripts/check-live.mjs` or select **Check public calculator** in GitHub Actions and run the workflow on main. The check requests the public Vercel URL without cookies, rejects unexpected redirects and checks the initial calculator content, seven provider groups and $1,350 sample. After a production build, use `node scripts/check-live.mjs --local` to check the generated HTML offline. Neither check exercises interactive browser controls.

## Chrome checks on 2026-12-17

Checked the production build and public deployment in temporary Chrome profiles. Confirmed no horizontal page overflow at 320, 390, 768 and 1440 CSS pixels. On desktop, duplicate the sample to get $2,700. Set the duplicate to 50,000 calls, save and reload to get $2,025. Add an incomplete workload to suppress the total. Restore the saved snapshot and clear local data to return to the $1,350 sample.

## Savings engine

Run `npm test` for tests/savings.test.mjs.

15. Input read savings minus write premiums.
16. Cold start on single calls.
17. Break-even protection and minimum cache thresholds.
18. Mistral cache block rounding.
19. DeepSeek off-peak cache read pricing.
20. Partial batch discounts apply to both token directions.
21. Non-overlapping 75/25 fixture, annualisation and optional commitment.
22. Full and near-full batching leave no fictitious hits.
23. Cache-only strategy wins when cheaper.
24. Invalid and restored hit rate assumptions.
25. Every catalog entry reconciles calls and dollars across multiple lines and three batch shares.

## Quality filter

Run `npm test` for tests/quality.test.mjs.

26. Task order and pilot check coverage.
27. Exact catalog coverage, known tier values and HTTPS reference format.
28. All model, task and quality combinations respect the selected floor.
29. The same model can qualify for extraction and fail for code.
30. Unknown identifiers, tasks, quality choices and unrated pairings are excluded.
31. Regenerated MODEL_TIERS.md matches the tracked file.

## Automatic recommendations

Run `npm test` for tests/recommend.test.mjs.

32. Top three distinct options with an immutable sample.
33. Batch pricing changes the winning model.
34. A switch removes the old cache and batch amounts.
35. Strict filters can yield zero or two matches.
36. A cheap ineligible baseline is flagged.
37. An equally priced incumbent wins ties.
38. Oversized requests need review and incomplete drafts cannot generate totals.
39. All 432 combinations of catalog baseline, task and quality reconcile across two workloads.

## Routing

Run `npm test` for tests/routing.test.mjs.

40. Verify 20,000 easy and 80,000 retained calls.
41. Exclude losing split from full-switch totals.
42. Reprice both branches and apply commitment last.
43. Cover zero, single-call and full-switch boundaries.
44. Enforce quality and large-request review.
45. Restore pinned and default splits, rejecting malformed input.
46. Check odd request counts and cost attribution across all 432 catalog, task and floor combinations.

## December 18 cost-engine audit

Run `npm test` for tests/audit.test.mjs or isolate this suite with `node --experimental-strip-types --test tests/audit.test.mjs`.

47. Compare all 24 standard text rate pairs against a separately transcribed integer reference at 1, 73,251 and 1 billion calls. Recheck official prices before changing these fixtures.
48. Retain measured hits on same-model edits, clear them on model switches and preserve the shared prefix.
49. Reproduce rounding noise with two unchanged Ministral workloads at 12,345 and 99,999 calls. Monthly and yearly savings must be exactly zero.
50. Reject non-string peak percentages that JavaScript would otherwise coerce.
51. Restrict Kimi to the reviewed coding and agentic task placements.
52. Generate 500 deterministic portfolios (seed 20261218) to check aggregate attribution, savings relative to optimising current models, contract pricing, ordering, eligibility and split conservation.

Manual browser regression: set the cache hit rate, select a different eligible model from the comparison list and reload. Confirm the rate is zero. Repeat via the model dropdown. Other workload settings should persist. Verify that Kimi appears for balanced coding and remains excluded for chat.

## Hosted DeepSeek and intake contracts

Run `npm test`. Tests 53–54 extend tests/catalog.test.mjs and tests/savings.test.mjs respectively.

53. Distinct hosted prices, direct model IDs and isolation from peak-hour adjustments.
54. Measured DeepInfra cache reads, with no unverified batch discount.

Run `node --experimental-strip-types --test tests/intake.test.mjs` for the synthetic extraction fixtures below.

55. Keep explicit monthly calls separate from ambiguous ticket volumes.
56. Preserve estimated, missing and explicit zero values.
57. Reject provider mismatches and retired Flash aliases.
58. Reject injected prices, invalid types and incompatible token totals.
59. Reject invalid inferred-field metadata.
60. Enforce the workload count and reject partial invalid results.
61. Convert only complete reviewed records into calculator input and reproduce the $540 example.
62. Enforce description and request ID limits.
63. Derive the structured response model enum from the current catalog.

Run `npm test` for tests/limits.test.mjs with synthetic requests.

64. Fail closed on missing configuration, disabled AI, preview deployments and model changes.
65. Ignore untrusted forwarding headers.
66. Group IPv6 privacy addresses and normalize mapped IPv4.
67. Validate origin, method, content type and encoding.
68. Bound declared and actual request bytes.
69. Reject malformed and oversized descriptions before reservation.
70. Handle rate limits, budget exhaustion, duplicates and unexpected decisions.
71. Block generation on database errors.
72. Reserve before generation and keep raw descriptions and IPs out of the RPC.
73. Normalize and hash recipients.
74. Avoid retries on provider failure.

CI runs `node tests/db/gate.mjs` separately against a fresh disposable PostgreSQL 16 instance. It applies both migrations, checks permissions, replay, limits and expiry, then races 25 connections for the last slot. Never run this fixture against shared data.

Run `npm test` for tests/gemini.test.mjs. Both network calls use synthetic fixtures.

75. Check the outbound schema, prompt isolation, inferred tokens and ambiguous volume in two jobs.
76. Stop before generation when disabled or out of budget.
77. Reject refused, truncated, malformed and price-bearing responses without exposing provider text.
78. Discard results after cancellation.
79. Accept ten complete jobs and reject eleven.

Run `npm test` for tests/review.test.mjs.

80. Require ambiguous billable calls to be entered manually and reproduce $540 after review.
81. Clear the model when its billing provider changes.
82. Preserve zero and reject empty, fractional and out-of-range percentages.
83. Reject empty, excessive and malformed drafts.

### Browser review checks

At 320, 390, 768 and 1440 pixels, open Describe workload, try the offline example and cancel. Check for horizontal overflow and unchanged storage. Intercept POST /api/intake with a 503, a delayed response cancelled before completion, then two synthetic jobs including one with volumeUnit items. Move the ambiguous job up and choose Replace. Confirm submission stays disabled until calls are entered. Remove the other job, confirm and check $540 for the sample. Append the offline example and check two stored jobs. Never send browser test traffic to Gemini.

84. Replay the invalid inferredFields from the December 18 Gemini response. Verify the wire enum excludes volumeUnit, reject invalid metadata and stage the corrected two-workload fixture without counting tickets as calls.

Run `npm test` for tests/reports.test.mjs.

85. Recompute the baseline and exclude private request IDs.
86. Reject contact data, descriptions, forged totals, stale catalogs and provider mismatches.
87. Race duplicate saves and detect changed inputs under the same token.
88. Change current prices and verify a saved snapshot retains historical amounts.
89. Reject malformed IDs and handle missing reports.
90. Respect rate limits and hide storage errors.
91. Validate report output across the catalog including retained routing scenarios.

Check a synthetic public link in an anonymous browser at 320, 390, 768 and 1440 pixels. Verify the stored baseline, noindex, no private markers, 1200 × 630 PNG and explicit draft replacement.

Run `npm test` for tests/leads.test.mjs using an injected transport. No live mail is sent.

92. Keep exactly $50 and $1,000 in the standard tier.
93. Reject header injection, invalid optional fields and missing consent.
94. Suppress mail and storage without an enabled sender.
95. Check the fixed email body, destination, provider key and acceptance record.
96. Suppress duplicate, throttled, missing and conflicting requests.
97. Record follow-up independently with matching savings and explicit permission.
98. Distinguish retryable failures, rejection and ambiguous acceptance.

The PostgreSQL CI fixture races twelve requests for one delivery, checks restricted RPC access, retries and recorded consent. In Chrome intercept /api/leads for GET and POST. Verify the retry uses the same UUID, unchecked consent blocks callback submission, the request acknowledgement avoids promising a meeting and browser storage excludes the email address.

99. Check the optional Brevo request, UUID, recipient, private field exclusion and message ID.
100. Suppress alternate delivery on configuration errors and ambiguous Brevo responses.

101. tests/limits.test.mjs blocks free-tier extraction in paid-only, unsupported and unknown regions before quota use.
102. tests/gemini.test.mjs marks numeric values from another workload or unit as inferred. Run both with npm test.

Run `npm test` for tests/editor.test.mjs.

103. Accept pasted counts with thousands separators and keep ambiguous decimals invalid.
104. Match the cost engine on calls, combined token limits, blanks and percentages.
105. Preserve explicit zero routing and associate token validation with the affected fields.

For browser regression, use a clean profile at 320, 390, 768 and 1440 pixels. Paste 40,000 calls into the sample and check $540. Enter an eleven-digit count and check the error. Reset to 100000, duplicate, halve the second volume and check $2,025. Save and restore a local snapshot. Check the tenth workload remains visible and both add and duplicate are disabled. Reset the example, enter 101% prefix, reload and check the error indicator. Open Advanced settings and use 100% prefix, 80% hits and 25% batch. Confirm $879.75 and switch to direct DeepSeek to check the hit reset and peak control.

106. tests/review.test.mjs checks missing and estimated counts, corrected grouped numbers and explicit edits.
107. tests/review.test.mjs distinguishes invalid edits from stated zero percentages. Run both with npm test.

For the review UI, intercept intake requests with synthetic data. Check the progress indicator and cancel a delayed response. Return to the description from review and verify its contents. Reorder two workloads with a missing monthly call count and check keyboard focus after Go to first issue. Paste 40,000 and dismiss the discard prompt. Confirm the edit remains. Check existing storage before applying, then test both replacement and append.

Run `npm test` for tests/dashboard.test.mjs.

108. Reconcile monthly and annual contribution totals against a multi-workload baseline.
109. Preserve signed contributions and saved totals when switching periods.
110. Format zero, tiny and near-total reductions without false 100% claims or invalid bar widths.

In the calculator and an existing public report, switch periods by keyboard at 320, 390, 768 and 1440 pixels. Verify both savings amounts, four contribution rows, expandable calculation notes and follow-up anchors. Check that incomplete inputs remove the dashboard. Reopening the old $540 report should still show $6,256.80 in annual savings.

Run `npm test` for tests/option-labels.test.mjs.

111. Show the batch-adjusted winner and compare it with the optimised current model.
112. Distinguish recommendations for easy and difficult calls from full model changes.
113. Suppress full-switch endorsements under retention, model limits and quality conflicts.
114. Distinguish a tie, a sub-cent difference and a recommendation to keep the current model.

Check the example at 320, 390, 768 and 1440 pixels. Expand the price details by keyboard. At 100% batch the winner changes to Mistral Small 4. Reset batch, set easy calls to 20%, then retain the current model for difficult calls. Verify the $1,089.30 split and that no single-model card has a full-switch endorsement. Confirm the frontier-only chat example has no qualifying option.

Run `node scripts/check-report.mjs 19a69d1f-b7ee-4356-a9f0-4c037df7282e` against the deployed example. This read-only smoke check verifies public HTML, selected private-field markers, canonical and robots tags, preview URLs, X card type, PNG signature and dimensions.

In Chrome, test clipboard success and denial, simulate the native share API without sending, and cancel draft reuse before accepting. Collapse the shortlist, print to A4, and verify the original collapsed state returns afterward. Check the PDF contains all three model names, the estimate and inputs, without contact forms.

### Accessibility regression

With Chrome installed, run from the repository root in a clean temporary folder for the browser dependencies.

```sh
audit=$(mktemp -d)
npm install --prefix "$audit" --ignore-scripts playwright-core@1.66.0 axe-core@4.14.1 lighthouse@12.8.2
cp scripts/check-accessibility.mjs "$audit/"
node "$audit/check-accessibility.mjs" https://tokentrim-indol.vercel.app
```

The test checks horizontal overflow at 320, 390, 768 and 1440 CSS pixels and runs axe at 390 and 1440. It exercises keyboard activation and focus during offline review and reads an existing synthetic public report. Non-GET browser requests are blocked. For local testing, pass the running server URL with access to the same report. Automated checks leave screen reader usability for manual review.

### Deployed mobile Lighthouse · 19 December 2026

Lighthouse 12.8.2 in headless Chrome 159 on macOS with simulated mobile throttling. Each run used a fresh profile. Scores are performance / accessibility / best practices, with required minima of 85/90/90. Timing and layout metrics are medians. The first post-change homepage run overlapped a separate browser check. Treat these as lab samples and expect timing variation.

| Commit | Page | Run 1 | Run 2 | Run 3 | Median | Minimum | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|
| 9d2141f | home | 99/100/100 | 99/100/100 | 100/100/100 | 99/100/100 | 99/100/100 | 1.94 s | 0.000 | 80 ms |
| 9d2141f | report | 99/98/100 | 100/98/100 | 100/98/100 | 100/98/100 | 99/98/100 | 1.23 s | 0.000 | 34 ms |
| f433d6a | home | 94/100/100 | 100/100/100 | 100/100/100 | 100/100/100 | 94/100/100 | 1.75 s | 0.000 | 62 ms |
| f433d6a | report | 100/100/100 | 100/100/100 | 100/100/100 | 100/100/100 | 100/100/100 | 1.60 s | 0.000 | 19 ms |

To repeat with the temporary installation above, run the following from the same shell.

```sh
for run in 1 2 3; do
  for path in / /r/19a69d1f-b7ee-4356-a9f0-4c037df7282e; do
    "$audit/node_modules/.bin/lighthouse" "https://tokentrim-indol.vercel.app$path" \
      --chrome-flags="--headless --disable-extensions --no-first-run" \
      --only-categories=performance,accessibility,best-practices \
      --output=json --output-path="$audit/run-$run-${path##*/}.json"
  done
done
```

### Failure and retry checks

Use the temporary browser installation from the accessibility section and a production build running on port 3141.

```sh
cp scripts/check-recovery.mjs "$audit/"
node "$audit/check-recovery.mjs" http://127.0.0.1:3141
```

This test uses an isolated mobile Chrome profile. It corrupts a local draft, checks that the saved snapshot remains available, and checks keyboard focus after selecting an incomplete workload. It simulates a malformed report response, a stalled contact check and a failed submission. Retries must preserve request IDs and email input. All writes are intercepted. The missing report check uses an invalid ID.

### Gemini browser regression

Use the temporary Playwright installation from the accessibility section. Copy `scripts/check-intake.mjs` into that directory and run `node "$audit/check-intake.mjs"`. It intercepts writes and checks the production UI for 403, 429, 502, 503 and 504 responses, preserved text and manual recovery.

Only for an intentional live check, append `--live`. This permits a single synthetic production extraction and can consume one quota reservation even on failure. It expects two drafts, keeps ticket counts separate from API calls, and checks the reviewed $540 example after reload. No report or lead is submitted.
