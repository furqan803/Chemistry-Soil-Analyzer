import type {
  AnalysisMode,
  ClimatePresetKey,
  KnnSample,
  MicroclimateState,
  RgbTuple,
  SoilClassLabel,
  SyntheticSoilKey,
} from '../types/soil';
import { clamp, rgbToLab } from './soilMath';

export interface SoilPresetOption {
  key: SyntheticSoilKey;
  label: string;
  shortLabel: string;
  mode: AnalysisMode;
}

export const SOIL_PRESET_OPTIONS: SoilPresetOption[] = [
  {
    key: 'loam_rich',
    label: 'Rich Dark Loam (High Humus, Balanced)',
    shortLabel: 'Rich Dark Loam',
    mode: 'pedology',
  },
  {
    key: 'calcareous_clay',
    label: 'Calcareous Alkaline Clay (Pale Chalky Carbonate)',
    shortLabel: 'Calcareous Clay',
    mode: 'pedology',
  },
  {
    key: 'acid_laterite',
    label: 'Acidic Laterite / Red Soil (Iron Oxide Rubefaction)',
    shortLabel: 'Acidic Laterite',
    mode: 'pedology',
  },
  {
    key: 'saline_crust',
    label: 'Saline White-Crust Soil (Salt Efflorescence)',
    shortLabel: 'Saline Crust',
    mode: 'pedology',
  },
  {
    key: 'sandy_quartz',
    label: 'Sandy Quartz Soil (Low SOM, Coarse Grain)',
    shortLabel: 'Sandy Quartz',
    mode: 'pedology',
  },
  {
    key: 'peat_organic',
    label: 'Peaty Organic Topsoil (Dark Fibrous Humus)',
    shortLabel: 'Peaty Organic',
    mode: 'pedology',
  },
  {
    key: 'ph_strip_acid',
    label: 'Extract Strip: Acidic (~pH 5.2 Orange-Red)',
    shortLabel: 'Acidic pH Strip',
    mode: 'extract',
  },
  {
    key: 'ph_strip_alk',
    label: 'Extract Strip: Alkaline (~pH 8.4 Blue-Green)',
    shortLabel: 'Alkaline pH Strip',
    mode: 'extract',
  },
];

export const CLIMATE_PRESETS: Record<
  ClimatePresetKey,
  { label: string; data: Omit<MicroclimateState, 'isLive' | 'stamp'> }
> = {
  temperate_loam: {
    label: 'Temperate Loam Climate (Soil 18°C, Moist 26%, Rain 2mm, ET0 3.2mm)',
    data: {
      location: 'Temperate Loam Microclimate',
      soilTemp0_7: 18.0,
      soilTemp7_28: 17.2,
      soilMoist0_7: 26,
      soilMoist7_28: 28,
      rainMm: 2.0,
      et0Mm: 3.2,
      airTempC: 21.5,
      rhPct: 62,
    },
  },
  arid_saline: {
    label: 'Arid High-Evaporation Climate (Soil 31°C, Dry 9%, Rain 0mm, ET0 7.8mm)',
    data: {
      location: 'Arid High-Evap Microclimate',
      soilTemp0_7: 31.0,
      soilTemp7_28: 28.5,
      soilMoist0_7: 9,
      soilMoist7_28: 12,
      rainMm: 0.0,
      et0Mm: 7.8,
      airTempC: 35.0,
      rhPct: 24,
    },
  },
  humid_leaching: {
    label: 'High-Rainfall Leaching Climate (Soil 24°C, Wet 42%, Rain 28mm, ET0 2.1mm)',
    data: {
      location: 'High-Rainfall Leaching Zone',
      soilTemp0_7: 24.0,
      soilTemp7_28: 22.8,
      soilMoist0_7: 42,
      soilMoist7_28: 40,
      rainMm: 28.0,
      et0Mm: 2.1,
      airTempC: 26.5,
      rhPct: 86,
    },
  },
  cool_peat: {
    label: 'Cool Humid Topsoil (Soil 11°C, Moist 35%, Rain 8mm, ET0 1.4mm)',
    data: {
      location: 'Cool Humid Organic Topsoil',
      soilTemp0_7: 11.0,
      soilTemp7_28: 10.5,
      soilMoist0_7: 35,
      soilMoist7_28: 36,
      rainMm: 8.0,
      et0Mm: 1.4,
      airTempC: 13.0,
      rhPct: 78,
    },
  },
};

const SEED_RAW: Array<{
  classLabel: SoilClassLabel;
  rgb: RgbTuple;
  moisture: number;
  note: string;
}> = [
  { classLabel: 'Optimal Loam', rgb: [92, 68, 48], moisture: 25, note: 'Rich dark loam seed' },
  { classLabel: 'Optimal Loam', rgb: [108, 82, 58], moisture: 20, note: 'Balanced humus loam' },
  { classLabel: 'Optimal Loam', rgb: [84, 62, 44], moisture: 30, note: 'Moist fertile topsoil' },
  { classLabel: 'Acidic / Leached', rgb: [158, 76, 52], moisture: 28, note: 'Iron-rich acidic red soil' },
  { classLabel: 'Acidic / Leached', rgb: [142, 68, 48], moisture: 35, note: 'Leached laterite horizon' },
  { classLabel: 'Acidic / Leached', rgb: [166, 88, 60], moisture: 22, note: 'Weathered oxide clay' },
  { classLabel: 'Calcareous / Alkaline', rgb: [198, 188, 166], moisture: 15, note: 'Calcareous pale marl' },
  { classLabel: 'Calcareous / Alkaline', rgb: [184, 174, 152], moisture: 18, note: 'Carbonate-rich clay' },
  { classLabel: 'Calcareous / Alkaline', rgb: [206, 196, 176], moisture: 12, note: 'Alkaline chalky soil' },
  { classLabel: 'Saline / Degraded', rgb: [222, 219, 212], moisture: 10, note: 'White salt crust surface' },
  { classLabel: 'Saline / Degraded', rgb: [212, 206, 194], moisture: 14, note: 'Efflorescent saline soil' },
  { classLabel: 'Saline / Degraded', rgb: [196, 188, 174], moisture: 12, note: 'Degraded salt-affected' },
];

export function createSeedKnnSamples(): KnnSample[] {
  return SEED_RAW.map((sample, idx) => ({
    id: `seed_${idx}`,
    classLabel: sample.classLabel,
    rgb: [...sample.rgb] as RgbTuple,
    lab: rgbToLab(sample.rgb),
    moisture: sample.moisture,
    note: sample.note,
    isCustom: false,
  }));
}

// Deterministic pseudo-random generator so synthetic soil samples look consistent across renders
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function renderSyntheticSoilCanvas(presetKey: SyntheticSoilKey): {
  canvas: HTMLCanvasElement;
  mode: AnalysisMode;
} {
  const width = 680;
  const height = 420;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, mode: 'pedology' };
  }

  const rand = createSeededRandom(
    presetKey.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );

  if (presetKey === 'ph_strip_acid' || presetKey === 'ph_strip_alk') {
    const isAcid = presetKey === 'ph_strip_acid';
    ctx.fillStyle = '#ece8dd';
    ctx.fillRect(0, 0, width, height);

    // Strip paper holder
    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(60, 72, 560, 276);
    ctx.strokeStyle = '#cbc5b6';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 72, 560, 276);

    // Large, realistic indicator dye pads filling the central sampling ROI cleanly
    const padColors = isAcid
      ? ['#c92a2a', '#d9480f', '#e67700', '#b83227']
      : ['#0f766e', '#0369a1', '#1d4ed8', '#0e7490'];

    padColors.forEach((col, i) => {
      const px = 86 + i * 130;
      const py = 104;
      const pw = 118;
      const ph = 212;
      ctx.fillStyle = col;
      ctx.fillRect(px, py, pw, ph);

      for (let g = 0; g < 360; g++) {
        ctx.fillStyle =
          g % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(
          px + rand() * (pw - 4),
          py + rand() * (ph - 4),
          4,
          4
        );
      }
    });

    return { canvas, mode: 'extract' };
  }

  const palettes: Record<
    Exclude<SyntheticSoilKey, 'ph_strip_acid' | 'ph_strip_alk'>,
    {
      base: RgbTuple;
      grain: number;
      pebbleCol: string;
      fleckCol: string;
      crust: boolean;
    }
  > = {
    loam_rich: {
      base: [92, 68, 48],
      grain: 26,
      pebbleCol: 'rgba(130,115,95,0.45)',
      fleckCol: 'rgba(35,24,16,0.55)',
      crust: false,
    },
    calcareous_clay: {
      base: [196, 186, 164],
      grain: 18,
      pebbleCol: 'rgba(225,218,202,0.5)',
      fleckCol: 'rgba(155,142,118,0.4)',
      crust: false,
    },
    acid_laterite: {
      base: [158, 76, 52],
      grain: 28,
      pebbleCol: 'rgba(115,42,24,0.5)',
      fleckCol: 'rgba(195,98,64,0.45)',
      crust: false,
    },
    saline_crust: {
      base: [218, 214, 205],
      grain: 16,
      pebbleCol: 'rgba(245,243,238,0.7)',
      fleckCol: 'rgba(165,158,144,0.35)',
      crust: true,
    },
    sandy_quartz: {
      base: [194, 172, 134],
      grain: 32,
      pebbleCol: 'rgba(235,222,196,0.55)',
      fleckCol: 'rgba(140,116,82,0.4)',
      crust: false,
    },
    peat_organic: {
      base: [56, 42, 32],
      grain: 34,
      pebbleCol: 'rgba(88,66,44,0.45)',
      fleckCol: 'rgba(24,18,14,0.65)',
      crust: false,
    },
  };

  const cfg = palettes[presetKey] ?? palettes.loam_rich;
  ctx.fillStyle = `rgb(${cfg.base[0]}, ${cfg.base[1]}, ${cfg.base[2]})`;
  ctx.fillRect(0, 0, width, height);

  // Soil aggregates and crumbs
  for (let i = 0; i < 1600; i++) {
    const gx = rand() * width;
    const gy = rand() * height;
    const rad = 1.5 + rand() * (cfg.grain * 0.16);
    const delta = Math.round((rand() - 0.5) * 34);
    const r = clamp(cfg.base[0] + delta, 0, 255);
    const g = clamp(cfg.base[1] + delta, 0, 255);
    const b = clamp(cfg.base[2] + delta, 0, 255);
    ctx.fillStyle = `rgba(${r},${g},${b},0.65)`;
    ctx.beginPath();
    ctx.arc(gx, gy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pebbles and organic flecks
  for (let p = 0; p < 55; p++) {
    const px = rand() * width;
    const py = rand() * height;
    const pr = 3 + rand() * 7;
    ctx.fillStyle = p % 3 === 0 ? cfg.fleckCol : cfg.pebbleCol;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.2, pr * 0.8, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // White salt efflorescence patches for saline crust soil
  if (cfg.crust) {
    for (let s = 0; s < 35; s++) {
      ctx.fillStyle = 'rgba(252, 250, 245, 0.58)';
      ctx.beginPath();
      ctx.arc(rand() * width, rand() * height, 8 + rand() * 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { canvas, mode: 'pedology' };
}
