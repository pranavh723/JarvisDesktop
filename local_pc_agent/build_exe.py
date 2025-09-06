"""
Build script to create a standalone .exe file from the Python Local PC Agent
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

def install_pyinstaller():
    """Install PyInstaller if not already installed."""
    try:
        import PyInstaller
        print("PyInstaller is already installed")
    except ImportError:
        print("Installing PyInstaller...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pyinstaller"])

def build_executable():
    """Build the executable using PyInstaller."""
    
    # Install PyInstaller
    install_pyinstaller()
    
    # Build command
    build_cmd = [
        sys.executable, "-m", "PyInstaller",
        "--onefile",                    # Create a single executable
        "--windowed",                   # Hide console window (remove for debugging)
        "--name", "JarvisLocalAgent",   # Executable name
        "--icon", "icon.ico",           # Icon file (create one or remove this line)
        "--add-data", "agent_config.json;.",  # Include config file
        "--hidden-import", "PIL._tkinter_finder",
        "--hidden-import", "pynput.keyboard._win32",
        "--hidden-import", "pynput.mouse._win32",
        "main.py"
    ]
    
    print("Building executable...")
    print(f"Command: {' '.join(build_cmd)}")
    
    try:
        # Remove icon parameter if icon file doesn't exist
        if not Path("icon.ico").exists():
            build_cmd = [cmd for cmd in build_cmd if cmd != "--icon" and cmd != "icon.ico"]
            print("Note: No icon.ico found, building without icon")
        
        # Remove config file parameter if it doesn't exist
        if not Path("agent_config.json").exists():
            build_cmd = [cmd for cmd in build_cmd if not cmd.startswith("agent_config.json")]
            print("Note: No agent_config.json found, will create default config")
        
        subprocess.check_call(build_cmd)
        print("\n✅ Build completed successfully!")
        
        # Copy additional files to dist folder
        dist_path = Path("dist")
        if dist_path.exists():
            # Copy requirements and readme
            for file in ["requirements.txt", "README.md"]:
                if Path(file).exists():
                    shutil.copy2(file, dist_path / file)
            
            print(f"\n📁 Executable and files are in: {dist_path.absolute()}")
            print(f"🚀 Run the agent with: {dist_path / 'JarvisLocalAgent.exe'}")
        
    except subprocess.CalledProcessError as e:
        print(f"\n❌ Build failed with error: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        sys.exit(1)

def create_batch_file():
    """Create a batch file to run the agent."""
    batch_content = """@echo off
echo Starting Jarvis Local PC Agent...
echo.
echo Make sure:
echo 1. Tesseract OCR is installed (download from: https://github.com/UB-Mannheim/tesseract/wiki)
echo 2. Your firewall allows the connection
echo 3. The Jarvis Dashboard is running
echo.
pause
JarvisLocalAgent.exe
pause
"""
    
    with open("dist/run_jarvis.bat", "w") as f:
        f.write(batch_content)
    
    print("📝 Created run_jarvis.bat for easy startup")

def create_readme():
    """Create a README file for the executable."""
    readme_content = """# Jarvis Local PC Agent

This is the Local PC Agent component of the Jarvis desktop assistant system.

## Prerequisites

1. **Tesseract OCR**: Download and install from:
   https://github.com/UB-Mannheim/tesseract/wiki
   
2. **Windows Permissions**: Grant the following permissions when prompted:
   - Accessibility (for keyboard/mouse control)
   - Screen recording (for screenshots)

## Quick Start

1. Make sure the Jarvis Web Dashboard is running
2. Double-click `run_jarvis.bat` or run `JarvisLocalAgent.exe`
3. The agent will automatically connect to the dashboard

## Configuration

The agent will create `agent_config.json` on first run. You can modify:

- Dashboard connection settings
- Safety restrictions
- Allowed file paths
- Emergency hotkeys

## Safety Features

- Emergency stop: Ctrl+Alt+S (default)
- Move mouse to top-left corner to trigger failsafe
- Confirmation required for risky operations
- Restricted file access by default

## Troubleshooting

1. **Connection Issues**: 
   - Check firewall settings
   - Verify dashboard is running on localhost:5000
   
2. **Permission Denied**:
   - Run as administrator
   - Check Windows security settings
   
3. **OCR Not Working**:
   - Install Tesseract OCR
   - Add Tesseract to PATH environment variable

For support, check the logs in `jarvis_agent.log`
"""
    
    with open("dist/README.md", "w") as f:
        f.write(readme_content)
    
    print("📖 Created README.md with setup instructions")

if __name__ == "__main__":
    print("🔨 Building Jarvis Local PC Agent executable...")
    print("=" * 50)
    
    # Check if we're in the right directory
    if not Path("main.py").exists():
        print("❌ main.py not found. Make sure you're in the local_pc_agent directory.")
        sys.exit(1)
    
    # Build the executable
    build_executable()
    
    # Create additional files
    create_batch_file()
    create_readme()
    
    print("\n🎉 Build process completed!")
    print("\nNext steps:")
    print("1. Navigate to the 'dist' folder")
    print("2. Install Tesseract OCR if not already installed")
    print("3. Run 'run_jarvis.bat' to start the agent")