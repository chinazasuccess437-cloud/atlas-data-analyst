# Machine Learning and Model Evaluation

## Learning task
A supervised learning dataset contains features X and a target y. Regression predicts a numeric target; classification predicts a class or class probability. Unsupervised methods find structure without a supplied target (for example, clustering). A model is a fitted mapping from inputs to outputs.

## Data partitioning
- Training data fit model parameters.
- Validation data guide model or hyperparameter choices.
- Test data provide a final, minimally reused estimate of generalization.

For small datasets, a single holdout estimate can be noisy. Cross-validation can provide a more stable estimate when observations are independent and identically distributed. Use grouped splitting when records from the same entity must not cross partitions, and chronological splitting for time-dependent data.

## Leakage
Leakage occurs when information unavailable at prediction time influences model fitting or evaluation. Examples include using future values, fitting a scaler on the full dataset before splitting, target-derived columns, or duplicate entities appearing in both train and test. Leakage produces optimistic estimates.

## Error metrics
For actual y_i and predictions ŷ_i:
- MAE = (1/n)Σ|y_i-ŷ_i|. Average absolute error in target units.
- MSE = (1/n)Σ(y_i-ŷ_i)^2. Penalizes large errors more heavily; units are squared.
- RMSE = sqrt(MSE). Same units as target.
- R² = 1 - Σ(y_i-ŷ_i)^2 / Σ(y_i-ȳ)^2. Compares residual error with the mean baseline; may be negative and is undefined if the denominator is zero.

Metrics answer different questions. Compare against a simple baseline and consider the cost of errors in the application domain.

## Overfitting and underfitting
Underfitting occurs when a model fails to capture patterns even on training data. Overfitting occurs when training performance is much better than performance on unseen data. Remedies may include simpler models, more representative data, regularization, or better validation—not merely more epochs.

## Feature selection
Select features using domain knowledge and training-only analysis. Correlation-based screening can miss nonlinear relationships and interactions. Selecting the "best" feature using the entire dataset before holdout evaluation leaks information into the evaluation process.

## Responsible reporting
Report the dataset split, sample counts, target, features, metric definitions, and limitations. Do not present a metric without its evaluation set. A model score is not a guarantee about future data.
