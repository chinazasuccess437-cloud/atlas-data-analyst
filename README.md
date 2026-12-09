# Atlas Data Analyst

A browser-based workspace for exploring CSV files, profiling columns, finding potential outliers, measuring correlations, and producing explainable statistical findings.

## Features
- Import and preview CSV files in the browser.
- Profile numeric and text columns.
- Detect potential numeric outliers using the 1.5×IQR rule.
- Calculate Pearson correlations between numeric columns.
- Search rows and export an analysis report as JSON.
- No account, backend, AI API, or API key required.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

CSV data is processed in the browser and is not uploaded by this application. Findings are produced by transparent statistical methods, not generative AI.

## Status
Early development.