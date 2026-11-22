@echo off
REM ==============================================================================
REM TrustShield - Automated Evaluation & Verification Suite
REM ==============================================================================
echo ==============================================================================
echo [TrustShield] Executing Automated Pytest Verification Suite...
echo ==============================================================================

python -m pytest tests -v
if %ERRORLEVEL% NEQ 0 (
    echo [x] Some automated tests failed. Please review the output above.
) else (
    echo.
    echo ==============================================================================
    echo [OK] All Automated Model and Gateway Verification Tests Passed!
    echo ==============================================================================
)

echo.
echo --- Experimental NLP Comparison Table ---
type results\text_comparison_table.csv 2>nul
echo.
echo --- Experimental Vision Comparison Table ---
type results\image_comparison_table.csv 2>nul
echo.
pause
