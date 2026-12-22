export type AnalysisMode = 'pedology' | 'extract';
export type ViewMode = 'overlay' | 'balanced' | 'oxide_map';
export type RiskTone = 'optimal' | 'caution' | 'alert';

export type SoilClassLabel =
  | 'Optimal Loam'
  | 'Acidic / Leached'
  | 'Calcareous / Alkaline'
  | 'Saline / Degraded';

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

export type RgbTuple = [number, number, number];

export interface KnnSample {
  id: string;
  classLabel: SoilClassLabel;
  rgb: RgbTuple;
  lab: LabColor;
  moisture: number;
  note: string;
  isCustom: boolean;
}

export interface MicroclimateState {
  location: string;
  isLive: boolean;
  stamp: string;
  soilTemp0_7: number;
  soilTemp7_28: number;
  soilMoist0_7: number;
  soilMoist7_28: number;
  rainMm: number;
  et0Mm: number;
  airTempC: number;
  rhPct: number;
}

export interface SoilAnalysisResult {
  mode: AnalysisMode;
  estPh: number;
  somPct: number;
  meanOxide: number;
  salinityRisk: string;
  cecRating: string;
  primarySummary: string;
  adviceTitle: string;
  adviceBody: string;
  meanRgb: RgbTuple;
  meanHsv: HsvColor;
  meanLab: LabColor;
  compL: number;
  stdLum: number;
  knnClass: SoilClassLabel;
  knnDist: number;
  riskTone: RiskTone;
  moisturePct: number;
  soilTemp: number;
  thumb: string;
}

export interface InspectionRecord {
  id: number;
  stamp: string;
  label: string;
  mode: AnalysisMode;
  estPh: string;
  somPct: number;
  salinityRisk: string;
  knnClass: SoilClassLabel;
  moisturePct: number;
  soilTemp: string;
  thumb: string;
}

export type SyntheticSoilKey =
  | 'loam_rich'
  | 'calcareous_clay'
  | 'acid_laterite'
  | 'saline_crust'
  | 'sandy_quartz'
  | 'peat_organic'
  | 'ph_strip_acid'
  | 'ph_strip_alk';

export type ClimatePresetKey =
  | 'temperate_loam'
  | 'arid_saline'
  | 'humid_leaching'
  | 'cool_peat';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'error';
}
