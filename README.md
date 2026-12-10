# Atlas Data Analyst

A browser-based statistical data exploration workspace for CSV datasets.

## Analysis pipeline
- Parses CSV files locally in the browser with Papa Parse.
- Profiles text and numeric columns, including missing values, unique counts and numeric ranges.
- Flags potential numeric outliers with the 1.5×IQR rule.
- Calculates pairwise Pearson correlations using complete paired observations.
- Detects exact duplicate rows and constant columns as data-quality signals.
- Exports a JSON report containing the current dataset profile and findings.

## Statistical notes
Outlier flags are review candidates, not proof of data errors. Pearson correlation measures linear association and does not establish causation. Exact duplicate detection compares complete row values after parsing.

## Privacy and limitations
The app does not upload CSV contents to a server. It uses deterministic statistical calculations, not an LLM. Very large datasets are limited by browser memory and main-thread processing.

## Development
`npm install` · `npm run dev` · `npm run build`

## Knowledge base
The modular technical reference is maintained in [`docs/kb/`](docs/kb/README.md). Start with the index at [`docs/kb/00-index.md`](docs/kb/00-index.md).
