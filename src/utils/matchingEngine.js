import { DEFAULT_TRANSPORT_SETTINGS } from '../data/seedData.js';

const PRIORITY_WEIGHT = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

/**
 * Compute great-circle distance (km) between two lat/lng coordinates using Haversine.
 */
export function calculateDistanceKm(locA, locB) {
  const lat1 = Number(locA?.latitude);
  const lon1 = Number(locA?.longitude);
  const lat2 = Number(locB?.latitude);
  const lon2 = Number(locB?.longitude);

  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return { distanceKm: 250, estimated: true };
  }

  if (lat1 === lat2 && lon1 === lon2) {
    return { distanceKm: 0, estimated: false };
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return { distanceKm: Math.round(R * c * 10) / 10, estimated: false };
}

/**
 * Estimate transportation cost for moving `transferQty` over `distanceKm`.
 */
export function calculateTransportCost(
  distanceKm,
  transferQty,
  settings = DEFAULT_TRANSPORT_SETTINGS
) {
  const base = Number(settings?.baseDispatchCost) || 0;
  const ratePerKm = Number(settings?.ratePerKm) || 0;
  const handlingPerUnit = Number(settings?.handlingCostPerUnit) || 0;

  return Math.round(base + distanceKm * ratePerKm + transferQty * handlingPerUnit);
}

/**
 * Run the Demand-Supply Gap Analysis and Redistribution Matching Engine.
 */
export function runMatchingEngine({
  locations = [],
  products = [],
  supplies = [],
  demands = [],
  transportSettings = DEFAULT_TRANSPORT_SETTINGS,
}) {
  const locationMap = new Map(locations.map((loc) => [loc.id, loc]));
  const productMap = new Map(products.map((prod) => [prod.id, prod]));

  // Aggregate supply & demand by (locationId, productId)
  const pairMap = new Map();

  const ensurePair = (locationId, productId) => {
    const key = `${locationId}__${productId}`;
    if (!pairMap.has(key)) {
      pairMap.set(key, {
        key,
        locationId,
        productId,
        availableQty: 0,
        reservedQty: 0,
        netAvailable: 0,
        localDemand: 0,
        priority: null,
        priorityWeight: 0,
        requiredDate: '',
      });
    }
    return pairMap.get(key);
  };

  for (const sup of supplies) {
    if (!locationMap.has(sup.locationId) || !productMap.has(sup.productId)) {
      continue;
    }
    const entry = ensurePair(sup.locationId, sup.productId);
    const avail = Math.max(Number(sup.availableQty) || 0, 0);
    const reserved = Math.max(Number(sup.reservedQty) || 0, 0);
    entry.availableQty += avail;
    entry.reservedQty += reserved;
    entry.netAvailable += avail - reserved;
  }

  for (const dem of demands) {
    if (!locationMap.has(dem.locationId) || !productMap.has(dem.productId)) {
      continue;
    }
    const entry = ensurePair(dem.locationId, dem.productId);
    const req = Math.max(Number(dem.requiredQty) || 0, 0);
    entry.localDemand += req;

    const weight = PRIORITY_WEIGHT[dem.priority] || 1;
    if (weight > entry.priorityWeight) {
      entry.priorityWeight = weight;
      entry.priority = dem.priority;
    }
    if (
      dem.requiredDate &&
      (!entry.requiredDate || dem.requiredDate < entry.requiredDate)
    ) {
      entry.requiredDate = dem.requiredDate;
    }
  }

  // Compute local surplus and shortage per (location, product)
  const locationProductGaps = [];
  for (const entry of pairMap.values()) {
    const location = locationMap.get(entry.locationId);
    const product = productMap.get(entry.productId);
    const surplus = Math.max(entry.netAvailable - entry.localDemand, 0);
    const shortage = Math.max(entry.localDemand - entry.netAvailable, 0);

    let status = 'Balanced';
    if (surplus > 0) status = 'Surplus';
    else if (shortage > 0) status = 'Shortage';

    locationProductGaps.push({
      ...entry,
      location,
      product,
      surplus,
      shortage,
      status,
    });
  }

  // Group by product and match surplus locations to shortage locations
  const recommendations = [];
  const unmetShortages = [];

  for (const product of products) {
    const productGaps = locationProductGaps.filter(
      (g) => g.productId === product.id
    );

    const surplusPool = productGaps
      .filter((g) => g.surplus > 0)
      .map((g) => ({ ...g, remainingSurplus: g.surplus }));

    const shortageQueue = productGaps
      .filter((g) => g.shortage > 0)
      .map((g) => ({ ...g, remainingShortage: g.shortage }))
      .sort((a, b) => {
        if (b.priorityWeight !== a.priorityWeight) {
          return b.priorityWeight - a.priorityWeight;
        }
        if (a.requiredDate && b.requiredDate && a.requiredDate !== b.requiredDate) {
          return a.requiredDate.localeCompare(b.requiredDate);
        }
        return b.shortage - a.shortage;
      });

    for (const dest of shortageQueue) {
      while (dest.remainingShortage > 0) {
        // Rank available surplus sources by shortest distance, then lower cost, then larger surplus
        const candidates = surplusPool
          .filter((src) => src.remainingSurplus > 0 && src.locationId !== dest.locationId)
          .map((src) => {
            const { distanceKm, estimated } = calculateDistanceKm(
              src.location,
              dest.location
            );
            const transferable = Math.min(
              src.remainingSurplus,
              dest.remainingShortage
            );
            const estimatedCost = calculateTransportCost(
              distanceKm,
              transferable,
              transportSettings
            );
            return {
              src,
              distanceKm,
              distanceEstimated: estimated,
              transferable,
              estimatedCost,
            };
          })
          .sort((a, b) => {
            if (a.distanceKm !== b.distanceKm) {
              return a.distanceKm - b.distanceKm;
            }
            if (a.estimatedCost !== b.estimatedCost) {
              return a.estimatedCost - b.estimatedCost;
            }
            return b.src.remainingSurplus - a.src.remainingSurplus;
          });

        if (candidates.length === 0) break;

        const best = candidates[0];
        const transferQty = best.transferable;

        // Suitability score (0-100): rewards shorter distance & fuller coverage
        const distanceScore = Math.max(0, 60 - best.distanceKm / 40);
        const coverageScore = (transferQty / dest.shortage) * 40;
        const suitabilityScore = Math.min(
          99,
          Math.max(45, Math.round(distanceScore + coverageScore))
        );

        recommendations.push({
          id: `rec-${product.id}-${best.src.locationId}-${dest.locationId}-${recommendations.length + 1}`,
          product,
          sourceLocation: best.src.location,
          destinationLocation: dest.location,
          transferQty,
          unit: product.unit,
          distanceKm: best.distanceKm,
          distanceEstimated: best.distanceEstimated,
          estimatedCost: best.estimatedCost,
          costPerUnit:
            transferQty > 0
              ? Math.round((best.estimatedCost / transferQty) * 100) / 100
              : 0,
          priority: dest.priority || 'Medium',
          requiredDate: dest.requiredDate,
          sourceSurplusAvailable: best.src.remainingSurplus,
          destinationShortageNeeded: dest.remainingShortage,
          suitabilityScore,
        });

        best.src.remainingSurplus -= transferQty;
        dest.remainingShortage -= transferQty;
      }

      if (dest.remainingShortage > 0) {
        unmetShortages.push({
          ...dest,
          unmetQty: dest.remainingShortage,
        });
      }
    }
  }

  // Sort final recommendations by priority descending, then distance ascending
  recommendations.sort((a, b) => {
    const pwA = PRIORITY_WEIGHT[a.priority] || 1;
    const pwB = PRIORITY_WEIGHT[b.priority] || 1;
    if (pwB !== pwA) return pwB - pwA;
    return a.distanceKm - b.distanceKm;
  });

  // Aggregate metrics & chart series
  let totalAvailableQty = 0;
  let totalReservedQty = 0;
  let totalSupplyQty = 0;
  let totalDemandQty = 0;
  let totalSurplus = 0;
  let totalShortage = 0;

  for (const gap of locationProductGaps) {
    totalAvailableQty += gap.availableQty;
    totalReservedQty += gap.reservedQty;
    totalSupplyQty += gap.netAvailable;
    totalDemandQty += gap.localDemand;
    totalSurplus += gap.surplus;
    totalShortage += gap.shortage;
  }

  const totalRecommendedQty = recommendations.reduce(
    (sum, rec) => sum + rec.transferQty,
    0
  );
  const estimatedTotalTransportCost = recommendations.reduce(
    (sum, rec) => sum + rec.estimatedCost,
    0
  );
  const shortageFulfillmentRate =
    totalShortage > 0
      ? totalRecommendedQty >= totalShortage
        ? 100
        : Math.min(99.9, Math.round((totalRecommendedQty / totalShortage) * 1000) / 10)
      : 100;

  const productSummary = products.map((product) => {
    const rows = locationProductGaps.filter((g) => g.productId === product.id);
    const recs = recommendations.filter((r) => r.product.id === product.id);
    return {
      id: product.id,
      name: product.name,
      shortName:
        product.name.length > 16
          ? `${product.name.slice(0, 15)}…`
          : product.name,
      code: product.code,
      unit: product.unit,
      supply: rows.reduce((s, r) => s + r.netAvailable, 0),
      demand: rows.reduce((s, r) => s + r.localDemand, 0),
      surplus: rows.reduce((s, r) => s + r.surplus, 0),
      shortage: rows.reduce((s, r) => s + r.shortage, 0),
      recommendedQty: recs.reduce((s, r) => s + r.transferQty, 0),
      transportCost: recs.reduce((s, r) => s + r.estimatedCost, 0),
      transferCount: recs.length,
    };
  });

  const locationSummary = locations.map((location) => {
    const rows = locationProductGaps.filter(
      (g) => g.locationId === location.id
    );
    return {
      id: location.id,
      name: location.name,
      shortName: location.name.split(' ')[0],
      code: location.code,
      type: location.type,
      supply: rows.reduce((s, r) => s + r.netAvailable, 0),
      demand: rows.reduce((s, r) => s + r.localDemand, 0),
      surplus: rows.reduce((s, r) => s + r.surplus, 0),
      shortage: rows.reduce((s, r) => s + r.shortage, 0),
    };
  });

  return {
    kpis: {
      totalProducts: products.length,
      totalLocations: locations.length,
      totalAvailableQty,
      totalReservedQty,
      totalSupplyQty,
      totalDemandQty,
      totalSurplus,
      totalShortage,
      totalRecommendedTransfers: recommendations.length,
      totalRecommendedQty,
      estimatedTotalTransportCost,
      shortageFulfillmentRate,
    },
    locationProductGaps,
    recommendations,
    unmetShortages,
    productSummary,
    locationSummary,
  };
}
