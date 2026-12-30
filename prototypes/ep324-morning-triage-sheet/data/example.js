// Fictional findings from an imaginary software team. Not real measurements.
export const EXAMPLE = [
  "Finding 1: Adding an index on orders.customer_id cut p95 latency of the order history page from 840 ms to 210 ms.\nTest: replayed one day of staging traffic, before and after.\nSource: https://example.com/runs/idx-417\nNext step: approve the migration for Tuesday's release.",
  "Finding 2: The nightly export job could be much faster if we rewrote it to stream rows. This seems like a big win and opens up many interesting possibilities for the platform.",
  "Finding 3: 31% of failed sign-ups come from the postcode field rejecting valid addresses. Source: signup_errors.csv. Next step: loosen the validation rule and watch the failure count for a week.",
  "Finding 4: Customers may prefer a weekly summary email over daily alerts.",
  "Finding 5: Adding an index on orders.customer_id reduced p95 latency of the order history page from 840 ms to 260 ms.\nSource: https://example.com/runs/idx-422\nNext step: approve the migration.",
  "Finding 6: Image resizing accounts for about 40% of our compute bill. We measured this from one week of billing tags. Recommend caching resized images at upload time.",
  "Finding 7: A dependency in the PDF service has not had a release in 3 years. It has not been tested against the new runtime.\nSource: services/pdf/requirements.txt",
  "Finding 8: The flaky checkout test fails in 7 of 200 runs because two tests share one database record. Reproduced locally with the order shuffled.\nSource: tests/test_checkout.py\nNext step: give each test its own record.",
  "Finding 9: There is a deep connection between our retry logic and queue theory that is worth exploring further.",
  "Finding 10: Switching the search box to typo-tolerant matching found the right product for 18 more of 100 sample queries. Tested on a hand-labelled set. Next: try it for 5% of visitors.",
].join("\n\n");
