# Correlation and Linear Regression

## Pearson correlation
For paired observations (x_i,y_i), Pearson's r is:
r = Σ[(x_i-x̄)(y_i-ȳ)] / sqrt(Σ(x_i-x̄)^2 Σ(y_i-ȳ)^2).
It ranges from -1 to +1. Positive values indicate a positive linear association; negative values indicate a negative linear association; values near zero indicate weak linear association, not necessarily absence of a nonlinear relationship.

Pearson correlation is sensitive to outliers, requires paired numeric observations, and can be distorted by subgroup structure or restricted ranges. It does not prove causation. Confounding, reverse direction, selection effects, and coincidence can produce associations.

## Ordinary least squares (OLS)
For a one-feature linear model, ŷ = b_0 + b_1x.
- Slope b_1 = Σ(x_i-x̄)(y_i-ȳ) / Σ(x_i-x̄)^2.
- Intercept b_0 = ȳ - b_1x̄.

OLS chooses coefficients minimizing the sum of squared residuals Σ(y_i-ŷ_i)^2. A fitted line summarizes a linear relationship in the training observations. It is not proof of causality and may extrapolate badly beyond the observed x range.

## Assumptions and diagnostics
For classical inferential interpretation, consider linearity, independent errors, constant error variance, and residual distribution assumptions. Predictive use still requires checking residual patterns, influential points, data leakage, and performance on data not used to fit the coefficients. Time-ordered observations require time-aware validation rather than random shuffling.

## Holdout evaluation
A holdout set estimates performance on observations excluded from fitting. Split before fitting any learned preprocessing. Do not tune repeatedly against the final test set. A sequential 80/20 split preserves row order but can be biased if rows are sorted by time, category, or target. Random splitting can also be inappropriate for time series or grouped data.

The current Atlas baseline uses the first 80% of valid paired rows for fitting and the final 20% for holdout evaluation. It selects a feature pair from correlation ranking. This is a simple exploratory baseline, not a robust model-selection pipeline.

## Prediction cautions
- Do not extrapolate far outside the training feature range without warning.
- Report units for feature and target.
- A high |r| does not guarantee low prediction error.
- A low holdout R² can be negative; that means the model performs worse than predicting the holdout mean under the R² definition.
- R² is undefined when holdout target variance is zero.
