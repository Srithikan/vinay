import {
  INITIAL_LOCATIONS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIES,
  INITIAL_DEMANDS,
  DEFAULT_TRANSPORT_SETTINGS,
} from '../data/seedData.js';

const STORAGE_KEYS = {
  locations: 'sci_locations_v1',
  products: 'sci_products_v1',
  supplies: 'sci_supplies_v1',
  demands: 'sci_demands_v1',
  transportSettings: 'sci_transport_settings_v1',
};

function readItem(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (err) {
    console.error(`Failed to read ${key} from localStorage:`, err);
    return fallback;
  }
}

export function writeStorageItem(keyName, value) {
  const storageKey = STORAGE_KEYS[keyName];
  if (!storageKey) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to write ${storageKey} to localStorage:`, err);
  }
}

export function loadAppData() {
  return {
    locations: readItem(STORAGE_KEYS.locations, INITIAL_LOCATIONS),
    products: readItem(STORAGE_KEYS.products, INITIAL_PRODUCTS),
    supplies: readItem(STORAGE_KEYS.supplies, INITIAL_SUPPLIES),
    demands: readItem(STORAGE_KEYS.demands, INITIAL_DEMANDS),
    transportSettings: readItem(
      STORAGE_KEYS.transportSettings,
      DEFAULT_TRANSPORT_SETTINGS
    ),
  };
}

export function resetToDemoData() {
  writeStorageItem('locations', INITIAL_LOCATIONS);
  writeStorageItem('products', INITIAL_PRODUCTS);
  writeStorageItem('supplies', INITIAL_SUPPLIES);
  writeStorageItem('demands', INITIAL_DEMANDS);
  writeStorageItem('transportSettings', DEFAULT_TRANSPORT_SETTINGS);
  return {
    locations: INITIAL_LOCATIONS,
    products: INITIAL_PRODUCTS,
    supplies: INITIAL_SUPPLIES,
    demands: INITIAL_DEMANDS,
    transportSettings: DEFAULT_TRANSPORT_SETTINGS,
  };
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
