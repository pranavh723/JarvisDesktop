"""
System Monitor - Tracks system status and running applications
"""

import psutil
import time
import logging
from datetime import datetime
from typing import Dict, Any, List
import platform

logger = logging.getLogger(__name__)

class SystemMonitor:
    """Monitors system status and running applications."""
    
    def __init__(self):
        self.last_update = 0
        self.cached_status = None
        self.cache_duration = 2  # Cache for 2 seconds
        
    async def get_system_info(self) -> Dict[str, Any]:
        """Get basic system information."""
        try:
            return {
                'platform': platform.system(),
                'platform_version': platform.version(),
                'architecture': platform.architecture()[0],
                'processor': platform.processor(),
                'hostname': platform.node(),
                'python_version': platform.python_version(),
                'total_memory': psutil.virtual_memory().total,
                'cpu_count': psutil.cpu_count(logical=True),
                'physical_cpu_count': psutil.cpu_count(logical=False),
            }
        except Exception as e:
            logger.error(f"Error getting system info: {e}")
            return {}
    
    async def get_system_status(self) -> Dict[str, Any]:
        """Get current system status including CPU, memory, and running apps."""
        current_time = time.time()
        
        # Return cached status if recent
        if (self.cached_status and 
            current_time - self.last_update < self.cache_duration):
            return self.cached_status
        
        try:
            # CPU usage
            cpu_percent = psutil.cpu_percent(interval=0.1)
            
            # Memory usage
            memory = psutil.virtual_memory()
            memory_percent = memory.percent
            
            # Disk usage
            disk = psutil.disk_usage('/')
            disk_percent = (disk.used / disk.total) * 100
            
            # Network status
            network_stats = psutil.net_io_counters()
            
            # Running applications
            active_apps = await self._get_active_applications()
            
            status = {
                'cpu': round(cpu_percent, 1),
                'memory': round(memory_percent, 1),
                'disk': round(disk_percent, 1),
                'activeApps': active_apps,
                'network': {
                    'bytes_sent': network_stats.bytes_sent,
                    'bytes_recv': network_stats.bytes_recv,
                    'packets_sent': network_stats.packets_sent,
                    'packets_recv': network_stats.packets_recv
                },
                'uptime': self._get_uptime()
            }
            
            # Cache the status
            self.cached_status = status
            self.last_update = current_time
            
            return status
            
        except Exception as e:
            logger.error(f"Error getting system status: {e}")
            return {
                'cpu': 0,
                'memory': 0,
                'disk': 0,
                'activeApps': [],
                'network': {},
                'uptime': 0
            }
    
    async def _get_active_applications(self) -> List[Dict[str, Any]]:
        """Get list of active applications."""
        try:
            active_apps = []
            
            # Get processes with windows (likely GUI applications)
            for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'status']):
                try:
                    proc_info = proc.info
                    
                    # Filter for likely GUI applications
                    if (proc_info['status'] == 'running' and 
                        proc_info['name'] and
                        not proc_info['name'].startswith('System') and
                        proc_info['cpu_percent'] is not None):
                        
                        # Only include processes using significant resources or known applications
                        if (proc_info['cpu_percent'] > 0.1 or 
                            proc_info['memory_percent'] > 0.5 or
                            self._is_known_app(proc_info['name'])):
                            
                            active_apps.append({
                                'name': proc_info['name'],
                                'pid': proc_info['pid'],
                                'status': proc_info['status'],
                                'cpu_percent': round(proc_info['cpu_percent'] or 0, 1),
                                'memory_percent': round(proc_info['memory_percent'] or 0, 1)
                            })
                
                except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                    continue
            
            # Sort by CPU usage (highest first) and limit to top 10
            active_apps.sort(key=lambda x: x['cpu_percent'], reverse=True)
            return active_apps[:10]
            
        except Exception as e:
            logger.error(f"Error getting active applications: {e}")
            return []
    
    def _is_known_app(self, process_name: str) -> bool:
        """Check if process is a known GUI application."""
        known_apps = [
            'chrome.exe', 'firefox.exe', 'edge.exe', 'safari.exe',
            'code.exe', 'notepad.exe', 'notepad++.exe',
            'explorer.exe', 'cmd.exe', 'powershell.exe',
            'discord.exe', 'slack.exe', 'teams.exe',
            'spotify.exe', 'vlc.exe', 'steam.exe',
            'photoshop.exe', 'illustrator.exe',
            'word.exe', 'excel.exe', 'powerpoint.exe',
            'outlook.exe', 'thunderbird.exe'
        ]
        
        return process_name.lower() in [app.lower() for app in known_apps]
    
    def _get_uptime(self) -> float:
        """Get system uptime in seconds."""
        try:
            return time.time() - psutil.boot_time()
        except Exception:
            return 0
    
    def get_timestamp(self) -> str:
        """Get current timestamp in ISO format."""
        return datetime.now().isoformat()
    
    async def get_window_info(self) -> List[Dict[str, Any]]:
        """Get information about open windows."""
        try:
            import pygetwindow as gw
            windows = []
            
            for window in gw.getAllWindows():
                if window.title and window.visible:
                    windows.append({
                        'title': window.title,
                        'x': window.left,
                        'y': window.top,
                        'width': window.width,
                        'height': window.height,
                        'is_minimized': window.isMinimized,
                        'is_maximized': window.isMaximized,
                        'is_active': window.isActive
                    })
            
            return windows
            
        except Exception as e:
            logger.error(f"Error getting window info: {e}")
            return []