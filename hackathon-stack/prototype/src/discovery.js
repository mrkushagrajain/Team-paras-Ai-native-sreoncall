// Builds the detector's watch-list from what Mimir ACTUALLY exports right now, not a hardcoded
// "productCatalogFailure breaks product-catalog" mapping. The agent has to notice a service's
// own numbers move — it isn't told in advance which flag breaks which service.
//
// Refreshed at boot and on an interval (config/detection.json.discovery_refresh_ms) so a
// service that appears/disappears mid-run gets picked up without a restart.

const { listMetricNames, listLabelValues } = require("./lgtm-client");

let cache = {
  metricNames: [],
  serviceNames: [],
  containerNames: [],
  lastRefreshed: 0,
  lastError: null,
};

async function refresh() {
  try {
    const [namesRes, serviceRes, containerRes] = await Promise.all([
      listMetricNames(),
      listLabelValues("service_name"),
      listLabelValues("container_name"),
    ]);
    cache = {
      metricNames: namesRes.data || [],
      serviceNames: serviceRes.data || [],
      containerNames: containerRes.data || [],
      lastRefreshed: Date.now(),
      lastError: null,
    };
  } catch (err) {
    // Keep the previous (possibly empty, possibly stale-but-good) cache rather than wiping it —
    // a transient network blip shouldn't blind the detector to services it already knows about.
    cache = { ...cache, lastError: String(err.message || err) };
  }
  return cache;
}

function getCache() {
  return cache;
}

async function ensureFresh(maxAgeMs) {
  const stale = cache.lastRefreshed === 0 || Date.now() - cache.lastRefreshed > maxAgeMs;
  if (stale) await refresh();
  return cache;
}

module.exports = { refresh, getCache, ensureFresh };
