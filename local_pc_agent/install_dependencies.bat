@echo off
echo Installing Jarvis Local PC Agent Dependencies...
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

echo ✅ Python found
echo.

REM Install pip packages
echo Installing Python packages...
pip install -r requirements.txt

if errorlevel 1 (
    echo ❌ Failed to install Python packages
    pause
    exit /b 1
)

echo ✅ Python packages installed
echo.

REM Check for Tesseract
echo Checking for Tesseract OCR...
tesseract --version >nul 2>&1
if errorlevel 1 (
    echo ⚠️  Tesseract OCR not found
    echo Please download and install from:
    echo https://github.com/UB-Mannheim/tesseract/wiki
    echo.
    echo After installation, add Tesseract to your PATH environment variable
    echo Default installation path: C:\Program Files\Tesseract-OCR
) else (
    echo ✅ Tesseract OCR found
)

echo.
echo Installation completed!
echo.
echo To build the executable, run: python build_exe.py
echo To run directly, use: python main.py
echo.
pause