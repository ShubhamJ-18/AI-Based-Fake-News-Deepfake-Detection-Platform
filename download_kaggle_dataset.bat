@echo off
REM ==============================================================================
REM TrustShield - Phase 3: Download WELFake Kaggle Dataset
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Acquiring WELFake Fake News Classification Dataset...
echo ==============================================================================

python data\scripts\download_kaggle_dataset.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Dataset acquisition encountered an issue.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] Dataset ready at data\raw\text\kaggle_selected_dataset\WELFake_Dataset.csv
pause
