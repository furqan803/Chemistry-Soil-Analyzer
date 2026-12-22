import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { InspectionRecord } from '../types/soil';
import { UserGuidePanel } from './UserGuidePanel';

export type BottomPanelTab = 'history' | 'guide' | 'methods';

interface HistoryAndMethodsCardProps {
  records: InspectionRecord[];
  activeTab?: BottomPanelTab;
  onTabChange?: (tab: BottomPanelTab) => void;
  onDeleteRecord: (id: number, label: string) => void;
  onClearHistory: () => void;
}

export function HistoryAndMethodsCard({
  records,
  activeTab: controlledTab,
  onTabChange,
  onDeleteRecord,
  onClearHistory,
}: HistoryAndMethodsCardProps) {
  const [internalTab, setInternalTab] = useState<BottomPanelTab>('history');
  const activeTab = controlledTab ?? internalTab;

  const setActiveTab = (tab: BottomPanelTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  return (
    <section
      id="history"
      className="print-card overflow-hidden rounded-xl border border-[#d6d2c7] bg-white"
    >
      <div
        className="no-print flex items-center gap-1 overflow-x-auto border-b border-[#e5e2d9] bg-[#eeece6] px-3 pt-2"
        role="tablist"
        aria-label="Soil inspection records, user guide, and methodology"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          aria-controls="panel-history"
          onClick={() => setActiveTab('history')}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
            activeTab === 'history'
              ? 'border-[#1f5a38] text-[#1f5a38]'
              : 'border-transparent text-[#667067] hover:text-[#1a211b]'
          }`}
        >
          Saved Soil Inspections ({records.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'guide'}
          aria-controls="panel-guide"
          onClick={() => setActiveTab('guide')}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
            activeTab === 'guide'
              ? 'border-[#1f5a38] text-[#1f5a38]'
              : 'border-transparent text-[#667067] hover:text-[#1a211b]'
          }`}
        >
          User Guide
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'methods'}
          aria-controls="panel-methods"
          onClick={() => setActiveTab('methods')}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
            activeTab === 'methods'
              ? 'border-[#1f5a38] text-[#1f5a38]'
              : 'border-transparent text-[#667067] hover:text-[#1a211b]'
          }`}
        >
          Colorimetry &amp; Fusion Methods
        </button>
      </div>

      {/* History Panel */}
      <div
        id="panel-history"
        role="tabpanel"
        hidden={activeTab !== 'history'}
        className="p-4"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#434d44]">
            Saved locally in browser storage with sample thumbnails, estimated
            pH, SOM %, and microclimate context.
          </p>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={records.length === 0}
            className="no-print inline-flex min-h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#991b1b]/30 bg-[#991b1b]/8 px-2.5 py-1 text-xs font-semibold text-[#991b1b] transition-colors hover:bg-[#991b1b]/14 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Clear History
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#e5e2d9]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#f5f4f0] text-[#434d44]">
              <tr>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Sample
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Time
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Plot / Label
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Mode
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Est. pH
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  SOM %
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  KNN Class
                </th>
                <th className="whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Moist / Temp
                </th>
                <th className="no-print whitespace-nowrap border-b border-[#d6d2c7] px-3 py-2.5 font-semibold">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2d9]">
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-8 text-center text-xs text-[#667067]"
                  >
                    No saved soil inspections yet. Save an analyzed sample above
                    to start a field log.
                  </td>
                </tr>
              ) : (
                records.map((item) => (
                  <tr key={item.id} className="hover:bg-[#faf9f6]">
                    <td className="px-3 py-2">
                      {item.thumb ? (
                        <img
                          src={item.thumb}
                          alt={`Thumbnail of ${item.label}`}
                          referrerPolicy="no-referrer"
                          className="h-8 w-12 rounded-sm border border-[#d6d2c7] object-cover"
                        />
                      ) : (
                        <div className="h-8 w-12 rounded-sm border border-[#d6d2c7] bg-[#eeece6]" />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] tabular-nums text-[#667067]">
                      {item.stamp}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[#1a211b]">
                      {item.label}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#434d44]">
                      {item.mode === 'pedology' ? 'Surface' : 'Extract / Strip'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold tabular-nums text-[#1a211b]">
                      pH {item.estPh}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-[#1a211b]">
                      {item.somPct.toFixed(1)}%
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#434d44]">
                      {item.knnClass}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-[#434d44]">
                      {item.moisturePct}% / {item.soilTemp}°C
                    </td>
                    <td className="no-print px-3 py-2">
                      <button
                        type="button"
                        aria-label={`Delete ${item.label}`}
                        onClick={() => onDeleteRecord(item.id, item.label)}
                        className="inline-flex min-h-8 items-center rounded-md border border-[#991b1b]/30 bg-[#991b1b]/8 px-2.5 py-1 text-xs font-semibold text-[#991b1b] transition-colors hover:bg-[#991b1b]/14"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Guide Panel */}
      <div
        id="panel-guide"
        role="tabpanel"
        hidden={activeTab !== 'guide'}
        className="p-5"
      >
        <UserGuidePanel />
      </div>

      {/* Methodology Panel */}
      <div
        id="panel-methods"
        role="tabpanel"
        hidden={activeTab !== 'methods'}
        className="p-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-4">
            <h3 className="text-xs font-semibold text-[#1a211b]">
              Von Kries Chromatic Adaptation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#434d44]">
              Sampling a white card or neutral stone normalizes per-channel RGB
              gains toward the D65 illuminant reference so camera white-balance
              drift does not bias pH or organic matter readings.
            </p>
          </div>
          <div className="rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-4">
            <h3 className="text-xs font-semibold text-[#1a211b]">
              Moisture-Darkening Compensation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#434d44]">
              Water films lower diffuse reflectance (L* and V). Topsoil moisture
              (0–7 cm) scales a lightness recovery factor before estimating Soil
              Organic Matter so wet mineral soil is not misread as peat.
            </p>
          </div>
          <div className="rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-4">
            <h3 className="text-xs font-semibold text-[#1a211b]">
              Climate Leaching &amp; Salinity Fusion
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#434d44]">
              Rainfall exceeding evapotranspiration (ET0) nudges pH slightly
              downward to reflect cation leaching, while high ET0 with dry soil
              and pale surface chroma elevates salinization risk.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
