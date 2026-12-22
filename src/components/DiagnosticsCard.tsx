import React, { useState } from 'react';
import { Save } from 'lucide-react';
import type { SoilAnalysisResult } from '../types/soil';
import { formatPhMarkerPercent } from '../utils/soilMath';

interface DiagnosticsCardProps {
  analysis: SoilAnalysisResult | null;
  knnK: number;
  onSaveInspection: (label: string) => void;
}

export function DiagnosticsCard({
  analysis,
  knnK,
  onSaveInspection,
}: DiagnosticsCardProps) {
  const [plotLabel, setPlotLabel] = useState('');

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    onSaveInspection(plotLabel);
    setPlotLabel('');
  };

  const toneColor =
    analysis?.riskTone === 'alert'
      ? 'text-[#a8421f]'
      : analysis?.riskTone === 'caution'
        ? 'text-[#9a6511]'
        : 'text-[#1f5a38]';

  const toneBorder =
    analysis?.riskTone === 'alert'
      ? 'border-[#a8421f]'
      : analysis?.riskTone === 'caution'
        ? 'border-[#9a6511]'
        : 'border-[#1f5a38]';

  const toneGlyph =
    analysis?.riskTone === 'alert'
      ? '✖'
      : analysis?.riskTone === 'caution'
        ? '▲'
        : '●';

  const markerLeft = analysis ? formatPhMarkerPercent(analysis.estPh) : 45;
  const oxideScore = analysis ? Math.round(analysis.meanOxide * 100) : null;

  return (
    <section className="print-card overflow-hidden rounded-xl border border-[#d6d2c7] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e2d9] bg-[#eeece6] px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-[#1a211b]">
          Soil Chemistry Diagnostics
        </h2>
        <span
          data-testid="risk-status"
          className={`text-xs font-semibold ${toneColor}`}
        >
          {analysis ? `${toneGlyph} ${analysis.knnClass}` : 'Awaiting Sample'}
        </span>
      </div>

      <div className="space-y-4 p-4">
        {/* Hero pH Spectrum Block */}
        <div className="flex flex-col gap-4 rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-4 sm:flex-row sm:items-center">
          <div
            data-testid="ph-badge-box"
            className={`min-w-[122px] rounded-lg border-2 bg-white px-4 py-3 text-center transition-colors ${toneBorder}`}
          >
            <div
              data-testid="est-ph-value"
              className={`font-mono text-3xl font-bold leading-none tabular-nums ${toneColor}`}
            >
              {analysis ? analysis.estPh.toFixed(1) : '--'}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[#667067]">
              {analysis?.mode === 'extract'
                ? 'Extract / Strip pH'
                : 'Est. Soil pH'}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p
              data-testid="knn-prediction-title"
              className="text-sm font-semibold text-[#1a211b]"
            >
              {analysis
                ? `${analysis.knnClass} · ${analysis.primarySummary}`
                : 'KNN Classification: Awaiting sample'}
            </p>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-[#434d44]">
              {analysis
                ? `Nearest ΔE*: ${analysis.knnDist} (K=${knnK}) · Moist-adj L*: ${analysis.compL}`
                : 'Nearest neighbor distance (ΔE*): --'}
            </p>

            {/* Calibrated pH Spectrum Scale */}
            <div className="mt-3">
              <div
                className="relative h-2.5 w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #b91c1c 0%, #d97706 30%, #1f5a38 52%, #0369a1 76%, #6d28d9 100%)',
                }}
              >
                <div
                  data-testid="ph-marker"
                  className="absolute -top-1 h-[18px] w-1.5 -translate-x-1/2 rounded-xs border border-white bg-[#1a211b] shadow-xs transition-all duration-200"
                  style={{ left: `${markerLeft}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-[#667067]">
                <span>4.0 Acid</span>
                <span>5.5</span>
                <span>6.8 Neutral</span>
                <span>8.0</span>
                <span>9.5 Alk</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Metric Chemistry Readouts */}
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-b border-[#e5e2d9] pb-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Est. Soil Organic Matter (SOM)
            </dt>
            <dd
              data-testid="metric-som"
              className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#1a211b]"
            >
              {analysis ? `${analysis.somPct.toFixed(1)} %` : '-- %'}
            </dd>
            <dd className="text-xs text-[#434d44]">
              {analysis
                ? `Moist-adj L* ${analysis.compL} (${analysis.moisturePct}% H₂O)`
                : 'Moisture-compensated humus cue'}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Iron Oxide / Rubefaction
            </dt>
            <dd
              data-testid="metric-oxide"
              className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#1a211b]"
            >
              {oxideScore !== null ? `${oxideScore} / 100` : '--'}
            </dd>
            <dd className="text-xs text-[#434d44]">
              {oxideScore !== null
                ? oxideScore >= 45
                  ? 'High rubefaction / iron oxide cue'
                  : 'Low-to-moderate oxide cue'
                : 'Redness / hematite-goethite cue'}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              Carbonate / Salinity Risk
            </dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#1a211b]">
              {analysis ? analysis.salinityRisk.split(' ')[0] : '--'}
            </dd>
            <dd className="text-xs text-[#434d44]">
              {analysis
                ? analysis.salinityRisk
                : 'Calcareous lightness & EC watch'}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-medium text-[#667067]">
              CEC &amp; Fertility Potential
            </dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#1a211b]">
              {analysis ? analysis.cecRating.split(' ')[0] : '--'}
            </dd>
            <dd className="text-xs text-[#434d44]">
              {analysis ? analysis.cecRating : 'Texture & organic exchange'}
            </dd>
          </div>
        </dl>

        {/* Colorimetry Telemetry Row */}
        <dl className="grid grid-cols-1 gap-3 border-b border-[#e5e2d9] pb-4 font-mono text-xs tabular-nums sm:grid-cols-3">
          <div>
            <dt className="font-sans text-[11px] font-medium text-[#667067]">
              sRGB &amp; HSV
            </dt>
            <dd className="mt-1 leading-relaxed text-[#1a211b]">
              {analysis ? (
                <>
                  RGB: {analysis.meanRgb.join(', ')}
                  <br />
                  HSV: {analysis.meanHsv.h}°, {analysis.meanHsv.s}%,{' '}
                  {analysis.meanHsv.v}%
                </>
              ) : (
                <>
                  RGB: --
                  <br />
                  HSV: --
                </>
              )}
            </dd>
          </div>

          <div>
            <dt className="font-sans text-[11px] font-medium text-[#667067]">
              CIELAB (D65)
            </dt>
            <dd className="mt-1 leading-relaxed text-[#1a211b]">
              {analysis ? (
                <>
                  L*: {analysis.meanLab.L}
                  <br />
                  a*: {analysis.meanLab.a} · b*: {analysis.meanLab.b}
                </>
              ) : (
                <>
                  L*: --
                  <br />
                  a*: -- · b*: --
                </>
              )}
            </dd>
          </div>

          <div>
            <dt className="font-sans text-[11px] font-medium text-[#667067]">
              Grain &amp; Oxide Map
            </dt>
            <dd className="mt-1 leading-relaxed text-[#1a211b]">
              {analysis ? (
                <>
                  StdDev: {analysis.stdLum}
                  <br />
                  Oxide: {analysis.meanOxide.toFixed(2)}
                </>
              ) : (
                <>
                  StdDev: --
                  <br />
                  Oxide: --
                </>
              )}
            </dd>
          </div>
        </dl>

        {/* Agronomy Screening Guidance (hairline border, no thick left bar) */}
        <div className="rounded-lg border border-[#d6d2c7] bg-[#f5f4f0] px-3.5 py-3 text-xs leading-relaxed text-[#1a211b]">
          <strong className="font-semibold text-[#1f5a38]">
            {analysis
              ? `${analysis.adviceTitle}: `
              : 'Nutrient & Amendment Screening Guidance: '}
          </strong>
          <span className="text-[#434d44]">
            {analysis
              ? analysis.adviceBody
              : 'Load or capture a soil sample or pH strip to generate tailored soil amendment and nutrient availability guidance.'}
          </span>
        </div>

        {/* Save Inspection Form */}
        <form
          onSubmit={handleSave}
          className="no-print flex flex-wrap items-center gap-2 pt-1"
        >
          <label htmlFor="sampleLabelInput" className="sr-only">
            Plot or sample ID
          </label>
          <input
            id="sampleLabelInput"
            type="text"
            value={plotLabel}
            onChange={(e) => setPlotLabel(e.target.value)}
            placeholder="Plot / Sample ID (e.g., North Field Block A)"
            className="min-h-10 min-w-[180px] flex-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs text-[#1a211b] outline-none placeholder:text-[#667067] focus:border-[#1f5a38]"
          />
          <button
            type="submit"
            disabled={!analysis}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5a38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Inspection
          </button>
        </form>
      </div>
    </section>
  );
}
