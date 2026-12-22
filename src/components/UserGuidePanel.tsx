import React from 'react';

const QUICK_START_STEPS = [
  {
    number: '01',
    title: 'Choose your analysis mode',
    detail:
      'Pick Direct Soil Surface / Pedology for bare topsoil photos, or Soil-Extract / pH Test Strip for indicator strips and soil suspensions.',
  },
  {
    number: '02',
    title: 'Load a sample photo',
    detail:
      'Select Upload Photo, drag and drop an image onto the stage, capture with Live Camera, or choose a built-in soil or strip preset from the dropdown.',
  },
  {
    number: '03',
    title: 'Calibrate lighting (recommended)',
    detail:
      'Click Pick White Ref and click a white paper card or neutral gray stone inside the photo. Von Kries adaptation corrects warm or cool camera lighting.',
  },
  {
    number: '04',
    title: 'Set moisture and climate context',
    detail:
      'Fetch live local soil weather via city search or GPS, pick an offline climate preset, or adjust the Topsoil Moisture, Rainfall, Temperature, and ET0 sliders.',
  },
  {
    number: '05',
    title: 'Inspect, save, and export',
    detail:
      'Review pH, SOM %, oxide/salinity cues, and amendment guidance. Enter a plot label, click Save Inspection, and export your field log with Export CSV or Print Report.',
  },
];

const READING_METRICS = [
  {
    name: 'Estimated Soil pH (4.0–9.5)',
    meaning:
      'Acidic soils (< 6.0) can restrict phosphorus and raise aluminum solubility. Neutral soils (6.0–7.5) support broad nutrient availability. Alkaline soils (> 7.8) may lock up iron, zinc, and manganese.',
  },
  {
    name: 'Soil Organic Matter (SOM %)',
    meaning:
      'Derived from moisture-compensated lightness (L*). Darker dry soils usually indicate higher humus. Raising Sample Moisture lifts L* so wet mineral soil is not misread as peat.',
  },
  {
    name: 'Iron Oxide / Rubefaction (0–100)',
    meaning:
      'Measures reddish chromaticity (hematite and goethite cues). Scores of 45 or higher suggest strong iron-oxide weathering typical of acidic or tropical red soils.',
  },
  {
    name: 'Carbonate / Salinity Risk',
    meaning:
      'Flags pale, low-saturation crusts and dry high-evaporation conditions (ET0 exceeding rainfall) that encourage soluble salt or calcium carbonate buildup.',
  },
  {
    name: 'CEC & Fertility Potential',
    meaning:
      'Estimates cation exchange capacity (cmol(+)/kg) from organic matter and surface texture cues—a rough indicator of how well the soil retains nutrients.',
  },
  {
    name: 'KNN Class & Distance (ΔE*)',
    meaning:
      'Matches the sample against seed and custom soil profiles using CIELAB color and moisture distance. Smaller ΔE* means a closer visual match to known training samples.',
  },
];

const FIELD_TIPS = [
  {
    heading: 'Best lighting & photo setup',
    items: [
      'Photograph soil in even, open shade or overcast daylight rather than harsh direct sun.',
      'Include a small matte white card or neutral gray reference beside the sample for Pick White Ref.',
      'Keep the soil surface flat, break large clods, and brush away dry leaves, twigs, or plastic.',
      'For pH strips, lay the strip on a clean neutral surface and shoot straight down within the manufacturer read window.',
    ],
  },
  {
    heading: 'Using view modes & sliders',
    items: [
      'Chemistry Overlay highlights iron-oxide (terracotta) and pale salt/carbonate (amber) zones inside the ROI box.',
      'White-Balanced shows the raw sample after Von Kries color correction—ideal for inspecting true field hue.',
      'Organic / Oxide Map exaggerates red oxide versus dark humus contrast across the entire frame.',
      'Shrink the ROI Box slider if the photo border contains hands, tray edges, or shadows.',
    ],
  },
  {
    heading: 'Training the KNN classifier',
    items: [
      'Run a verified sample (or lab-tested soil photo) through the stage first.',
      'Under Trainable KNN Classifier, choose its real class label, add an optional note, and click Add Sample.',
      'Adjust Neighbors (K): K = 1 reacts strongly to the closest single sample; K = 3 balances noise; K = 5 smooths predictions.',
      'Custom samples and inspection history stay saved locally in your browser. Use Clear Custom to reset to the 12 built-in seeds.',
    ],
  },
  {
    heading: 'Offline use & limitations',
    items: [
      'All optical math, KNN classification, history storage, CSV export, and built-in presets work completely offline.',
      'Only Live Open-Meteo city lookup and GPS weather fetches require an internet connection; otherwise the app falls back to offline scenarios and sliders.',
      'Use this analyzer for rapid field screening and trend tracking across plots. Always confirm quantitative pH, EC, CEC, and NPK with an accredited soil laboratory before large amendment applications.',
    ],
  },
];

export function UserGuidePanel() {
  return (
    <div className="space-y-6 text-xs leading-relaxed text-[#434d44]">
      <div className="border-b border-[#e5e2d9] pb-4">
        <h3 className="text-sm font-semibold text-[#1a211b]">
          Getting Started with the AI Soil Chemistry Analyzer
        </h3>
        <p className="mt-1 max-w-3xl text-[#434d44]">
          This tool combines camera colorimetry (sRGB, HSV, and D65 CIELAB),
          moisture-darkening compensation, soil microclimate context, and a
          local KNN classifier to screen bare soil samples and pH test strips in
          seconds.
        </p>
      </div>

      {/* 5-Step Quick Start */}
      <div>
        <h4 className="mb-3 text-xs font-semibold text-[#1a211b]">
          Quick Start Workflow
        </h4>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {QUICK_START_STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-3.5"
            >
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#1f5a38]">
                {step.number}
              </span>
              <div className="mt-1 text-xs font-semibold text-[#1a211b]">
                {step.title}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#434d44]">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Metric Reference Table */}
      <div>
        <h4 className="mb-3 text-xs font-semibold text-[#1a211b]">
          How to Read Your Results
        </h4>
        <div className="overflow-hidden rounded-lg border border-[#e5e2d9]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#f5f4f0] text-[#434d44]">
              <tr>
                <th className="w-56 border-b border-[#d6d2c7] px-3.5 py-2.5 font-semibold">
                  Metric
                </th>
                <th className="border-b border-[#d6d2c7] px-3.5 py-2.5 font-semibold">
                  What it indicates &amp; how to interpret it
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2d9]">
              {READING_METRICS.map((metric) => (
                <tr key={metric.name} className="hover:bg-[#faf9f6]">
                  <td className="px-3.5 py-2.5 align-top font-semibold text-[#1a211b]">
                    {metric.name}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#434d44]">
                    {metric.meaning}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Practical Tips Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {FIELD_TIPS.map((section) => (
          <div
            key={section.heading}
            className="rounded-lg border border-[#e5e2d9] bg-[#f5f4f0] p-4"
          >
            <h4 className="text-xs font-semibold text-[#1a211b]">
              {section.heading}
            </h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[11px] leading-relaxed text-[#434d44]">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
