import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHistoryCsv,
  classifyWithKNN,
  computeSoilMetrics,
  deltaE,
  formatPhMarkerPercent,
  getClimateBiasLabel,
  getMoistureDarkeningFactor,
  getVonKriesGains,
  rgbToHex,
  rgbToHsv,
  rgbToLab,
} from './soilMath';
import { CLIMATE_PRESETS, createSeedKnnSamples } from './soilPresets';

const baseClimate = {
  ...CLIMATE_PRESETS.temperate_loam.data,
  isLive: false,
  stamp: 'Offline Ready',
};

test('rgbToHex and rgbToHsv convert primary and neutral colors accurately', () => {
  assert.equal(rgbToHex([255, 0, 128]), '#FF0080');
  assert.equal(rgbToHex([0, 0, 0]), '#000000');
  assert.deepEqual(rgbToHsv([255, 0, 0]), { h: 0, s: 100, v: 100 });
  assert.deepEqual(rgbToHsv([128, 128, 128]), { h: 0, s: 0, v: 50 });
});

test('rgbToLab produces D65 white near L=100, a=0, b=0 and deltaE=0 for identical colors', () => {
  const whiteLab = rgbToLab([255, 255, 255]);
  assert.ok(whiteLab.L > 99.5 && whiteLab.L <= 100.1);
  assert.ok(Math.abs(whiteLab.a) < 0.2);
  assert.ok(Math.abs(whiteLab.b) < 0.2);
  assert.equal(deltaE(whiteLab, whiteLab), 0);
});

test('Von Kries white balance gains normalize warm tint toward D65 neutral target', () => {
  assert.deepEqual(getVonKriesGains(null), [1, 1, 1]);
  const [gR, gG, gB] = getVonKriesGains([240, 200, 150]);
  assert.ok(gB > gG && gG > gR);
  assert.ok(gB <= 1.85 && gR >= 0.55);
});

test('KNN classifier distinguishes loam, acidic laterite, calcareous clay, and saline crust', () => {
  const seeds = createSeedKnnSamples();
  assert.equal(classifyWithKNN([92, 68, 48], 25, 3, seeds).classLabel, 'Optimal Loam');
  assert.equal(classifyWithKNN([158, 76, 52], 28, 3, seeds).classLabel, 'Acidic / Leached');
  assert.equal(classifyWithKNN([198, 188, 166], 15, 3, seeds).classLabel, 'Calcareous / Alkaline');
  assert.equal(classifyWithKNN([222, 219, 212], 10, 3, seeds).classLabel, 'Saline / Degraded');
});

test('computeSoilMetrics separates acidic vs alkaline extract strips and pedology moisture adjustment', () => {
  const seeds = createSeedKnnSamples();
  const acidStrip = computeSoilMetrics({
    mode: 'extract',
    meanRgb: [215, 88, 28],
    meanLab: rgbToLab([215, 88, 28]),
    stdLum: 12,
    meanOxide: 0.72,
    moisturePct: 24,
    knnK: 3,
    knnSamples: seeds,
    microclimate: baseClimate,
    thumb: '',
  });
  const alkStrip = computeSoilMetrics({
    mode: 'extract',
    meanRgb: [16, 118, 168],
    meanLab: rgbToLab([16, 118, 168]),
    stdLum: 12,
    meanOxide: 0,
    moisturePct: 24,
    knnK: 3,
    knnSamples: seeds,
    microclimate: baseClimate,
    thumb: '',
  });

  assert.ok(acidStrip.estPh < 5.5, `Expected acidic strip pH < 5.5, got ${acidStrip.estPh}`);
  assert.ok(alkStrip.estPh > 8.0, `Expected alkaline strip pH > 8.0, got ${alkStrip.estPh}`);

  const dryFactor = getMoistureDarkeningFactor(10);
  const wetFactor = getMoistureDarkeningFactor(45);
  assert.ok(wetFactor > dryFactor);
});

test('climate bias labels and pH marker percent handle boundaries', () => {
  assert.equal(getClimateBiasLabel(28, 2.1), 'Leaching Bias');
  assert.equal(getClimateBiasLabel(0, 7.8), 'Evap / Salt Bias');
  assert.equal(getClimateBiasLabel(2, 3.2), 'Balanced');
  assert.equal(formatPhMarkerPercent(2.0), 2);
  assert.equal(formatPhMarkerPercent(12.0), 98);
});

test('buildHistoryCsv safely escapes commas, quotes, and special characters like #', () => {
  const csv = buildHistoryCsv([
    {
      id: 1,
      stamp: '12/22/2026, 5:30 AM',
      label: 'North "Block" #2, Ridge',
      mode: 'pedology',
      estPh: '6.8',
      somPct: 4.9,
      salinityRisk: 'Low',
      knnClass: 'Optimal Loam',
      moisturePct: 26,
      soilTemp: '18.0',
      thumb: '',
    },
  ]);

  assert.ok(csv.includes('"North ""Block"" #2, Ridge"'));
  assert.ok(csv.includes('"12/22/2026, 5:30 AM"'));
  assert.equal(csv.split('\n').length, 2);
});
