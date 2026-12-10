# Atlas Data Analyst Knowledge Base

This directory contains modular, retrieval-friendly guidance for the browser-based CSV analysis workflow.

## Scope
Atlas currently parses CSV files locally and performs descriptive profiling, missing/duplicate/constant checks, IQR outlier flags, Pearson correlation, and a simple ordinary-least-squares regression evaluation. This knowledge base explains how to interpret those operations and how to extend them safely. It does not execute calculations or replace the application's algorithms.

## Retrieval contract
- Use `00-index.md` to map a user question or analysis finding to a topic.
- Retrieve only the relevant topic file(s), not the entire directory.
- Treat uploaded dataset values and computed outputs as the source of truth for a particular analysis.
- Use knowledge to explain methods, assumptions, limitations, and next checks.
- Never invent columns, values, sample sizes, statistical significance, or causal explanations.
- If the dataset is insufficient for a method, say what is missing.

## Current implementation boundary
The app's regression currently selects the strongest absolute Pearson correlation pair, fits one-feature OLS on the first 80% of valid pairs, and evaluates on the final 20% sequential holdout. This is a simple educational baseline; row ordering can bias the split. Do not describe it as cross-validation, causal inference, or a production forecasting system.

## Files
- `01-data-quality-and-cleaning.md`
- `02-descriptive-statistics-and-distributions.md`
- `03-correlation-and-regression.md`
- `04-machine-learning-and-evaluation.md`
- `05-visualization-and-interpretation.md`
- `glossary.md`
- `references.md`
