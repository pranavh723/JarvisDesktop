"""
Configuration management for the Local PC Agent
"""

import os
import json
import uuid
import logging
from pathlib import Path
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class Config:
    """Manages configuration for the Local PC Agent."""
    
    def __init__(self, config_file: str = "agent_config.json"):
        self.config_file = Path(config_file)
        self.config = self._load_config()
        
        # Ensure agent has a unique ID
        if 'agent_id' not in self.config:
            self.config['agent_id'] = str(uuid.uuid4())
            self._save_config()
    
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from file or create default."""
        if self.config_file.exists():
            try:
                with open(self.config_file, 'r') as f:
                    config = json.load(f)
                logger.info(f"Loaded configuration from {self.config_file}")
                return config
            except Exception as e:
                logger.error(f"Error loading config file: {e}")
        
        # Return default configuration
        return self._get_default_config()
    
    def _get_default_config(self) -> Dict[str, Any]:
        """Get default configuration."""
        return {
            'dashboard': {
                'host': 'localhost',
                'port': 5000,
                'use_ssl': False,
                'path': '/ws'
            },
            'agent': {
                'name': f'Jarvis-Agent-{os.getenv("COMPUTERNAME", "PC")}',
                'auto_reconnect': True,
                'max_reconnect_attempts': 10,
                'heartbeat_interval': 30
            },
            'safety': {
                'confirm_risky_actions': True,
                'allowed_paths': [
                    str(Path.home() / 'Documents'),
                    str(Path.home() / 'Desktop'),
                    str(Path.home() / 'Downloads')
                ],
                'blocked_applications': [
                    'regedit.exe',
                    'cmd.exe',
                    'powershell.exe'
                ],
                'emergency_hotkey': ['ctrl', 'alt', 's']
            },
            'features': {
                'screenshots': True,
                'ocr': True,
                'file_operations': False,
                'system_modifications': False,
                'network_access': True
            },
            'performance': {
                'screenshot_quality': 80,
                'ocr_confidence_threshold': 0.7,
                'action_delay': 0.1,
                'screenshot_cache_duration': 1.0
            }
        }
    
    def _save_config(self) -> None:
        """Save configuration to file."""
        try:
            with open(self.config_file, 'w') as f:
                json.dump(self.config, f, indent=2)
            logger.info(f"Configuration saved to {self.config_file}")
        except Exception as e:
            logger.error(f"Error saving config file: {e}")
    
    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value using dot notation."""
        keys = key.split('.')
        value = self.config
        
        for k in keys:
            if isinstance(value, dict) and k in value:
                value = value[k]
            else:
                return default
        
        return value
    
    def set(self, key: str, value: Any) -> None:
        """Set configuration value using dot notation."""
        keys = key.split('.')
        config = self.config
        
        for k in keys[:-1]:
            if k not in config:
                config[k] = {}
            config = config[k]
        
        config[keys[-1]] = value
        self._save_config()
    
    @property
    def agent_id(self) -> str:
        """Get the unique agent ID."""
        return self.config['agent_id']
    
    def get_dashboard_url(self) -> str:
        """Get the WebSocket URL for the dashboard."""
        dashboard = self.config['dashboard']
        protocol = 'wss' if dashboard['use_ssl'] else 'ws'
        host = dashboard['host']
        port = dashboard['port']
        path = dashboard['path']
        
        return f"{protocol}://{host}:{port}{path}"
    
    def is_path_allowed(self, path: str) -> bool:
        """Check if a file path is in the allowed list."""
        allowed_paths = self.get('safety.allowed_paths', [])
        path_obj = Path(path).resolve()
        
        for allowed_path in allowed_paths:
            try:
                allowed_path_obj = Path(allowed_path).resolve()
                if path_obj.is_relative_to(allowed_path_obj):
                    return True
            except (ValueError, OSError):
                continue
        
        return False
    
    def is_app_blocked(self, app_name: str) -> bool:
        """Check if an application is in the blocked list."""
        blocked_apps = self.get('safety.blocked_applications', [])
        return app_name.lower() in [app.lower() for app in blocked_apps]
    
    def get_emergency_hotkey(self) -> list:
        """Get the emergency stop hotkey combination."""
        return self.get('safety.emergency_hotkey', ['ctrl', 'alt', 's'])
    
    def update_dashboard_connection(self, host: str, port: int, use_ssl: bool = False) -> None:
        """Update dashboard connection settings."""
        self.set('dashboard.host', host)
        self.set('dashboard.port', port)
        self.set('dashboard.use_ssl', use_ssl)