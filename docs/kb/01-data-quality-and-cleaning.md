# Data Quality and Cleaning

## 1. Dataset shape and schema
A tabular dataset is a matrix of records (rows) and variables (columns). Before analysis, verify that the header row is correct, column names are unique, each row has the expected number of fields, and values use consistent units and formats. A column's meaning, unit, allowed values, and expected type form its schema.

## 2. Missing values
A missing value means an observation was not recorded or is unavailable; it is not automatically zero. Missingness may be:
- **MCAR:** missingness is unrelated to observed or unobserved values.
- **MAR:** missingness is related to observed variables.
- **MNAR:** missingness depends on the missing value itself or an unobserved factor.

Report both count and proportion: missing rate = missing cells / possible cells. Never silently replace blanks with zero. Possible treatments include complete-case analysis, simple imputation (median for skewed numeric data, mode for categorical data), or model-based methods. The choice depends on why values are missing and the analysis objective. Imputation must be fitted using training data only when evaluating predictive models.

## 3. Duplicates
Exact duplicate rows have identical values across the selected columns. They may represent accidental repeated imports, but they may also be legitimate repeated events. Before removing them, determine whether a row is an event record, whether a unique identifier exists, and whether duplicate detection should use all columns or a business key. Report the matching rule.

## 4. Constant and near-constant columns
A constant column has one unique observed value and carries no variation for ordinary predictive modelling. It may still be useful as metadata. Near-constant variables can be identified by dominant-category share or variance thresholds, but thresholds are context-dependent and must be disclosed.

## 5. Type and range validation
Numeric-looking text may contain currency symbols, commas, units, or locale-specific decimal separators. Parse deliberately; do not coerce unparseable strings to zero. Check impossible values against domain rules (for example, negative age where age cannot be negative), but distinguish a domain violation from a merely unusual observation.

## 6. Outlier screening with IQR
For sorted observations, Q1 is the 25th percentile and Q3 is the 75th percentile. IQR = Q3 - Q1. The common Tukey fences are:
- Lower fence = Q1 - 1.5 × IQR
- Upper fence = Q3 + 1.5 × IQR

Values outside the fences are **potential outliers**, not automatically errors. The rule is sensitive to distribution shape and sample size. Investigate units, data-entry errors, subgroup differences, and legitimate rare events before changing data. If IQR = 0, the rule can behave poorly for heavily repeated values.

## 7. Cleaning workflow
1. Preserve an untouched source copy.
2. Profile schema, missingness, uniqueness, and ranges.
3. Record every transformation and its reason.
4. Re-check row counts and summary statistics after transformations.
5. Keep train/test separation in predictive work; fit imputation, scaling, and feature selection on training data only.

## Common mistakes
- Treating blank as zero.
- Deleting all outliers automatically.
- Removing repeated event rows without understanding their meaning.
- Inferring data quality from column names alone.
- Reporting a cleaned dataset without recording what changed.
