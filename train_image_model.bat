@echo off
REM ==============================================================================
REM TrustShield - Train Deepfake Computer Vision CNN
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Training Deep 2D-CNN on Real vs Synthesized Face Benchmark...
echo ==============================================================================

python ml/train_image_models.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during Deepfake CNN training.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] Deepfake Vision CNN Trained and Saved to ml_service/models/
pause
