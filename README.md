# Atlas Data Analyst

A browser-based data-science workspace for inspecting CSV datasets, profiling data quality, exploring relationships and evaluating a small classical machine-learning model.

## Analysis pipeline
- Parses CSV files locally in the browser with Papa Parse; source rows are not sent to a server.
- Profiles text and numeric columns, including missing values, unique counts, quartiles, dispersion and numeric ranges.
- Flags potential numeric outliers with the 1.5×IQR rule.
- Detects exact duplicate rows and constant columns.
- Calculates pairwise Pearson correlations using complete paired observations.
- Fits an ordinary least-squares single-feature linear regression and evaluates predictions on a deterministic holdout partition.
- Exports a JSON report with dataset findings and model metrics.

## Model evaluation
The regression implementation reports MAE, RMSE and holdout R². The split and feature-selection procedure are documented in the exported report. This is a compact classical-ML demonstration, not a general AutoML system; one-feature linear regression cannot represent nonlinear relationships or establish causation.

## Statistical notes
Outlier flags are review candidates, not proof of data errors. Pearson correlation measures linear association and does not establish causation. Exact duplicate detection compares complete row values after parsing. Holdout metrics depend on dataset size, ordering and distribution.

## Privacy and limitations
CSV contents are processed in the browser. The application uses transparent statistical calculations and a small classical ML model, not an LLM. Very large datasets are limited by browser memory and main-thread processing.

## Development
`npm install` · `npm run dev` · `npm run build`

## Knowledge base
The modular technical reference is maintained in [`docs/kb/`](docs/kb/README.md). Start with [`docs/kb/00-index.md`](docs/kb/00-index.md).
