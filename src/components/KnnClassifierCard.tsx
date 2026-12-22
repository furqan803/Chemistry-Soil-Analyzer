import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { KnnSample, SoilClassLabel } from '../types/soil';
import { KNN_CLASSES, rgbToHex, rgbToLab } from '../utils/soilMath';

interface KnnClassifierCardProps {
  samples: KnnSample[];
  hasAnalysis: boolean;
  onAddSample: (classLabel: SoilClassLabel, note: string) => void;
  onClearCustom: () => void;
}

export function KnnClassifierCard({
  samples,
  hasAnalysis,
  onAddSample,
  onClearCustom,
}: KnnClassifierCardProps) {
  const [classLabel, setClassLabel] = useState<SoilClassLabel>('Optimal Loam');
  const [note, setNote] = useState('');

  const customCount = samples.filter((s) => s.isCustom).length;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onAddSample(classLabel, note);
    setNote('');
  };

  return (
    <section
      id="classifier"
      className="print-card overflow-hidden rounded-xl border border-[#d6d2c7] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e2d9] bg-[#eeece6] px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-[#1a211b]">
          Trainable KNN Classifier{' '}
          <span
            data-testid="knn-count"
            className="font-mono text-xs font-normal tabular-nums text-[#434d44]"
          >
            ({samples.length} samples)
          </span>
        </h2>
        <button
          type="button"
          onClick={onClearCustom}
          disabled={customCount === 0}
          className="no-print inline-flex min-h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#991b1b]/30 bg-[#991b1b]/8 px-2.5 py-1 text-xs font-semibold text-[#991b1b] transition-colors hover:bg-[#991b1b]/14 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          Clear Custom
        </button>
      </div>

      <div className="space-y-3 p-4">
        <p className="text-xs leading-relaxed text-[#434d44]">
          Add the current ROI colorimetry and moisture reading as a labeled
          reference point stored in your browser to refine local soil
          classification.
        </p>

        <form onSubmit={handleSubmit} className="no-print flex flex-wrap gap-2">
          <label htmlFor="knnClassSelect" className="sr-only">
            Training class label
          </label>
          <select
            id="knnClassSelect"
            value={classLabel}
            onChange={(e) => setClassLabel(e.target.value as SoilClassLabel)}
            className="min-h-10 min-w-[165px] flex-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#1a211b] outline-none focus:border-[#1f5a38]"
          >
            {KNN_CLASSES.map((label) => (
              <option key={label} value={label}>
                {label}
              </option>
            ))}
          </select>

          <label htmlFor="knnNoteInput" className="sr-only">
            Optional training sample note
          </label>
          <input
            id="knnNoteInput"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note (e.g., Clay loam)"
            className="min-h-10 min-w-[130px] flex-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs text-[#1a211b] outline-none placeholder:text-[#667067] focus:border-[#1f5a38]"
          />

          <button
            type="submit"
            disabled={!hasAnalysis}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5a38] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Sample
          </button>
        </form>

        <div className="max-h-[210px] overflow-auto rounded-lg border border-[#e5e2d9]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[#f5f4f0] text-[#434d44]">
              <tr>
                <th className="border-b border-[#d6d2c7] px-3 py-2 font-semibold">
                  Swatch
                </th>
                <th className="border-b border-[#d6d2c7] px-3 py-2 font-semibold">
                  Class Label
                </th>
                <th className="border-b border-[#d6d2c7] px-3 py-2 font-semibold">
                  CIELAB (L*, a*, b*)
                </th>
                <th className="border-b border-[#d6d2c7] px-3 py-2 font-semibold">
                  Moist
                </th>
                <th className="border-b border-[#d6d2c7] px-3 py-2 font-semibold">
                  Type
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2d9]">
              {samples.map((sample) => {
                const lab = sample.lab ?? rgbToLab(sample.rgb);
                return (
                  <tr key={sample.id} className="hover:bg-[#faf9f6]">
                    <td className="px-3 py-2">
                      <span
                        className="inline-block h-4 w-4 rounded-sm border border-[#bdb7aa]"
                        style={{ backgroundColor: rgbToHex(sample.rgb) }}
                        aria-label={`Color swatch ${rgbToHex(sample.rgb)}`}
                      />
                    </td>
                    <td className="px-3 py-2 font-medium text-[#1a211b]">
                      {sample.classLabel}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-[#434d44]">
                      {lab.L.toFixed(0)}, {lab.a.toFixed(0)}, {lab.b.toFixed(0)}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-[#434d44]">
                      {sample.moisture ?? 20}%
                    </td>
                    <td className="px-3 py-2 text-[#667067]">
                      {sample.isCustom ? 'Custom' : 'Seed'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
