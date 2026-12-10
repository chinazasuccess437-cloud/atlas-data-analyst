# Descriptive Statistics and Distributions

Descriptive statistics summarize the observed dataset. They describe the data provided; they do not by themselves explain why a pattern exists or predict future observations.

## Measures of centre
For values x_1,...,x_n:
- Mean: x̄ = (1/n) Σx_i. Sensitive to extreme values.
- Median: middle sorted value (or average of the two middle values). More robust to skew and outliers.
- Mode: most frequent value; useful for categorical and discrete variables. A distribution may have multiple modes or none uniquely.

## Measures of spread
- Range = max(x) - min(x).
- Population variance = Σ(x_i - μ)^2 / N.
- Sample variance = Σ(x_i - x̄)^2 / (n - 1).
- Standard deviation is the square root of variance and uses the same units as the variable.
- IQR = Q3 - Q1; it describes the middle half of ordered observations.

State whether a calculation uses a population or sample convention. The current app's column profile uses population standard deviation (division by n); do not call it sample standard deviation.

## Quantiles and quartiles
A quantile is a value below which a specified proportion of observations fall. Quartile algorithms can differ for finite samples; software packages may use different interpolation conventions. When exact reproducibility matters, document the quantile definition used.

## Distribution shape
A histogram can reveal skew, multiple peaks, gaps, and tails. Positive/right skew has a longer right tail; negative/left skew has a longer left tail. Mean and median often differ in skewed distributions, but their ordering is not a universal diagnostic. A box plot shows median, quartiles, and potential outliers under a chosen rule.

## Standardization
A z-score is z = (x - μ) / σ. It expresses distance from the mean in standard-deviation units. It is undefined when σ = 0 and can be misleading for strongly non-normal distributions. If μ and σ are estimated for a predictive model, estimate them on training data only and reuse those parameters on validation/test data.

## Interpretation checklist
- Identify units and the number of valid observations.
- Check missingness and extreme values before interpreting the mean.
- Compare mean and median when skew is plausible.
- Explain whether spread is measured by standard deviation, range, or IQR.
- Avoid treating a sample summary as a population truth without a sampling argument.
