@echo off
REM ==============================================================================
REM TrustShield - Phase 5: Clean, Deduplicate & Split Kaggle Dataset
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Preprocessing WELFake and Creating Stratified 70/15/15 Splits...
echo ==============================================================================

python data\scripts\prepare_kaggle_dataset.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during dataset preprocessing and splitting.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] Clean dataset and splits saved to data\processed\ and data\splits\
pause
