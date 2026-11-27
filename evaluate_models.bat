@echo off
REM ==============================================================================
REM TrustShield - Automated Verification & Experimental Benchmarks
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Executing Automated Pytest Verification Suite...
echo ==============================================================================

python -m pytest tests\test_kaggle_pipeline.py tests\test_ml_pipeline.py -v
if %ERRORLEVEL% NEQ 0 (
    echo [x] Some automated tests failed. Please review the output above.
) else (
    echo.
    echo ==============================================================================
    echo [OK] All Automated Model, Pipeline, and Gateway Verification Tests Passed!
    echo ==============================================================================
)

echo.
echo --- WELFake Benchmark Model Comparison Table ---
type results\kaggle_model_comparison.csv 2>nul
echo.
echo --- Zero-Shot Cross-Dataset Generalization Table ---
type results\kaggle_cross_dataset_summary.csv 2>nul
echo.
pause
