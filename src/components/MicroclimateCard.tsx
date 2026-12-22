import React, { useState } from 'react';
import { LocateFixed, Search } from 'lucide-react';
import type { ClimatePresetKey, MicroclimateState } from '../types/soil';
import { CLIMATE_PRESETS } from '../utils/soilPresets';
import {
  getClimateBiasLabel,
  getMoistureDarkeningFactor,
} from '../utils/soilMath';

interface MicroclimateCardProps {
  microclimate: MicroclimateState;
  moisturePct: number;
  selectedPreset: ClimatePresetKey | '';
  fetching: boolean;
  onFetchCity: (city: string) => void;
  onFetchGps: () => void;
  onSelectPreset: (key: ClimatePresetKey) => void;
  onUpdateField: (
    field: 'soilMoist0_7' | 'rainMm' | 'soilTemp0_7' | 'et0Mm',
    value: number
  ) => void;
}

export function MicroclimateCard({
  microclimate,
  moisturePct,
  selectedPreset,
  fetching,
  onFetchCity,
  onFetchGps,
  onSelectPreset,
  onUpdateField,
}: MicroclimateCardProps) {
  const [cityInput, setCityInput] = useState('');

  const moistFactor = getMoistureDarkeningFactor(moisturePct);
  const climateBias = getClimateBiasLabel(
    microclimate.rainMm,
    microclimate.et0Mm
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onFetchCity(cityInput);
  };

  return (
    <section
      id="microclimate"
      className="print-card overflow-hidden rounded-xl border border-[#d6d2c7] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e2d9] bg-[#eeece6] px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-[#1a211b]">
          Weather &amp; Soil Microclimate
        </h2>
        <span className="font-mono text-xs text-[#434d44]">
          {microclimate.isLive ? 'Live Open-Meteo' : 'Offline Preset'} ·{' '}
          {microclimate.stamp}
        </span>
      </div>

      <div className="space-y-4 p-4">
        <form onSubmit={handleSubmit} className="no-print flex flex-wrap gap-2">
          <label htmlFor="wxCityInput" className="sr-only">
            City or town name
          </label>
          <input
            id="wxCityInput"
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="City (e.g., Chakwal, Fresno, Nairobi)"
            className="min-h-10 min-w-[160px] flex-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs text-[#1a211b] outline-none placeholder:text-[#667067] focus:border-[#1f5a38]"
          />
          <button
            type="submit"
            disabled={fetching}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5a38] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a] disabled:opacity-55"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            {fetching ? 'Fetching...' : 'Fetch Live'}
          </button>
          <button
            type="button"
            disabled={fetching}
            onClick={onFetchGps}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-semibold text-[#1a211b] transition-colors hover:border-[#1f5a38] hover:bg-[#f5f4f0] disabled:opacity-55"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            GPS
          </button>
        </form>

        <div className="no-print">
          <label htmlFor="wxPresetSelect" className="sr-only">
            Offline microclimate scenario
          </label>
          <select
            id="wxPresetSelect"
            value={selectedPreset}
            onChange={(e) => {
              const key = e.target.value as ClimatePresetKey | '';
              if (key) onSelectPreset(key);
            }}
            className="min-h-10 w-full rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#1a211b] outline-none focus:border-[#1f5a38]"
          >
            <option value="">Select offline microclimate scenario...</option>
            {(Object.keys(CLIMATE_PRESETS) as ClimatePresetKey[]).map((key) => (
              <option key={key} value={key}>
                {CLIMATE_PRESETS[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
          <span
            className="font-semibold text-[#1a211b]"
            data-testid="wx-location"
          >
            {microclimate.location}
          </span>
          <span className="text-[#667067]">Open-Meteo + Local Fusion</span>
        </div>

        {/* 6 Tabular Microclimate KPIs */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-[#e5e2d9] py-3 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Soil Temp (0–7 / 7–28 cm)
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1a211b]">
              {microclimate.soilTemp0_7.toFixed(1)}° /{' '}
              {microclimate.soilTemp7_28.toFixed(1)}°C
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Soil Moist (0–7 / 7–28 cm)
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1a211b]">
              {Math.round(microclimate.soilMoist0_7)}% /{' '}
              {Math.round(microclimate.soilMoist7_28)}%
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Rain / ET0
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1a211b]">
              {microclimate.rainMm.toFixed(1)} / {microclimate.et0Mm.toFixed(1)}{' '}
              mm
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Air Temp / RH
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1a211b]">
              {microclimate.airTempC.toFixed(1)}°C /{' '}
              {Math.round(microclimate.rhPct)}%
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Moisture Darkening
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#1a211b]">
              {moistFactor.toFixed(2)}× L* Adj
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Leaching / Salinization
            </dt>
            <dd
              className="mt-0.5 font-mono text-sm font-semibold text-[#1a211b]"
              data-testid="wx-climate-bias"
            >
              {climateBias}
            </dd>
          </div>
        </dl>

        {/* Microclimate Override Sliders */}
        <div className="no-print grid grid-cols-1 gap-4 rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-3.5 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="wxSoilMoistSlider"
                className="font-semibold text-[#1a211b]"
              >
                Topsoil Moisture (0–7 cm)
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {Math.round(microclimate.soilMoist0_7)}%
              </span>
            </div>
            <input
              id="wxSoilMoistSlider"
              type="range"
              min={3}
              max={55}
              value={Math.round(microclimate.soilMoist0_7)}
              onChange={(e) =>
                onUpdateField('soilMoist0_7', Number(e.target.value))
              }
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="wxRainSlider"
                className="font-semibold text-[#1a211b]"
              >
                Recent Rainfall
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {Math.round(microclimate.rainMm)} mm
              </span>
            </div>
            <input
              id="wxRainSlider"
              type="range"
              min={0}
              max={60}
              value={Math.round(microclimate.rainMm)}
              onChange={(e) => onUpdateField('rainMm', Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="wxTempSlider"
                className="font-semibold text-[#1a211b]"
              >
                Soil Surface Temp
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {Math.round(microclimate.soilTemp0_7)}°C
              </span>
            </div>
            <input
              id="wxTempSlider"
              type="range"
              min={-2}
              max={45}
              value={Math.round(microclimate.soilTemp0_7)}
              onChange={(e) =>
                onUpdateField('soilTemp0_7', Number(e.target.value))
              }
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="wxEt0Slider"
                className="font-semibold text-[#1a211b]"
              >
                Evapotranspiration (ET0)
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {microclimate.et0Mm.toFixed(1)} mm
              </span>
            </div>
            <input
              id="wxEt0Slider"
              type="range"
              min={5}
              max={110}
              value={Math.round(microclimate.et0Mm * 10)}
              onChange={(e) =>
                onUpdateField('et0Mm', Number(e.target.value) / 10)
              }
              className="lab-slider"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
