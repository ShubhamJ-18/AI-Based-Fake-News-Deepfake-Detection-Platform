@echo off
REM ==============================================================================
REM TrustShield - Phase 6: Fine-Tune DistilBERT Transformer
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Fine-Tuning DistilBERT on WELFake News Corpus...
echo ==============================================================================

python ml\train_distilbert.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during DistilBERT fine-tuning.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] DistilBERT training complete and artifacts saved to results\
pause
