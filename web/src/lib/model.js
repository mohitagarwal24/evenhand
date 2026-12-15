export function normalCDF(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = density(z) * t *
    (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z < 0 ? tail : 1 - tail;
}

function density(z) {
  return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
}

export function quantile(p) {
  let lower = -8;
  let upper = 8;
  for (let i = 0; i < 38; i++) {
    const mid = (lower + upper) / 2;
    if (normalCDF(mid) < p) lower = mid;
    else upper = mid;
  }
  return (lower + upper) / 2;
}

// Fractional loss to rebalancing, expressed per 1% of original market lifetime.
export function lossRates(p, remaining) {
  const phi = density(quantile(p));
  return {
    pm: 0.01 / (2 * remaining),
    cp: 0.01 * phi * phi / (8 * p * p * (1 - p) * (1 - p) * remaining),
  };
}
