# Automated checks

Run `npm test` with Node 22.18. The built-in Node test runner executes tests/baseline.test.mjs without an external API key.

1. Standard rates per million, including both input and output.
2. Switching the sample from Sonnet to Haiku.
3. Preserving sub-cent values until display.
4. Rejecting unknown model names.
5. Rejecting missing, negative, zero-volume, fractional and oversized usage.
