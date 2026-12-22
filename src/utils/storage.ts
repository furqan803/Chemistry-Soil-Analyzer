import type { InspectionRecord, KnnSample } from '../types/soil';
import { createSeedKnnSamples } from './soilPresets';

const HISTORY_KEY = 'ai_soil_chem_history_v1';
const KNN_KEY = 'ai_soil_chem_knn_v1';

export function loadHistoryRecords(): InspectionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryRecords(records: InspectionRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadKnnSamples(): KnnSample[] {
  try {
    const raw = localStorage.getItem(KNN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to deterministic seeds
  }
  const seeds = createSeedKnnSamples();
  saveKnnSamples(seeds);
  return seeds;
}

export function saveKnnSamples(samples: KnnSample[]): void {
  try {
    localStorage.setItem(KNN_KEY, JSON.stringify(samples));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
