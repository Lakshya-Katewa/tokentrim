## Day 1 — 2026-12-16
**Hours worked:** Pending confirmation from the candidate's time records.
**Shipped today:** Deployed the Next.js calculator, 21 models across six providers, multi-workload totals, draft recovery, snapshots, 14 tests and CI. Verified public HTML at https://tokentrim-indol.vercel.app/ and pushed the deployment check.
**Learned:** Showing the $600 input and $750 output charges separately makes the $1,350 example reproducible. DeepSeek lists only two distinct direct models, so I excluded legacy aliases and exposed the peak traffic assumption.
**Stuck on:** Restricted network access initially blocked GitHub and Vercel. Command-specific permission resolved the connection issue. Interactive browser checks were still outstanding at the end of the day.
**Tomorrow:** Complete browser checks, refine the landing page and prepare interviews before implementing savings.

## Day 2 — 2026-12-17
**Hours worked:** In progress.
**Shipped today:** Finished the remaining Day 1 interface work with a live workload receipt, example labels, FAQ, screenshots and a clear-data control. Verified the public site in Chrome at four widths. Tested duplicate, draft restore, incomplete input, snapshot restore and deletion. Prepared a private interview kit and benchmark research notes.
**Learned:** Duplicating the $1,350 workload and reducing the second job to half volume gives $2,025. This provided a browser check that both the saved inputs and combined total survive reloads.
**Stuck on:** Release details, actual hours, interview bookings and external service setup need confirmation. Kept unfinished savings code separate from production.
**Tomorrow:** Revisit the schedule after the remaining prerequisites are confirmed.

## Day 3 — 2026-12-18
**Hours worked:** Pending final time review.
**Shipped today:** Verified Supabase table access, checked Resend key permissions and listed Gemini models without generating text. Implemented same-model cache and batch scenarios and a separate 20% Meterline estimate. Added a source-linked quality filter and generated model matrix. Added automatic top-three cost comparisons and separate incremental savings. Added an editable routing simulation with a retention option. Rechecked all 21 standard price pairs, refreshed Kimi availability, tested the calculator in Chrome and ran 52 automated tests.
**Learned:** Moving calls into batch can leave just one synchronous call. Recomputing hits after splitting traffic removes a false cache saving in that case.
**Stuck on:** The initial draft prorated whole-workload cache savings across traffic. Replaced that with separate request groups. The audit also caught stale cache assumptions after manual model changes and tiny phantom savings from differently grouped totals. Both now have regression tests. Transactional delivery and live AI generation remain untested.
**Tomorrow:** Review end-to-end integration and deployment readiness against the December 20 deadline.

**Intake and catalog follow-up:** Added three separately priced DeepInfra endpoints, giving 24 billing options across seven providers. The direct DeepSeek API still has two distinct model IDs. Built strict draft and reviewed workload schemas. An ambiguous ticket count must be confirmed as billable calls. All 63 tests passed locally without a Gemini generation request.

**December 18 usage controls**
Added atomic PostgreSQL reservations and server request checks. All 74 local tests, lint, type checking, production build and local calculator check passed. Supabase accepted the server key but returned HTTP 404 for the new RPC. Hosted verification is pending. AI remains disabled.

**December 18 intake adapter**

Verified the hosted migration with a zero-quota probe. Server access returned 200 and anonymous access returned 401 for all four tables and the RPC. Added POST /api/intake with a single structured Gemini request after reservation. All 79 tests, lint, type checking, production build and local calculator check passed. Provider responses were simulated. Live generation and the review interface remain pending.

**December 18 review interface**

Added optional description entry, a local example and editable workload cards. Users choose whether to replace or append before the calculator receives the draft. All 83 tests passed. Chrome checks covered four widths, cancellation, simulated provider failure, ambiguous volume, reordering, removal, replacement and appending. Live generation remains untested.

**December 18 live Gemini validation**

Ran the local handler against hosted Supabase and Gemini with a synthetic support and classification example. The first schema exceeded provider constraints. Two subsequent outputs failed local validation. After constraining inference metadata, the fourth request passed in 2,547 ms with 754 tokens. Four reservations held $1.48 of application quota. Billing tier and actual charges are unverified. Production activation remains pending. All 84 tests, lint, type checks and the local production build passed.

**December 18 public reports**

Implemented server-priced report snapshots, retry-safe creation, public pages, social images, copy and reuse. Verified a synthetic $540 report against hosted Supabase and retrieved the same ID on retry. The first social preview failed because the renderer required an explicit flex layout. Fixed it and verified the PNG dimensions, four widths and input reuse against a local production build. All 91 tests passed.

**Deployment check** The first production report request returned 503. Both the public page and image returned 500. The local production build succeeded with the same stored report. Vercel CLI is logged out, so production environment values still need verification. Added an unavailable state for report links and a 503 image response during outages.

**Private follow-up and report email**

Added separate consent and savings rules for callback requests and price-drop interest, a gated Resend adapter and an atomic lead and delivery migration. All 98 tests passed. Checked reservation replay in embedded PostgreSQL and the 320px mobile retry and consent paths in Chrome with intercepted requests. Hosted migration, verified sender and authorized inbox delivery remain pending. No live email was sent.

**Sender options**

Verified the hosted lead RPC and anonymous denial. Added optional Brevo delivery for a domain-free demo while retaining the assignment-listed Resend default. The 100 automated tests use simulated email responses. No real inbox delivery has been verified.

## Day 4 — 2026-12-19
**Hours worked:** Pending final time records.
**Shipped today:** Prepared production Gemini intake with free-tier regional checks and a data-use notice. Added numeric evidence checks and two regression tests. Confirmed the hosted usage gate, model metadata and 102 passing local tests.
**Learned:** A number can match the wrong field or workload. Numeric evidence needs a unit and a clear connection to the job.
**Stuck on:** Provider restrictions and uncertain numeric provenance require explicit fallback and review. Verified sender access remains pending.
**Tomorrow:** Complete remaining implementation, evidence and submission checks before the December 21 review.

**December 19 landing page** — Added an all-workload comparison with an explicit example label on desktop and mobile. Verified keyboard focus on both entry paths and in-memory description preservation at 320, 390, 768 and 1440 pixels. Updated landing copy, screenshots and the HTML smoke check. The local production build and all 102 tests passed.

**December 19 calculator** — Separated the workload editor from the home page. Added grouped-number paste handling, field errors, token guidance, compact workload selectors and an advanced section. Verified the $540, $1,350 and $2,025 examples, $879.75 cache and batch result, restored drafts and ten-workload limit in Chrome. All 105 unit tests passed.

**December 19 intake review** — Added field-specific guidance, issue counts, keyboard navigation to invalid fields, progress and cancellation feedback, and a prompt before discarding edits. The original description stays in memory when returning to edit. Rechecked 107 tests and the mobile and desktop flow with simulated responses, including cancellation and manual recovery. No new Gemini request was needed.

**December 19 results dashboard** — Added a shared cost comparison for the calculator and frozen public reports. The period switch updates the chart and cost figures while retaining both savings amounts. Moved sharing after recommendations and added contextual follow-up links. Verified a previous $540 report, four browser widths, keyboard toggling, and 110 passing tests.

**December 19 model comparisons** — Separated monthly price ranking from the decision to switch, split or retain. Added evidence links, per-option pricing details and task-specific pilot checks. Verified the 100% batch winner, retained split, no-match state, four browser widths and the existing $540 public report. All 114 automated tests passed.

**December 19 public reports** — Added a sharing toolbar, visibility notice, input summary, updated social preview and print layout. The first print test split a recommendation and left a nearly empty last page. Reordered print content and verified a two-page A4 example with PDFKit. Tested clipboard fallback, simulated native sharing, signed-out viewing and local draft protection in Chrome. No external messages were sent.

**December 19 accessibility and performance** — Fixed the missing review heading, skipped report heading level and evidence link names. Added a Chrome regression check for five states. Both production routes met all three mobile Lighthouse thresholds in each of three final runs. See TESTS.md for the baseline and results. Manual screen reader testing remains open.

**December 19 recovery states** — Separated draft and snapshot restoration, added first-error navigation and distinguished missing reports from temporary outages. Bound contact availability checks to eight seconds with an explicit retry. Verified malformed responses and retries in Chrome with simulated writes. No email was sent.

**December 19 pricing review** — Rechecked 24 models across seven provider price lists. Standard input and output rates were unchanged. Added independent cache, batch, blended DeepSeek and long-prompt cost checks. The calculator-to-report comparison now runs 2,376 scenarios in the test suite. Clarified the uncached baseline and automatic write charges.

**December 19 intake reliability** — Two synthetic production checks on ef8f92b returned 504 and 502. Verified manual recovery and retained the original quota and timeout limits. Separated upstream availability errors from response validation failures. Added production diagnostics limited to the failure stage, HTTP status, elapsed milliseconds and known invalid field names. Checked simulated cancellation, timeout, region and quota failures in Chrome.
