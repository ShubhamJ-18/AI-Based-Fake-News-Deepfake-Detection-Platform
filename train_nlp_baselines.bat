@echo off
REM ==============================================================================
REM TrustShield - Phase 6 & 7: Train & Benchmark Baseline NLP Models
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Training & Tuning Machine Learning Models on WELFake Splits...
echo (Logistic Regression, Calibrated Linear SVM, Naive Bayes, Random Forest)
echo ==============================================================================

python ml\train_kaggle_models.py
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error during NLP model training and benchmarking.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [OK] NLP Models benchmarked and optimal model saved to ml_service\models\
pause
