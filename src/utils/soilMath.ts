import type {
  AnalysisMode,
  HsvColor,
  InspectionRecord,
  KnnSample,
  LabColor,
  MicroclimateState,
  RgbTuple,
  RiskTone,
  SoilAnalysisResult,
  SoilClassLabel,
} from '../types/soil';

export const KNN_CLASSES: SoilClassLabel[] = [
  'Optimal Loam',
  'Acidic / Leached',
  'Calcareous / Alkaline',
  'Saline / Degraded',
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function rgbToHex([r, g, b]: RgbTuple): string {
  return (
    '#' +
    [r, g, b]
      .map((channel) =>
        Math.round(clamp(channel, 0, 255))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsv([r, g, b]: RgbTuple): HsvColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  const s = max === 0 ? 0 : delta / max;
  const v = max;

  if (delta !== 0) {
    if (max === rn) {
      h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
    } else if (max === gn) {
      h = ((bn - rn) / delta + 2) / 6;
    } else {
      h = ((rn - gn) / delta + 4) / 6;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

export function rgbToLab([r, g, b]: RgbTuple): LabColor {
  const linearize = (channel: number) => {
    const normalized = channel / 255;
    return normalized > 0.04045
      ? Math.pow((normalized + 0.055) / 1.055, 2.4)
      : normalized / 12.92;
  };

  const lr = linearize(r);
  const lg = linearize(g);
  const lb = linearize(b);

  // D65 reference illuminant
  const x = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) / 0.95047;
  const y = (lr * 0.2126729 + lg * 0.7151522 + lb * 0.072175) / 1.0;
  const z = (lr * 0.0193339 + lg * 0.119192 + lb * 0.9503041) / 1.08883;

  const f = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

  return {
    L: 116 * f(y) - 16,
    a: 500 * (f(x) - f(y)),
    b: 200 * (f(y) - f(z)),
  };
}

export function deltaE(l1: LabColor, l2: LabColor): number {
  return Math.sqrt(
    Math.pow(l1.L - l2.L, 2) +
      Math.pow(l1.a - l2.a, 2) +
      Math.pow(l1.b - l2.b, 2)
  );
}

export function getVonKriesGains(wbRefRGB: RgbTuple | null): RgbTuple {
  if (!wbRefRGB) return [1, 1, 1];
  const [wr, wg, wb] = wbRefRGB;
  const refTarget = 235;
  return [
    clamp(refTarget / Math.max(35, wr), 0.55, 1.85),
    clamp(refTarget / Math.max(35, wg), 0.55, 1.85),
    clamp(refTarget / Math.max(35, wb), 0.55, 1.85),
  ];
}

export function getMoistureDarkeningFactor(moisturePct: number): number {
  return 1 + clamp((moisturePct - 15) / 100, -0.05, 0.45);
}

export function getClimateBiasLabel(rainMm: number, et0Mm: number): string {
  const balance = rainMm - et0Mm;
  if (balance > 8) return 'Leaching Bias';
  if (balance < -3.5) return 'Evap / Salt Bias';
  return 'Balanced';
}

export function classifyWithKNN(
  rgb: RgbTuple,
  moisturePct: number,
  k: number,
  samples: KnnSample[]
): { classLabel: SoilClassLabel; nearestDist: number } {
  if (samples.length === 0) {
    return { classLabel: 'Optimal Loam', nearestDist: 0 };
  }

  const lab = rgbToLab(rgb);
  const scored = samples.map((sample) => {
    const sampleLab = sample.lab ?? rgbToLab(sample.rgb);
    const colorDist = deltaE(lab, sampleLab);
    const moistDist = Math.abs(moisturePct - (sample.moisture ?? 20)) * 0.35;
    const dist = Math.sqrt(colorDist * colorDist + moistDist * moistDist);
    return { classLabel: sample.classLabel, dist };
  });

  scored.sort((a, b) => a.dist - b.dist);
  const neighbors = scored.slice(0, clamp(k, 1, scored.length));

  const votes: Partial<Record<SoilClassLabel, number>> = {};
  for (const neighbor of neighbors) {
    const weight = 1 / (neighbor.dist + 0.25);
    votes[neighbor.classLabel] = (votes[neighbor.classLabel] ?? 0) + weight;
  }

  let bestClass: SoilClassLabel = KNN_CLASSES[0];
  let bestScore = -1;
  for (const cls of KNN_CLASSES) {
    const score = votes[cls] ?? -1;
    if (score > bestScore) {
      bestScore = score;
      bestClass = cls;
    }
  }

  return {
    classLabel: bestClass,
    nearestDist: Number(neighbors[0].dist.toFixed(1)),
  };
}

export function computeSoilMetrics(input: {
  mode: AnalysisMode;
  meanRgb: RgbTuple;
  meanLab: LabColor;
  stdLum: number;
  meanOxide: number;
  moisturePct: number;
  knnK: number;
  knnSamples: KnnSample[];
  microclimate: MicroclimateState;
  thumb: string;
}): Omit<SoilAnalysisResult, 'thumb'> & { thumb: string } {
  const {
    mode,
    meanRgb,
    stdLum,
    meanOxide,
    moisturePct,
    knnK,
    knnSamples,
    microclimate,
    thumb,
  } = input;

  const meanHsv = rgbToHsv(meanRgb);
  const meanLab: LabColor = {
    L: Number(input.meanLab.L.toFixed(1)),
    a: Number(input.meanLab.a.toFixed(1)),
    b: Number(input.meanLab.b.toFixed(1)),
  };

  const moistFactor = getMoistureDarkeningFactor(moisturePct);
  const compL = clamp(meanLab.L * moistFactor, 5, 98);
  const netMoistureBalance = microclimate.rainMm - microclimate.et0Mm;
  const climatePhShift = clamp(netMoistureBalance * 0.015, -0.45, 0.35);

  let estPh = 6.8;
  let somPct = 3.2;
  let salinityRisk = 'Low';
  let cecRating = 'Moderate (14–20 cmol/kg)';
  let primarySummary = '';
  let adviceTitle = '';
  let adviceBody = '';

  if (mode === 'pedology') {
    const darknessCue = clamp((78 - compL) / 58, 0, 1);
    somPct = Number((0.6 + Math.pow(darknessCue, 1.35) * 9.8).toFixed(1));

    estPh = Number(
      clamp(
        6.95 -
          meanLab.a * 0.048 +
          meanLab.b * 0.018 +
          (compL > 66 ? 0.55 : 0) +
          climatePhShift,
        4.2,
        9.2
      ).toFixed(1)
    );

    const paleSalineScore =
      (compL > 72 && meanHsv.s < 24 ? 1.0 : 0.0) +
      (netMoistureBalance < -3.5 ? 0.45 : 0.0);

    if (paleSalineScore >= 1.15 || (meanLab.L > 76 && meanHsv.s < 18)) {
      salinityRisk = 'Elevated (Crust / EC Watch)';
    } else if (paleSalineScore >= 0.55 || meanLab.b > 24) {
      salinityRisk = 'Moderate (Calcareous / Dry)';
    } else {
      salinityRisk = 'Low';
    }

    const cecVal = Math.round(
      clamp(7 + somPct * 2.4 + (stdLum > 24 ? 3 : 0), 5, 42)
    );
    const cecBand = cecVal >= 18 ? 'High' : cecVal >= 11 ? 'Moderate' : 'Low';
    cecRating = `~${cecVal} cmol(+)/kg (${cecBand})`;

    if (estPh < 6.0) {
      primarySummary = 'Acidic / Oxide-Rich Soil Profile';
      adviceTitle = `Acidic Soil Screening (Est. pH ${estPh.toFixed(1)})`;
      adviceBody =
        'Elevated iron-oxide and acidity cues may limit phosphorus availability and increase aluminum or manganese solubility. Consider agricultural calcitic or dolomitic lime after a lab pH buffer test, and incorporate compost to build organic buffering.';
    } else if (estPh > 7.8) {
      primarySummary = 'Alkaline / Calcareous Soil Profile';
      adviceTitle = `Alkaline / Calcareous Screening (Est. pH ${estPh.toFixed(1)})`;
      adviceBody =
        'Higher pH and carbonate or salinity cues can lock up iron, zinc, and manganese. Incorporate organic matter or compost, apply elemental sulfur only where lab-verified, and manage irrigation leaching to prevent surface salt crusting.';
    } else {
      primarySummary = 'Near-Neutral / Balanced Loam Profile';
      adviceTitle = `Balanced pH Screening (Est. pH ${estPh.toFixed(1)}, SOM ~${somPct}%)`;
      adviceBody =
        'Near-neutral pH supports broad macronutrient (N, P, K) availability. Maintain organic matter through cover crops or compost and confirm baseline NPK and micronutrients with periodic laboratory testing.';
    }
  } else {
    // Soil-extract / indicator test strip mode (pH 4.0 - 9.5)
    const rbDiff = (meanRgb[2] - meanRgb[0]) / 255;
    const gbDiff = (meanRgb[1] - meanRgb[0]) / 255;
    estPh = Number(clamp(6.8 + rbDiff * 2.3 + gbDiff * 0.65, 4.0, 9.5).toFixed(1));
    somPct = Number(clamp((100 - meanLab.L) * 0.08, 0.2, 6.5).toFixed(1));
    salinityRisk = meanHsv.s > 45 ? 'High Dye Chroma' : 'Moderate Suspension';
    cecRating =
      estPh < 6.0
        ? 'Acidic Extract Buffering'
        : estPh > 7.6
          ? 'Alkaline Carbonate Buffering'
          : 'Near-Neutral Extract';
    primarySummary = `Extract / Strip Readout (~pH ${estPh.toFixed(1)})`;
    adviceTitle = `Soil-Extract / Strip Estimate (pH ${estPh.toFixed(1)})`;
    adviceBody = `Optical strip or suspension response indicates ${
      estPh < 6.2
        ? 'an acidic reaction (consider agricultural liming after lab confirmation)'
        : estPh > 7.6
          ? 'an alkaline reaction (consider organic acidifiers or gypsum if sodic)'
          : 'a near-neutral reaction suitable for most crops'
    }. Verify quantitative readings with a calibrated digital pH meter.`;
  }

  const knn = classifyWithKNN(meanRgb, moisturePct, knnK, knnSamples);

  const isSevere =
    salinityRisk.startsWith('Elevated') || estPh < 5.0 || estPh > 8.6;
  const isCaution =
    salinityRisk.startsWith('Moderate') || estPh < 6.0 || estPh > 7.8;
  const riskTone: RiskTone = isSevere
    ? 'alert'
    : isCaution
      ? 'caution'
      : 'optimal';

  return {
    mode,
    estPh,
    somPct,
    meanOxide: Number(meanOxide.toFixed(2)),
    salinityRisk,
    cecRating,
    primarySummary,
    adviceTitle,
    adviceBody,
    meanRgb,
    meanHsv,
    meanLab,
    compL: Number(compL.toFixed(1)),
    stdLum: Number(stdLum.toFixed(1)),
    knnClass: knn.classLabel,
    knnDist: knn.nearestDist,
    riskTone,
    moisturePct,
    soilTemp: microclimate.soilTemp0_7,
    thumb,
  };
}

export function formatPhMarkerPercent(ph: number): number {
  return clamp(((ph - 4.0) / (9.5 - 4.0)) * 100, 2, 98);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildHistoryCsv(records: InspectionRecord[]): string {
  const headers = [
    'Timestamp',
    'Sample Label',
    'Mode',
    'Est pH',
    'Est SOM %',
    'Salinity Risk',
    'KNN Class',
    'Moisture %',
    'Soil Temp C',
  ];

  const rows = records.map((record) =>
    [
      escapeCsvCell(record.stamp),
      escapeCsvCell(record.label),
      escapeCsvCell(record.mode === 'pedology' ? 'Surface' : 'Extract/Strip'),
      escapeCsvCell(record.estPh),
      escapeCsvCell(record.somPct),
      escapeCsvCell(record.salinityRisk),
      escapeCsvCell(record.knnClass),
      escapeCsvCell(record.moisturePct),
      escapeCsvCell(record.soilTemp),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
