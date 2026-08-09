# Known detection limitations

Confirmed live against the real target stack on 2026-08-09, not theoretical. Each one is a real
coverage gap in the current signal set, not a bug in the code that's there — the guards below
are behaving correctly given what they're asked to check.

## 1. Total silence isn't the same as elevated errors — CLOSED 2026-08-09

`error_rate` is `errors / total_calls` per entity (see `detector.js`). Under `paymentUnreachable`,
checkout's call to `PaymentService/Charge` sometimes never completes a span at all rather than
completing with an error status — confirmed via:

```
sum by (service_name) (rate(traces_span_metrics_calls_total{service_name="payment"}[5m]))
```

returning zero rows entirely, i.e. `errors/total = 0/0 = NaN`. `evaluateSignal()`'s
`Number.isNaN(value)) continue` guard correctly skips this rather than inventing a value — but on
its own that meant a service going completely silent had no signal that caught it.

**Fix:** a new `traffic_volume` signal (`detector.js`, `SIGNALS.traffic_volume`) watches
`sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` for a *drop* against the
entity's own EWMA baseline (`direction: "drop"`, reusing the identical z-score machinery as the
rise-direction signals), plus an explicit "entity missing from this tick's rows entirely" check
(`evaluateSignal()`'s post-loop block) that compares the known service/container universe from
`discovery.getCache()` against who actually showed up, and judges any missing-but-previously-
baselined entity against its stored baseline with a synthetic `value: 0`. `isWithinBaseline()`
was also fixed so a recovery recheck that still finds no data for a drop-direction incident is
correctly treated as "still bad," not "clean" (the opposite of the right call for rise-direction
signals, where no data genuinely means nothing bad is observable).

Verified two ways:
- **Code-level**: a scripted test (mocking only the network call, running the real
  `evaluateSignal`/EWMA code) built a genuine payment baseline via warmup ticks, then fed a
  zero-rows response for the next tick. Result: `{entityName: "payment", zScore: -6.40,
  reason: "silence"}` — correctly fired past the `z <= -3` threshold.
- **Live**: confirmed the `traffic_volume` signal builds real per-service baselines during
  normal operation (`data/baseline.json` populated `traffic_volume:*` keys for all 18 discovered
  services after live ticks). Live re-triggering of `paymentUnreachable` this session mostly
  manifested as an error-rate spike (already-covered path) rather than literal zero rows in the
  same 2-minute polling window — the flag's effect on traffic vs. error-rate is itself
  inconsistent tick-to-tick (see note below), which is exactly why the code-level test above
  exists as the deterministic complement to live re-triggering.

Note this is inconsistent even for the same flag: the same `paymentUnreachable` toggle produced
real, non-NaN error-rate spikes (0.085, 0.12, 0.18, 0.20) in multiple separate live runs this
session, and the zero-traffic/NaN case in others. Timing-dependent on the load generator's
retry/backoff behavior, not something the detector controls.

## 2. `productCatalogFailure` targets one specific product, not the service

Per its own description ("Fail product catalog service on a specific product"), this flag only
breaks requests for one product ID. With it on for several minutes live, `product-catalog` kept
serving ~7 req/s at 0% error rate, and every downstream service (`checkout`, `frontend`,
`frontend-web`, `cart`, `recommendation`) also stayed at 0% — confirmed by direct Mimir queries
and a Loki search for `product-catalog` logs containing "error" (0 results). Detection depends
on the load generator actually requesting the specific failing product ID during the observation
window; it didn't, in this run.

## What's left

Gap #2 (`productCatalogFailure`'s narrow per-product targeting) is still open. Closing it
properly needs either per-product-ID cardinality on the catalog metrics, a business-level signal
(successful catalog lookups/checkouts), or broadening the fault flag itself/guaranteeing the load
generator hits the failing product — none of that is built. Explicitly out of scope for this
session; the `traffic_volume` work above (gap #1) was prioritized first as the higher-leverage,
lower-effort fix that reused existing machinery directly.
