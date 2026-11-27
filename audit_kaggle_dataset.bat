@echo off
REM ==============================================================================
REM TrustShield - Phase 4: Audit & Inspect Kaggle Dataset
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Executing Empirical Audit & Schema Inspection on WELFake...
echo ==============================================================================

python data\scripts\audit_kaggle_dataset.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during dataset audit.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] Audit reports saved to data\reports\
pause
