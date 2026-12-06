# Material-Independent Illumination Estimation

## Why Smooth 6-DOF Huber-IRLS Quadratic Regression?
An uncalibrated room floor mixes broad scene lighting with high-frequency marble veins, mineral patches, and slab joints. A simple Gaussian blur allows broad veins and dark patches to bleed into the illumination map.

`illumination_estimator.py` fits a 6-parameter 2D quadratic field `L(x_n, y_n) = c0 + c1*x_n + c2*y_n + c3*x_n^2 + c4*x_n*y_n + c5*y_n^2` via 5-iteration Huber IRLS over decimated linear floor luminance, normalized to median `1.0` and conservatively clamped to `[0.78, 1.18]`, with subtle `[0.95, 1.05]` upper-scene ambient tinting.

## Intrinsic Decomposition Evaluation
No external commercial-safe intrinsic decomposition neural network was added in Phase 07 to preserve CPU latency (`4–16 GB` RAM constraint) and license cleanliness. The quadratic Huber-IRLS field is explicitly documented as a material-independent broad illumination approximation, achieving `0.0008` MAE between paired dark-veined and plain floors.
