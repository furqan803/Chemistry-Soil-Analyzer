import React, { useRef, useState } from 'react';
import {
  Camera,
  Crosshair,
  RotateCcw,
  Square,
  Upload,
  Aperture,
} from 'lucide-react';
import type { RgbTuple, SyntheticSoilKey, ViewMode } from '../types/soil';
import { SOIL_PRESET_OPTIONS } from '../utils/soilPresets';
import { rgbToHex } from '../utils/soilMath';

interface SampleStageCardProps {
  soilCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  loupeCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  hasImage: boolean;
  cameraActive: boolean;
  selectedPreset: SyntheticSoilKey | '';
  viewMode: ViewMode;
  wbRefRGB: RgbTuple | null;
  pickingWb: boolean;
  pixelReadout: string;
  roiPadPct: number;
  moisturePct: number;
  overlayAlphaPct: number;
  onFileSelect: (file: File) => void;
  onOpenCamera: () => void;
  onCaptureCamera: () => void;
  onCloseCamera: () => void;
  onSelectPreset: (preset: SyntheticSoilKey) => void;
  onTogglePickWb: () => void;
  onClearWb: () => void;
  onCanvasMouseMove: (event: React.MouseEvent<HTMLCanvasElement>) => void;
  onCanvasClick: (event: React.MouseEvent<HTMLCanvasElement>) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeRoiPad: (val: number) => void;
  onChangeMoisture: (val: number) => void;
  onChangeOverlayAlpha: (val: number) => void;
  onLoadDefault: () => void;
}

const VIEW_MODES: Array<{ key: ViewMode; label: string }> = [
  { key: 'overlay', label: 'Chemistry Overlay' },
  { key: 'balanced', label: 'White-Balanced' },
  { key: 'oxide_map', label: 'Organic / Oxide Map' },
];

export function SampleStageCard({
  soilCanvasRef,
  loupeCanvasRef,
  videoRef,
  hasImage,
  cameraActive,
  selectedPreset,
  viewMode,
  wbRefRGB,
  pickingWb,
  pixelReadout,
  roiPadPct,
  moisturePct,
  overlayAlphaPct,
  onFileSelect,
  onOpenCamera,
  onCaptureCamera,
  onCloseCamera,
  onSelectPreset,
  onTogglePickWb,
  onClearWb,
  onCanvasMouseMove,
  onCanvasClick,
  onChangeViewMode,
  onChangeRoiPad,
  onChangeMoisture,
  onChangeOverlayAlpha,
  onLoadDefault,
}: SampleStageCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const roiBoxPct = Math.max(20, 100 - roiPadPct * 2);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <section
      id="analyzer"
      className="print-card overflow-hidden rounded-xl border border-[#d6d2c7] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e2d9] bg-[#eeece6] px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-[#1a211b]">
          Soil Sample Stage
        </h2>
        <div className="flex items-center gap-2.5">
          <span
            className="font-mono text-xs tabular-nums text-[#434d44]"
            data-testid="pixel-readout"
          >
            {pixelReadout}
          </span>
          <canvas
            ref={loupeCanvasRef}
            width={40}
            height={40}
            aria-label="8x magnified pixel loupe"
            className="h-9 w-9 rounded-md border border-[#d6d2c7] bg-[#e4e1d9]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Sample Input Toolbar */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            id="soilFileInput"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5a38] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f5a38]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Upload Photo
          </button>

          {!cameraActive ? (
            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d6d2c7] bg-white px-3.5 py-2 text-xs font-semibold text-[#1a211b] transition-colors hover:border-[#1f5a38] hover:bg-[#f5f4f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f5a38]"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Live Camera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onCaptureCamera}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#a8421f] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:opacity-90"
              >
                <Aperture className="h-3.5 w-3.5" aria-hidden="true" />
                Capture Frame
              </button>
              <button
                type="button"
                onClick={onCloseCamera}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#991b1b]/35 bg-[#991b1b]/10 px-3.5 py-2 text-xs font-semibold text-[#991b1b] transition-colors hover:bg-[#991b1b]/15"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                Stop Camera
              </button>
            </>
          )}

          <label htmlFor="syntheticSoilSelect" className="sr-only">
            Built-in soil or pH strip sample
          </label>
          <select
            id="syntheticSoilSelect"
            value={selectedPreset}
            onChange={(event) => {
              const val = event.target.value as SyntheticSoilKey | '';
              if (val) onSelectPreset(val);
            }}
            className="min-h-10 min-w-[180px] flex-1 rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-medium text-[#1a211b] outline-none transition-colors focus:border-[#1f5a38]"
          >
            <option value="">Load built-in soil or strip sample...</option>
            {SOIL_PRESET_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Von Kries White Balance Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePickWb}
              aria-pressed={pickingWb}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                pickingWb
                  ? 'border-[#1f5a38] bg-[#1f5a38] text-white'
                  : 'border-[#d6d2c7] bg-white text-[#1a211b] hover:border-[#1f5a38]'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              {pickingWb ? 'Click Neutral Surface...' : 'Pick White Ref'}
            </button>
            <button
              type="button"
              onClick={onClearWb}
              disabled={!wbRefRGB}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#d6d2c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1a211b] transition-colors hover:border-[#1f5a38] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset WB
            </button>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#434d44]">
            <span
              className="inline-block h-3 w-3 rounded-sm border border-[#bdb7aa]"
              style={{
                backgroundColor: wbRefRGB ? rgbToHex(wbRefRGB) : '#FFFFFF',
              }}
              aria-hidden="true"
            />
            <span data-testid="wb-status">
              {wbRefRGB
                ? `Von Kries RGB(${wbRefRGB.join(', ')})`
                : 'Von Kries · D65 Neutral'}
            </span>
          </div>
        </div>

        {/* Canvas Viewport */}
        <div
          data-testid="drop-stage"
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`relative flex w-full items-center justify-center overflow-hidden rounded-lg border transition-colors ${
            dragOver
              ? 'min-h-[300px] border-2 border-dashed border-[#1f5a38] bg-[#1f5a38]/5'
              : hasImage || cameraActive
                ? 'border-[#d6d2c7] bg-[#e4e1d9]'
                : 'min-h-[300px] border-dashed border-[#bdb7aa] bg-[#f5f4f0]'
          }`}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`max-h-[360px] w-full bg-[#181a17] object-contain ${
              cameraActive ? 'block' : 'hidden'
            }`}
          />
          <canvas
            ref={soilCanvasRef}
            data-testid="soil-canvas"
            onMouseMove={onCanvasMouseMove}
            onClick={onCanvasClick}
            className={`block h-auto w-full cursor-crosshair select-none ${
              hasImage && !cameraActive ? 'block' : 'hidden'
            }`}
          />

          {!hasImage && !cameraActive && (
            <div className="max-w-sm px-6 py-10 text-center">
              <h3 className="text-sm font-semibold text-[#1a211b]">
                Drop a soil sample or pH strip photo
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#667067]">
                Upload an image, capture from your camera, or load a reference
                soil profile to run colorimetry and microclimate fusion.
              </p>
              <button
                type="button"
                onClick={onLoadDefault}
                className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-[#1f5a38] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a]"
              >
                Load Rich Dark Loam Sample
              </button>
            </div>
          )}
        </div>

        {/* View Mode Segmented Switch */}
        <div
          className="no-print grid grid-cols-1 gap-1 rounded-lg bg-[#eeece6] p-1 sm:grid-cols-3"
          role="group"
          aria-label="Optical canvas view mode"
        >
          {VIEW_MODES.map((item) => {
            const active = viewMode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeViewMode(item.key)}
                className={`min-h-9 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-[#1a211b] shadow-xs'
                    : 'text-[#434d44] hover:text-[#1a211b]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Sampling & Overlay Sliders */}
        <div className="no-print grid grid-cols-1 gap-4 rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-3.5 sm:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="roiPadSlider"
                className="font-semibold text-[#1a211b]"
              >
                ROI Box
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {roiBoxPct}% Center
              </span>
            </div>
            <input
              id="roiPadSlider"
              type="range"
              min={5}
              max={40}
              value={roiPadPct}
              onChange={(e) => onChangeRoiPad(Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="moistOverrideSlider"
                className="font-semibold text-[#1a211b]"
              >
                Sample Moisture
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {moisturePct}%
              </span>
            </div>
            <input
              id="moistOverrideSlider"
              type="range"
              min={2}
              max={60}
              value={moisturePct}
              onChange={(e) => onChangeMoisture(Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="overlayAlphaSlider"
                className="font-semibold text-[#1a211b]"
              >
                Overlay Opacity
              </label>
              <span className="font-mono tabular-nums text-[#434d44]">
                {overlayAlphaPct}%
              </span>
            </div>
            <input
              id="overlayAlphaSlider"
              type="range"
              min={0}
              max={90}
              value={overlayAlphaPct}
              onChange={(e) => onChangeOverlayAlpha(Number(e.target.value))}
              className="lab-slider"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
