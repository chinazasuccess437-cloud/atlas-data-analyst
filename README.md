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

Atlas uses a Vercel serverless function at `/api/ai`. The provider key is read only by the server-side function; it must never be added to a `VITE_*` variable or frontend source.

Add these environment variables to the Vercel project:

| Variable | Required | Description |
| --- | --- | --- |
| `GROQ_API_KEY` | Yes for AI | Secret API key from your Groq account |
| `GROQ_MODEL` | No | Model ID; defaults to `openai/gpt-oss-20b` |

The default model is not a Gemini model. The model can be changed through `GROQ_MODEL` without changing frontend code. Free-plan availability and quotas are controlled by the provider and can change; check the account's current limits before relying on a particular daily allowance.

After adding or changing environment variables, redeploy the Vercel project.

## AI privacy and request handling

- The original uploaded CSV remains in the browser.
- Atlas sends the user's question and a bounded dataset summary (column profiles, calculated findings and a small set of correlations) to the server-side AI endpoint.
- The endpoint limits message/context sizes and conversation history, constrains output length, and handles provider quota responses.
- The endpoint is publicly reachable because this first release does not require user accounts. Provider quotas still apply. Before a public production launch, add shared, persistent rate limiting and abuse monitoring; in-memory limits alone are not reliable across serverless instances.
- Do not use this initial AI feature with confidential or sensitive datasets unless the analyst has checked the provider's data-handling terms and has permission to share the summary.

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
