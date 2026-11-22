@echo off
REM ==============================================================================
REM TrustShield - Train NLP Text Credibility Models
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Training NLP Text Classification Models on Verified Splits...
echo ==============================================================================

python ml/train_text_models.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during NLP training pipeline.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] NLP Models Trained and Saved to ml_service/models/
pause
