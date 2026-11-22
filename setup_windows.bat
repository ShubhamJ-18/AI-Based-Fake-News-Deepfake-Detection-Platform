@echo off
REM ==============================================================================
REM TrustShield - Windows 11 Automated Setup Script
REM Installs dependencies, sets up SQLite, acquires academic datasets, and validates environment
REM ==============================================================================

echo ==============================================================================
echo [TrustShield] Commencing Windows 11 Automated Setup...
echo ==============================================================================

REM 1. Check Python
python --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error: Python 3.10+ is required but was not found in your PATH.
    echo     Please install Python from https://www.python.org/downloads/
    pause
    exit /b 1
)
echo [+] Python detected: 
python --version

REM 2. Check Node.js
node --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [x] Error: Node.js (v18+) is required but was not found in your PATH.
    echo     Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo [+] Node.js detected:
node --version

echo.
echo ==============================================================================
echo [*] Step 1/4: Installing Root Frontend Dependencies (npm install)...
echo ==============================================================================
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [x] Warning: Root npm install encountered warnings or errors. Continuing...
)

echo.
echo ==============================================================================
echo [*] Step 2/4: Installing Express Backend Dependencies (npm install in backend)...
echo ==============================================================================
cd backend
call npm install
cd ..

echo.
echo ==============================================================================
echo [*] Step 3/4: Downloading Legitimate Academic Datasets...
echo ==============================================================================
echo [*] Acquiring McIntire and LIAR NLP text datasets...
python data/scripts/download_text_datasets.py

echo [*] Acquiring 140k Real and Fake Faces deepfake benchmark...
python data/scripts/download_image_datasets.py

echo.
echo ==============================================================================
echo [*] Step 4/4: Preprocessing Data, Verifying Splits, and Generating Reports...
echo ==============================================================================
python data/scripts/prepare_text_dataset.py
python data/scripts/prepare_image_dataset.py
python data/scripts/validate_text_dataset.py
python data/scripts/dataset_report.py

echo.
echo ==============================================================================
echo [OK] TrustShield Windows 11 Setup Completed Successfully!
echo      To train models: run train_text_model.bat and train_image_model.bat
echo      To launch application: run start_trustshield.bat
echo ==============================================================================
pause
