import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer, RefreshCw } from 'lucide-react';
import type {
  AnalysisMode,
  ClimatePresetKey,
  InspectionRecord,
  KnnSample,
  MicroclimateState,
  RgbTuple,
  SoilAnalysisResult,
  SoilClassLabel,
  SyntheticSoilKey,
  ToastMessage,
  ViewMode,
} from './types/soil';
import {
  buildHistoryCsv,
  clamp,
  computeSoilMetrics,
  getVonKriesGains,
  rgbToHsv,
  rgbToLab,
} from './utils/soilMath';
import {
  CLIMATE_PRESETS,
  SOIL_PRESET_OPTIONS,
  renderSyntheticSoilCanvas,
} from './utils/soilPresets';
import {
  loadHistoryRecords,
  loadKnnSamples,
  saveHistoryRecords,
  saveKnnSamples,
} from './utils/storage';
import { SampleStageCard } from './components/SampleStageCard';
import { MicroclimateCard } from './components/MicroclimateCard';
import { DiagnosticsCard } from './components/DiagnosticsCard';
import { KnnClassifierCard } from './components/KnnClassifierCard';
import {
  HistoryAndMethodsCard,
  type BottomPanelTab,
} from './components/HistoryAndMethodsCard';
import { ToastStack } from './components/ToastStack';

export default function App() {
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('pedology');
  const [viewMode, setViewMode] = useState<ViewMode>('overlay');
  const [hasImage, setHasImage] = useState(false);
  const [sampleVersion, setSampleVersion] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [selectedPreset, setSelectedPreset] =
    useState<SyntheticSoilKey | ''>('loam_rich');
  const [presetCycleIdx, setPresetCycleIdx] = useState(1);

  const [wbRefRGB, setWbRefRGB] = useState<RgbTuple | null>(null);
  const [pickingWb, setPickingWb] = useState(false);
  const [pixelReadout, setPixelReadout] = useState('Pixel: --');

  const [roiPadPct, setRoiPadPct] = useState(10);
  const [moisturePct, setMoisturePct] = useState(26);
  const [overlayAlphaPct, setOverlayAlphaPct] = useState(45);
  const [knnK, setKnnK] = useState(3);

  const [selectedClimatePreset, setSelectedClimatePreset] =
    useState<ClimatePresetKey | ''>('temperate_loam');
  const [fetchingWeather, setFetchingWeather] = useState(false);
  const [microclimate, setMicroclimate] = useState<MicroclimateState>(() => ({
    ...CLIMATE_PRESETS.temperate_loam.data,
    isLive: false,
    stamp: 'Offline Ready',
  }));

  const [knnSamples, setKnnSamples] = useState<KnnSample[]>(() =>
    loadKnnSamples()
  );
  const [historyRecords, setHistoryRecords] = useState<InspectionRecord[]>(() =>
    loadHistoryRecords()
  );
  const [analysis, setAnalysis] = useState<SoilAnalysisResult | null>(null);
  const [bottomTab, setBottomTab] = useState<BottomPanelTab>('history');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const soilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const toastIdRef = useRef(0);
  const toastTimersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      const timer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
        toastTimersRef.current.delete(id);
      }, 3400);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  // Stop any camera stream and clear toast timers on unmount
  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
        cameraStreamRef.current = null;
      }
      toastTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  const closeCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const analyzeImage = useCallback(() => {
    const srcCanvas = sourceCanvasRef.current;
    const viewCanvas = soilCanvasRef.current;
    if (!srcCanvas || !viewCanvas || !hasImage) return;

    const w = srcCanvas.width;
    const h = srcCanvas.height;
    if (w === 0 || h === 0) return;

    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const viewCtx = viewCanvas.getContext('2d');
    if (!srcCtx || !viewCtx) return;

    if (viewCanvas.width !== w || viewCanvas.height !== h) {
      viewCanvas.width = w;
      viewCanvas.height = h;
    }

    const imgData = srcCtx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const outData = viewCtx.createImageData(w, h);
    const dst = outData.data;

    const pad = roiPadPct / 100;
    const x0 = Math.floor(w * pad);
    const x1 = Math.ceil(w * (1 - pad));
    const y0 = Math.floor(h * pad);
    const y1 = Math.ceil(h * (1 - pad));

    const [gR, gG, gB] = getVonKriesGains(wbRefRGB);
    const alpha = overlayAlphaPct / 100;
    const invAlpha = 1 - alpha;

    let roiCount = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumL = 0;
    let sumA = 0;
    let sumB_lab = 0;
    let sumLum = 0;
    let sumLumSq = 0;
    let sumOxideScore = 0;

    // Track saturated indicator dye pixels separately for extract/pH strip mode
    let dyeCount = 0;
    let dyeR = 0;
    let dyeG = 0;
    let dyeB = 0;
    let dyeL = 0;
    let dyeA = 0;
    let dyeB_lab = 0;

    for (let y = 0; y < h; y++) {
      const rowInside = y >= y0 && y < y1;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const insideRoi = rowInside && x >= x0 && x < x1;

        const r = clamp(Math.round(src[idx] * gR), 0, 255);
        const g = clamp(Math.round(src[idx + 1] * gG), 0, 255);
        const b = clamp(Math.round(src[idx + 2] * gB), 0, 255);

        const redIdx = clamp((r - g + (r - b) * 0.5) / 140, 0, 1);
        const darkOrgIdx = clamp((140 - (r + g + b) / 3) / 110, 0, 1);

        if (insideRoi) {
          roiCount++;
          sumR += r;
          sumG += g;
          sumB += b;

          const lab = rgbToLab([r, g, b]);
          sumL += lab.L;
          sumA += lab.a;
          sumB_lab += lab.b;

          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          sumLum += lum;
          sumLumSq += lum * lum;
          sumOxideScore += redIdx;

          if (analysisMode === 'extract') {
            const hsv = rgbToHsv([r, g, b]);
            if (hsv.s > 30) {
              dyeCount++;
              dyeR += r;
              dyeG += g;
              dyeB += b;
              dyeL += lab.L;
              dyeA += lab.a;
              dyeB_lab += lab.b;
            }
          }
        }

        if (viewMode === 'balanced') {
          dst[idx] = r;
          dst[idx + 1] = g;
          dst[idx + 2] = b;
        } else if (viewMode === 'oxide_map') {
          dst[idx] = clamp(Math.round(r * 0.35 + redIdx * 210), 0, 255);
          dst[idx + 1] = clamp(Math.round(g * 0.35 + darkOrgIdx * 165), 0, 255);
          dst[idx + 2] = clamp(
            Math.round(b * 0.35 + (1 - redIdx) * 85),
            0,
            255
          );
        } else {
          let ovR = 31;
          let ovG = 90;
          let ovB = 56;
          if (redIdx > 0.45) {
            ovR = 168;
            ovG = 66;
            ovB = 31;
          } else if (r > 195 && g > 190 && b > 175) {
            ovR = 154;
            ovG = 101;
            ovB = 17;
          }

          if (!insideRoi) {
            dst[idx] = Math.round(r * 0.55);
            dst[idx + 1] = Math.round(g * 0.55);
            dst[idx + 2] = Math.round(b * 0.55);
          } else if (alpha > 0) {
            dst[idx] = Math.round(r * invAlpha + ovR * alpha);
            dst[idx + 1] = Math.round(g * invAlpha + ovG * alpha);
            dst[idx + 2] = Math.round(b * invAlpha + ovB * alpha);
          } else {
            dst[idx] = r;
            dst[idx + 1] = g;
            dst[idx + 2] = b;
          }
        }
        dst[idx + 3] = 255;
      }
    }

    viewCtx.putImageData(outData, 0, 0);

    if (viewMode !== 'oxide_map') {
      viewCtx.strokeStyle = '#ffffff';
      viewCtx.lineWidth = 2;
      viewCtx.setLineDash([6, 4]);
      viewCtx.strokeRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
      viewCtx.setLineDash([]);
    }

    if (roiCount === 0) return;

    const useDyePixels =
      analysisMode === 'extract' && dyeCount >= roiCount * 0.12;
    const meanRgb: RgbTuple = useDyePixels
      ? [
          Math.round(dyeR / dyeCount),
          Math.round(dyeG / dyeCount),
          Math.round(dyeB / dyeCount),
        ]
      : [
          Math.round(sumR / roiCount),
          Math.round(sumG / roiCount),
          Math.round(sumB / roiCount),
        ];

    const meanLab = useDyePixels
      ? {
          L: dyeL / dyeCount,
          a: dyeA / dyeCount,
          b: dyeB_lab / dyeCount,
        }
      : {
          L: sumL / roiCount,
          a: sumA / roiCount,
          b: sumB_lab / roiCount,
        };

    const meanLum = sumLum / roiCount;
    const stdLum = Math.sqrt(
      Math.max(0, sumLumSq / roiCount - meanLum * meanLum)
    );
    const meanOxide = sumOxideScore / roiCount;

    // Build compact thumbnail from visible canvas
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 72;
    thumbCanvas.height = Math.max(38, Math.round(72 * (h / w)));
    thumbCanvas
      .getContext('2d')
      ?.drawImage(viewCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    const thumb = thumbCanvas.toDataURL('image/jpeg', 0.72);

    const computed = computeSoilMetrics({
      mode: analysisMode,
      meanRgb,
      meanLab,
      stdLum,
      meanOxide,
      moisturePct,
      knnK,
      knnSamples,
      microclimate,
      thumb,
    });

    setAnalysis(computed);
  }, [
    hasImage,
    sampleVersion,
    roiPadPct,
    wbRefRGB,
    overlayAlphaPct,
    viewMode,
    analysisMode,
    moisturePct,
    knnK,
    knnSamples,
    microclimate,
  ]);

  useEffect(() => {
    analyzeImage();
  }, [analyzeImage]);

  const mountDrawable = useCallback(
    (drawable: CanvasImageSource, natW: number, natH: number) => {
      const maxSide = 740;
      let w = natW;
      let h = natH;
      if (w > maxSide || h > maxSide) {
        const ratio = Math.min(maxSide / w, maxSide / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      if (!sourceCanvasRef.current) {
        sourceCanvasRef.current = document.createElement('canvas');
      }
      const srcCanvas = sourceCanvasRef.current;
      srcCanvas.width = w;
      srcCanvas.height = h;
      const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
      if (!srcCtx) return;

      srcCtx.drawImage(drawable, 0, 0, w, h);

      if (soilCanvasRef.current) {
        soilCanvasRef.current.width = w;
        soilCanvasRef.current.height = h;
      }

      setWbRefRGB(null);
      setPickingWb(false);
      setHasImage(true);
      setSampleVersion((v) => v + 1);
    },
    []
  );

  const loadSyntheticPreset = useCallback(
    (presetKey: SyntheticSoilKey, notify = true) => {
      closeCamera();
      const { canvas, mode } = renderSyntheticSoilCanvas(presetKey);
      setSelectedPreset(presetKey);
      setAnalysisMode(mode);
      mountDrawable(canvas, canvas.width, canvas.height);

      if (notify) {
        const match = SOIL_PRESET_OPTIONS.find((opt) => opt.key === presetKey);
        showToast(`Loaded sample: ${match?.shortLabel ?? presetKey}.`);
      }
    },
    [closeCamera, mountDrawable, showToast]
  );

  // Initialize default soil sample on first mount
  useEffect(() => {
    loadSyntheticPreset('loam_rich', false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCyclePreset = () => {
    const nextOpt =
      SOIL_PRESET_OPTIONS[presetCycleIdx % SOIL_PRESET_OPTIONS.length];
    setPresetCycleIdx((prev) => prev + 1);
    loadSyntheticPreset(nextOpt.key, true);
  };

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'warning');
      return;
    }
    closeCamera();
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        setSelectedPreset('');
        mountDrawable(img, img.width, img.height);
        showToast('Soil image loaded and analyzed.');
      };
      img.onerror = () => {
        showToast('Could not read the selected image file.', 'error');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera API is unavailable in this browser.', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Permission denied';
      showToast(`Camera error: ${message}`, 'error');
    }
  };

  const handleCaptureCamera = () => {
    const video = videoRef.current;
    if (!video || !cameraStreamRef.current) return;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    setSelectedPreset('');
    mountDrawable(video, vw, vh);
    closeCamera();
    showToast('Captured soil frame.');
  };

  const handleCanvasMouseMove = (
    event: React.MouseEvent<HTMLCanvasElement>
  ) => {
    const srcCanvas = sourceCanvasRef.current;
    const viewCanvas = soilCanvasRef.current;
    if (!srcCanvas || !viewCanvas || !hasImage) return;

    const rect = viewCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = Math.round(
      clamp(
        ((event.clientX - rect.left) / rect.width) * (srcCanvas.width - 1),
        0,
        srcCanvas.width - 1
      )
    );
    const y = Math.round(
      clamp(
        ((event.clientY - rect.top) / rect.height) * (srcCanvas.height - 1),
        0,
        srcCanvas.height - 1
      )
    );

    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) return;

    const [gR, gG, gB] = getVonKriesGains(wbRefRGB);
    const x0 = Math.max(0, x - 2);
    const y0 = Math.max(0, y - 2);
    const patchW = Math.min(srcCanvas.width - x0, 5);
    const patchH = Math.min(srcCanvas.height - y0, 5);
    const patchData = srcCtx.getImageData(x0, y0, patchW, patchH).data;

    const centerPx = srcCtx.getImageData(x, y, 1, 1).data;
    const r = clamp(Math.round(centerPx[0] * gR), 0, 255);
    const g = clamp(Math.round(centerPx[1] * gG), 0, 255);
    const b = clamp(Math.round(centerPx[2] * gB), 0, 255);
    setPixelReadout(`(${x},${y}) RGB(${r},${g},${b})`);

    // Draw white-balanced 8x pixel loupe so visual colors match readout
    const loupe = loupeCanvasRef.current;
    const loupeCtx = loupe?.getContext('2d');
    if (loupe && loupeCtx) {
      loupeCtx.clearRect(0, 0, loupe.width, loupe.height);
      const cellW = loupe.width / 5;
      const cellH = loupe.height / 5;
      for (let py = 0; py < patchH; py++) {
        for (let px = 0; px < patchW; px++) {
          const idx = (py * patchW + px) * 4;
          const lr = clamp(Math.round(patchData[idx] * gR), 0, 255);
          const lg = clamp(Math.round(patchData[idx + 1] * gG), 0, 255);
          const lb = clamp(Math.round(patchData[idx + 2] * gB), 0, 255);
          loupeCtx.fillStyle = `rgb(${lr},${lg},${lb})`;
          loupeCtx.fillRect(
            Math.floor(px * cellW),
            Math.floor(py * cellH),
            Math.ceil(cellW),
            Math.ceil(cellH)
          );
        }
      }
    }
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!pickingWb || !hasImage) return;
    const srcCanvas = sourceCanvasRef.current;
    const viewCanvas = soilCanvasRef.current;
    if (!srcCanvas || !viewCanvas) return;

    const rect = viewCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = Math.round(
      clamp(
        ((event.clientX - rect.left) / rect.width) * (srcCanvas.width - 1),
        0,
        srcCanvas.width - 1
      )
    );
    const y = Math.round(
      clamp(
        ((event.clientY - rect.top) / rect.height) * (srcCanvas.height - 1),
        0,
        srcCanvas.height - 1
      )
    );

    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) return;

    const x0 = Math.max(0, x - 2);
    const y0 = Math.max(0, y - 2);
    const pw = Math.min(srcCanvas.width - x0, 5);
    const ph = Math.min(srcCanvas.height - y0, 5);
    const patch = srcCtx.getImageData(x0, y0, pw, ph).data;

    let sr = 0;
    let sg = 0;
    let sb = 0;
    const count = pw * ph;
    for (let i = 0; i < patch.length; i += 4) {
      sr += patch[i];
      sg += patch[i + 1];
      sb += patch[i + 2];
    }

    const ref: RgbTuple = [
      Math.round(sr / count),
      Math.round(sg / count),
      Math.round(sb / count),
    ];
    setWbRefRGB(ref);
    setPickingWb(false);
    showToast(`Applied Von Kries white balance from RGB(${ref.join(', ')}).`);
  };

  const fetchOpenMeteo = async (lat: number, lon: number, title: string) => {
    setFetchingWeather(true);
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,rain,soil_temperature_0cm,soil_temperature_6cm,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm` +
        `&daily=et0_fao_evapotranspiration,rain_sum&timezone=auto&forecast_days=1`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network unavailable');
      const data = await response.json();
      const cur = data.current ?? {};
      const daily = data.daily ?? {};

      const m0_7 =
        (cur.soil_moisture_1_to_3cm ?? cur.soil_moisture_0_to_1cm ?? 0.24) *
        100;
      const m7_28 =
        (cur.soil_moisture_9_to_27cm ?? cur.soil_moisture_3_to_9cm ?? 0.26) *
        100;

      const updated: MicroclimateState = {
        location: title,
        isLive: true,
        stamp: `Live ${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        soilTemp0_7: cur.soil_temperature_0cm ?? 20.0,
        soilTemp7_28: cur.soil_temperature_6cm ?? 19.0,
        soilMoist0_7: clamp(m0_7, 2, 65),
        soilMoist7_28: clamp(m7_28, 2, 65),
        rainMm: daily.rain_sum?.[0] ?? cur.rain ?? 0,
        et0Mm: daily.et0_fao_evapotranspiration?.[0] ?? 3.5,
        airTempC: cur.temperature_2m ?? 22.0,
        rhPct: cur.relative_humidity_2m ?? 55,
      };

      setMicroclimate(updated);
      setSelectedClimatePreset('');
      setMoisturePct(Math.round(clamp(updated.soilMoist0_7, 2, 60)));
      showToast(`Fetched live soil telemetry for ${title}.`);
    } catch {
      setMicroclimate((prev) => ({
        ...prev,
        isLive: false,
        stamp: 'Offline Fallback',
      }));
      showToast(
        'Offline or unreachable network: using local microclimate controls.',
        'warning'
      );
    } finally {
      setFetchingWeather(false);
    }
  };

  const handleFetchCity = async (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) {
      showToast('Enter a city or town name first.', 'warning');
      return;
    }
    setFetchingWeather(true);
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmed
        )}&count=1&language=en&format=json`
      );
      if (!geoRes.ok) throw new Error('Geocoding failed');
      const geo = await geoRes.json();
      if (!geo.results || geo.results.length === 0) {
        setFetchingWeather(false);
        showToast(`Location "${trimmed}" not found.`, 'warning');
        return;
      }
      const place = geo.results[0];
      const label = `${place.name}${place.country_code ? `, ${place.country_code}` : ''}`;
      await fetchOpenMeteo(place.latitude, place.longitude, label);
    } catch {
      setFetchingWeather(false);
      showToast(
        'Offline mode: geocoding requires internet. Use offline presets or sliders.',
        'warning'
      );
    }
  };

  const handleFetchGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'warning');
      return;
    }
    setFetchingWeather(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        void fetchOpenMeteo(
          latitude,
          longitude,
          `GPS (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`
        );
      },
      (err) => {
        setFetchingWeather(false);
        showToast(`GPS error: ${err.message}`, 'error');
      }
    );
  };

  const handleSelectClimatePreset = (key: ClimatePresetKey) => {
    const chosen = CLIMATE_PRESETS[key];
    setSelectedClimatePreset(key);
    setMicroclimate({
      ...chosen.data,
      isLive: false,
      stamp: 'Offline Preset',
    });
    setMoisturePct(chosen.data.soilMoist0_7);
    showToast(`Loaded ${chosen.data.location}.`);
  };

  const handleUpdateClimateField = (
    field: 'soilMoist0_7' | 'rainMm' | 'soilTemp0_7' | 'et0Mm',
    value: number
  ) => {
    setMicroclimate((prev) => ({
      ...prev,
      [field]: value,
      isLive: false,
      stamp: 'Adjusted Locally',
    }));
    if (field === 'soilMoist0_7') {
      setMoisturePct(value);
    }
  };

  const handleChangeMoisture = (val: number) => {
    setMoisturePct(val);
    setMicroclimate((prev) => ({
      ...prev,
      soilMoist0_7: val,
      isLive: false,
      stamp: 'Adjusted Locally',
    }));
  };

  const handleAddKnnSample = (classLabel: SoilClassLabel, note: string) => {
    if (!analysis) {
      showToast('Analyze a soil sample before adding a training point.', 'warning');
      return;
    }
    const nextSample: KnnSample = {
      id: `knn_${Date.now()}`,
      classLabel,
      rgb: [...analysis.meanRgb] as RgbTuple,
      lab: rgbToLab(analysis.meanRgb),
      moisture: analysis.moisturePct,
      note: note.trim() || 'Field sample',
      isCustom: true,
    };
    const updated = [nextSample, ...knnSamples];
    setKnnSamples(updated);
    saveKnnSamples(updated);
    showToast(`Added "${classLabel}" sample to KNN classifier.`);
  };

  const handleClearCustomKnn = () => {
    const filtered = knnSamples.filter((s) => !s.isCustom);
    setKnnSamples(filtered);
    saveKnnSamples(filtered);
    showToast('Cleared custom KNN training samples.');
  };

  const handleSaveInspection = (labelInput: string) => {
    if (!analysis) {
      showToast('Load a soil image before saving.', 'warning');
      return;
    }
    const label =
      labelInput.trim() || `Soil Sample #${historyRecords.length + 1}`;
    const record: InspectionRecord = {
      id: Date.now(),
      stamp: new Date().toLocaleString(),
      label,
      mode: analysis.mode,
      estPh: analysis.estPh.toFixed(1),
      somPct: analysis.somPct,
      salinityRisk: analysis.salinityRisk,
      knnClass: analysis.knnClass,
      moisturePct: analysis.moisturePct,
      soilTemp: analysis.soilTemp.toFixed(1),
      thumb: analysis.thumb,
    };
    const updated = [record, ...historyRecords];
    setHistoryRecords(updated);
    saveHistoryRecords(updated);
    showToast(`Saved "${label}" to inspection history.`);
  };

  const handleDeleteRecord = (id: number, label: string) => {
    const updated = historyRecords.filter((item) => item.id !== id);
    setHistoryRecords(updated);
    saveHistoryRecords(updated);
    showToast(`Deleted "${label}".`);
  };

  const handleClearHistory = () => {
    setHistoryRecords([]);
    saveHistoryRecords([]);
    showToast('Cleared all saved soil inspections.');
  };

  const handleExportCsv = () => {
    if (historyRecords.length === 0) {
      showToast('Save at least one inspection before exporting CSV.', 'warning');
      return;
    }
    const csv = buildHistoryCsv(historyRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AI_Soil_Chemistry_Log_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported soil inspections as CSV.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f4f0] text-[#1a211b]">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-40 border-b border-[#d6d2c7] bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-3 sm:gap-8 sm:px-6">
          <a
            href="#analyzer"
            className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#1a211b]"
          >
            Soil Chemistry Analyzer
          </a>

          <nav
            className="hidden items-center gap-6 text-xs font-medium text-[#434d44] md:flex"
            aria-label="Workspace sections"
          >
            <a
              href="#analyzer"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1f5a38]"
            >
              Analyzer
            </a>
            <a
              href="#microclimate"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1f5a38]"
            >
              Microclimate
            </a>
            <a
              href="#classifier"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1f5a38]"
            >
              Classifier
            </a>
            <a
              href="#history"
              onClick={() => setBottomTab('history')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1f5a38]"
            >
              History
            </a>
            <a
              href="#history"
              onClick={() => setBottomTab('guide')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1f5a38]"
            >
              User Guide
            </a>
          </nav>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5a38] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17452a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f5a38]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        {/* Screening Notice */}
        <p className="rounded-lg border border-[#d6d2c7] bg-[#eeece6] px-4 py-2.5 text-xs leading-relaxed text-[#434d44]">
          <strong className="font-semibold text-[#1a211b]">
            Agronomy Screening Notice:
          </strong>{' '}
          Optical colorimetry and soil microclimate fusion provide rapid field
          screening of organic matter, iron oxide, extract pH, and salinity
          risk. Wet soil darkens naturally (lower L*), so moisture compensation
          is applied; confirm quantitative pH, EC, CEC, and NPK with accredited
          laboratory testing.
        </p>

        {/* Mode Switcher & Workspace Controls */}
        <section
          aria-label="Analysis mode and controls"
          className="flex flex-col justify-between gap-4 rounded-xl border border-[#d6d2c7] bg-white p-4 lg:flex-row lg:items-center"
        >
          <div
            className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2"
            role="group"
            aria-label="Soil analysis mode"
          >
            <button
              type="button"
              aria-pressed={analysisMode === 'pedology'}
              onClick={() => setAnalysisMode('pedology')}
              className={`rounded-lg border px-4 py-2.5 text-left transition-colors ${
                analysisMode === 'pedology'
                  ? 'border-[#1f5a38] bg-[#1f5a38]/8 text-[#1a211b]'
                  : 'border-[#e5e2d9] bg-[#f5f4f0] text-[#434d44] hover:border-[#1f5a38]/60'
              }`}
            >
              <span className="block text-xs font-semibold text-[#1a211b]">
                1. Direct Soil Surface / Pedology
              </span>
              <span className="mt-0.5 block text-[11px] text-[#667067]">
                SOM %, iron oxide, carbonate whiteness, pH band, salinity &amp;
                CEC
              </span>
            </button>

            <button
              type="button"
              aria-pressed={analysisMode === 'extract'}
              onClick={() => setAnalysisMode('extract')}
              className={`rounded-lg border px-4 py-2.5 text-left transition-colors ${
                analysisMode === 'extract'
                  ? 'border-[#1f5a38] bg-[#1f5a38]/8 text-[#1a211b]'
                  : 'border-[#e5e2d9] bg-[#f5f4f0] text-[#434d44] hover:border-[#1f5a38]/60'
              }`}
            >
              <span className="block text-xs font-semibold text-[#1a211b]">
                2. Soil-Extract / pH Test Strip
              </span>
              <span className="mt-0.5 block text-[11px] text-[#667067]">
                Suspension or indicator strip colorimetry for pH (4.0–9.5)
              </span>
            </button>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label
                htmlFor="knnKSelect"
                className="whitespace-nowrap text-xs font-semibold text-[#434d44]"
              >
                Neighbors (K):
              </label>
              <select
                id="knnKSelect"
                value={knnK}
                onChange={(e) => setKnnK(Number(e.target.value))}
                className="min-h-10 rounded-lg border border-[#d6d2c7] bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-[#1a211b] outline-none focus:border-[#1f5a38]"
              >
                <option value={1}>K = 1</option>
                <option value={3}>K = 3</option>
                <option value={5}>K = 5</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleCyclePreset}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-semibold text-[#1a211b] transition-colors hover:border-[#1f5a38] hover:bg-[#f5f4f0]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Cycle Sample
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d6d2c7] bg-white px-3 py-2 text-xs font-semibold text-[#1a211b] transition-colors hover:border-[#1f5a38] hover:bg-[#f5f4f0]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Report
            </button>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <SampleStageCard
              soilCanvasRef={soilCanvasRef}
              loupeCanvasRef={loupeCanvasRef}
              videoRef={videoRef}
              hasImage={hasImage}
              cameraActive={cameraActive}
              selectedPreset={selectedPreset}
              viewMode={viewMode}
              wbRefRGB={wbRefRGB}
              pickingWb={pickingWb}
              pixelReadout={pixelReadout}
              roiPadPct={roiPadPct}
              moisturePct={moisturePct}
              overlayAlphaPct={overlayAlphaPct}
              onFileSelect={handleFileSelect}
              onOpenCamera={() => void handleOpenCamera()}
              onCaptureCamera={handleCaptureCamera}
              onCloseCamera={closeCamera}
              onSelectPreset={(preset) => loadSyntheticPreset(preset, true)}
              onTogglePickWb={() => {
                if (!hasImage) {
                  showToast('Load a sample image first.', 'warning');
                  return;
                }
                const next = !pickingWb;
                setPickingWb(next);
                if (next) {
                  showToast(
                    'Click a white card or neutral surface on the sample image.'
                  );
                }
              }}
              onClearWb={() => {
                setWbRefRGB(null);
                setPickingWb(false);
                showToast('Reset white balance to D65 default.');
              }}
              onCanvasMouseMove={handleCanvasMouseMove}
              onCanvasClick={handleCanvasClick}
              onChangeViewMode={setViewMode}
              onChangeRoiPad={setRoiPadPct}
              onChangeMoisture={handleChangeMoisture}
              onChangeOverlayAlpha={setOverlayAlphaPct}
              onLoadDefault={() => loadSyntheticPreset('loam_rich', true)}
            />

            <MicroclimateCard
              microclimate={microclimate}
              moisturePct={moisturePct}
              selectedPreset={selectedClimatePreset}
              fetching={fetchingWeather}
              onFetchCity={(city) => void handleFetchCity(city)}
              onFetchGps={handleFetchGps}
              onSelectPreset={handleSelectClimatePreset}
              onUpdateField={handleUpdateClimateField}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <DiagnosticsCard
              analysis={analysis}
              knnK={knnK}
              onSaveInspection={handleSaveInspection}
            />

            <KnnClassifierCard
              samples={knnSamples}
              hasAnalysis={Boolean(analysis)}
              onAddSample={handleAddKnnSample}
              onClearCustom={handleClearCustomKnn}
            />
          </div>
        </div>

        {/* History, User Guide & Methodology Bottom Section */}
        <HistoryAndMethodsCard
          records={historyRecords}
          activeTab={bottomTab}
          onTabChange={setBottomTab}
          onDeleteRecord={handleDeleteRecord}
          onClearHistory={handleClearHistory}
        />
      </main>

      <footer className="no-print mt-auto border-t border-[#d6d2c7] bg-white px-4 py-4 text-xs text-[#667067] sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span>AI Soil Chemistry Analyzer · Optical Pedology &amp; Microclimate Fusion</span>
          <span>Local Browser Storage · Open-Meteo Fallback Ready</span>
        </div>
      </footer>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
