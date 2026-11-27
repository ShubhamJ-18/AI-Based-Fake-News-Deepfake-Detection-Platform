@echo off
REM ==============================================================================
REM TrustShield - Phase 7 & 8: Comprehensive Model & Cross-Dataset Evaluation
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Executing Full Model Benchmarks and Cross-Dataset Evaluation...
echo ==============================================================================

python ml\evaluate_cross_dataset.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during cross-dataset evaluation.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo --- WELFake Held-Out Benchmark Table ---
type results\kaggle_model_comparison.csv 2>nul
echo.
echo --- Cross-Dataset Generalization Summary ---
type results\kaggle_cross_dataset_summary.csv 2>nul
echo.
pause
