# Atlas Data Analyst

Atlas is a local-first data analysis workspace for exploring CSV datasets, profiling data quality, examining relationships and interpreting findings with an optional AI assistant.

## Current capabilities

- Parses CSV files in the browser with Papa Parse. The original CSV is not uploaded to Atlas's server.
- Profiles text and numeric columns, including missing values, unique counts, quartiles, dispersion and numeric ranges.
- Flags potential numeric outliers with the 1.5×IQR rule.
- Detects exact duplicate rows and constant columns.
- Calculates pairwise Pearson and Spearman correlations using complete paired observations and average ranks for ties.
- Provides dataset exploration, search, interactive charts and JSON report export.
- Includes an AI Analyst workspace for discussing the current dataset's calculated summary and findings.
- Responsive premium workspace UI with motion effects and reduced-motion support.

## AI setup on Vercel

Atlas uses a Vercel serverless function at `/api/ai` and Google's Gemini API. The Gemini key is read only by the server-side function; it must never be added to a `VITE_*` variable or frontend source.

Add this environment variable to the Vercel project:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes for AI | Secret API key created in Google AI Studio |
| `GEMINI_MODEL` | No | Model ID; defaults to `gemini-3.5-flash-lite` |

The default is Gemini 3.5 Flash-Lite, not a Gemini 2 model. Google describes it as a generally available, high-throughput model with a 1,048,576-token context window and up to 65,536 output tokens. Atlas intentionally caps each answer at 1,200 output tokens to keep responses focused and reduce usage. The model's published capabilities do not guarantee a particular free daily request allowance: actual RPM, TPM and RPD limits depend on the Google project, model, access tier and current quota. Check the limits shown for your own project in Google AI Studio before relying on a daily request count.

After adding or changing environment variables, redeploy the Vercel project.

## AI privacy and request handling

- The original uploaded CSV remains in the browser.
- Atlas sends the user's question and a bounded dataset summary (column profiles, calculated findings and a small set of correlations) to the server-side Gemini endpoint, not the complete source file.
- The endpoint limits message/context sizes and conversation history, constrains output length, and gives clearer responses for quota and temporary availability errors.
- The endpoint is publicly reachable because this first release does not require user accounts. Provider quotas still apply. Before a public production launch, add shared, persistent rate limiting and abuse monitoring; in-memory limits alone are not reliable across serverless instances.
- Do not use this initial AI feature with confidential or sensitive datasets unless the analyst has checked Google's data-handling terms and has permission to share the summary.

## Analysis notes

Outlier flags are review candidates, not proof of data errors. Pearson correlation measures linear association; Spearman correlation measures rank-based monotonic association. Neither establishes causation. The current regression and profiling tools are descriptive aids, not a substitute for a full statistical review.

## Development

```bash
npm install
npm run dev
npm run build
```

## Deployment

Deploy the repository as a Vite project on Vercel. Vercel detects the `api/` directory and deploys `api/ai.ts` as a server-side function alongside the static frontend. No separate Render service is required for this AI endpoint.
