# Jarvis Local PC Agent

This is the **Local PC Agent** component of the Jarvis AI desktop assistant system. This Python application runs on your computer and connects to the Jarvis Web Dashboard to execute voice commands and automation tasks.

## 🏗️ Architecture

The Jarvis system has two main components:

1. **Web Dashboard** (Cloud Orchestrator) - Web interface for monitoring and control
2. **Local PC Agent** (This .exe) - Desktop application that actually controls your PC

```
┌─────────────────┐    WebSocket     ┌──────────────────┐
│                 │ ◄─────────────► │                  │
│  Web Dashboard  │   Commands &    │ Local PC Agent   │
│   (Browser)     │   Monitoring    │   (.exe file)    │
│                 │                 │                  │
└─────────────────┘                 └──────────────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │                 │
                                    │   Your PC       │
                                    │ (Mouse/Keyboard │
                                    │  OCR/Apps)      │
                                    │                 │
                                    └─────────────────┘
```

## 🚀 Quick Start

### Method 1: Run the .exe (Recommended)

1. Download `JarvisLocalAgent.exe` from the releases
2. Install [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki)
3. Make sure the Jarvis Web Dashboard is running at `localhost:5000`
4. Double-click `JarvisLocalAgent.exe` or run `run_jarvis.bat`

### Method 2: Run from Python Source

1. Install Python 3.8+
2. Run `install_dependencies.bat` (Windows) or install requirements manually
3. Install [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki)
4. Run: `python main.py`

### Method 3: Build Your Own .exe

1. Install dependencies: `pip install -r requirements.txt`
2. Run: `python build_exe.py`
3. Find the .exe in the `dist/` folder

## 📋 Prerequisites

### Required Software

1. **Tesseract OCR** - For text recognition on screen
   - Download: https://github.com/UB-Mannheim/tesseract/wiki
   - Add to PATH environment variable

2. **Python 3.8+** (if running from source)
   - Download: https://python.org

### Windows Permissions

When you first run the agent, Windows will ask for permissions:

- ✅ **Accessibility** - Required for keyboard/mouse control
- ✅ **Screen Recording** - Required for screenshots and OCR
- ✅ **Firewall** - Required for connecting to the dashboard

## 🔧 Configuration

The agent creates `agent_config.json` on first run. You can modify:

### Connection Settings
```json
{
  "dashboard": {
    "host": "localhost",
    "port": 5000,
    "use_ssl": false,
    "path": "/ws"
  }
}
```

### Safety Settings
```json
{
  "safety": {
    "confirm_risky_actions": true,
    "allowed_paths": [
      "C:\\Users\\YourName\\Documents",
      "C:\\Users\\YourName\\Desktop",
      "C:\\Users\\YourName\\Downloads"
    ],
    "blocked_applications": [
      "regedit.exe",
      "cmd.exe", 
      "powershell.exe"
    ],
    "emergency_hotkey": ["ctrl", "alt", "s"]
  }
}
```

## 🛡️ Safety Features

### Emergency Controls
- **Emergency Stop**: `Ctrl+Alt+S` (default hotkey)
- **Failsafe**: Move mouse to top-left corner to stop all operations
- **Confirmation**: Required for risky operations (configurable)

### Restricted Operations
- ❌ Registry modifications (blocked by default)
- ❌ System file changes (blocked by default) 
- ❌ Admin operations (requires confirmation)
- ✅ File operations in allowed folders only
- ✅ Safe application launches

### Monitoring
- All actions are logged to `jarvis_agent.log`
- Real-time status monitoring via dashboard
- Screenshots sent to dashboard for verification

## 🎯 Capabilities

### Mouse & Keyboard Control
- Click anywhere on screen
- Type text with natural timing
- Keyboard shortcuts and hotkeys
- Drag and drop operations
- Scroll wheel control

### Screen Analysis
- Take screenshots
- OCR text recognition
- Find and click text on screen
- Visual element detection

### Application Control
- Launch applications
- Window management
- Focus and activate windows
- Close applications safely

### File Operations (When Enabled)
- Navigate folders
- Open/save files
- Copy/move files (in allowed paths only)
- Basic file management

## 🔗 Connection Protocol

The agent connects to the Web Dashboard using WebSocket on `/ws?type=agent`:

1. **Connection**: Agent connects and sends identification
2. **Heartbeat**: Periodic ping/pong to maintain connection
3. **Commands**: Receives action plans from dashboard
4. **Execution**: Executes steps and reports progress
5. **Monitoring**: Sends screenshots and system status

### Message Types

```javascript
// Agent → Dashboard
{
  "type": "agent_connected",
  "agent_id": "unique-id",
  "capabilities": ["mouse_control", "keyboard_control", "ocr"],
  "system_info": { /* system details */ }
}

// Dashboard → Agent  
{
  "type": "execute_action_plan",
  "plan": {
    "id": "plan-123",
    "steps": [
      { "tool": "click", "args": { "x": 100, "y": 200 } },
      { "tool": "type_text", "args": { "text": "Hello World" } }
    ]
  }
}
```

## 🐛 Troubleshooting

### Connection Issues
- ✅ Check Jarvis Dashboard is running on `localhost:5000`
- ✅ Verify firewall isn't blocking the connection
- ✅ Ensure no other software is using port 5000
- ✅ Try running as administrator

### Permission Denied
- ✅ Run as administrator
- ✅ Check Windows security & privacy settings
- ✅ Enable accessibility permissions
- ✅ Allow screen recording permission

### OCR Not Working
- ✅ Install Tesseract OCR
- ✅ Add Tesseract to PATH environment variable
- ✅ Default path: `C:\\Program Files\\Tesseract-OCR`
- ✅ Restart the agent after installation

### Actions Not Working
- ✅ Check agent logs in `jarvis_agent.log`
- ✅ Ensure target applications are visible on screen
- ✅ Verify mouse/keyboard permissions are granted
- ✅ Try adjusting action delays in config

## 📝 Logs

Check `jarvis_agent.log` for detailed information:

```
2024-01-01 12:00:00 - INFO - Starting Jarvis Local PC Agent...
2024-01-01 12:00:01 - INFO - Connecting to Jarvis Dashboard at ws://localhost:5000/ws
2024-01-01 12:00:02 - INFO - Successfully connected to Jarvis Dashboard
2024-01-01 12:00:03 - INFO - Executed hotkey: Ctrl+C
```

## 🔄 Updates

The agent will notify you when updates are available. To update:

1. Download the latest `JarvisLocalAgent.exe`
2. Replace the old file
3. Restart the agent

Your configuration and logs are preserved between updates.

## 🤝 Support

For issues and support:

1. Check the troubleshooting section above
2. Review logs in `jarvis_agent.log`
3. Ensure all prerequisites are installed
4. Try running as administrator

## ⚖️ Legal & Safety

- This software controls your computer based on voice commands
- Use responsibly and ensure you understand what commands will do
- Keep the emergency stop hotkey memorized: `Ctrl+Alt+S`
- Review action plans before execution when possible
- The software logs all actions for safety and debugging