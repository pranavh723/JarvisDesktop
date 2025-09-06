"""
Desktop Controller - Handles all PC automation tasks
Implements mouse/keyboard control, window management, OCR, and screenshots
"""

import asyncio
import base64
import io
import time
import logging
from typing import Dict, Any, List, Optional, Tuple
from PIL import Image, ImageGrab
import pytesseract
import pyautogui
import pygetwindow as gw
from pynput import keyboard as pynput_keyboard
from pynput import mouse as pynput_mouse
import cv2
import numpy as np

logger = logging.getLogger(__name__)

class DesktopController:
    """Handles all desktop automation operations."""
    
    def __init__(self):
        self.is_initialized = False
        self.emergency_stopped = False
        self.current_operation = None
        
        # Configure pyautogui
        pyautogui.FAILSAFE = True  # Move mouse to corner to stop
        pyautogui.PAUSE = 0.1      # Small pause between operations
        
        # OCR configuration
        self.tesseract_config = '--oem 3 --psm 6'
        
        # Screenshot cache
        self.last_screenshot = None
        self.last_screenshot_time = 0
        
    async def initialize(self) -> None:
        """Initialize the desktop controller."""
        try:
            # Test basic functionality
            screen_size = pyautogui.size()
            logger.info(f"Desktop controller initialized. Screen size: {screen_size}")
            
            # Check if Tesseract is available
            try:
                pytesseract.get_tesseract_version()
                logger.info("Tesseract OCR is available")
            except Exception as e:
                logger.warning(f"Tesseract OCR not available: {e}")
            
            self.is_initialized = True
            
        except Exception as e:
            logger.error(f"Failed to initialize desktop controller: {e}")
            raise
    
    async def cleanup(self) -> None:
        """Clean up resources."""
        logger.info("Desktop controller cleanup completed")
    
    def get_capabilities(self) -> List[str]:
        """Return list of supported capabilities."""
        capabilities = [
            'mouse_control',
            'keyboard_control', 
            'window_management',
            'screenshot',
            'basic_ocr'
        ]
        
        try:
            pytesseract.get_tesseract_version()
            capabilities.append('advanced_ocr')
        except:
            pass
            
        return capabilities
    
    async def execute_step(self, step: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a single automation step."""
        if self.emergency_stopped:
            return {'success': False, 'message': 'Emergency stop is active'}
        
        tool = step.get('tool', '')
        args = step.get('args', {})
        
        self.current_operation = f"{tool} with args {args}"
        
        try:
            if tool == 'hotkey':
                return await self._execute_hotkey(args)
            elif tool == 'type_text':
                return await self._type_text(args)
            elif tool == 'key':
                return await self._press_key(args)
            elif tool == 'click':
                return await self._click(args)
            elif tool == 'wait':
                return await self._wait(args)
            elif tool == 'launch':
                return await self._launch_app(args)
            elif tool == 'screenshot':
                return await self._take_screenshot_step(args)
            elif tool == 'ocr_click':
                return await self._ocr_click(args)
            elif tool == 'scroll':
                return await self._scroll(args)
            elif tool == 'drag':
                return await self._drag(args)
            else:
                return {'success': False, 'message': f'Unknown tool: {tool}'}
                
        except Exception as e:
            logger.error(f"Error executing step {tool}: {e}")
            return {'success': False, 'message': str(e)}
        finally:
            self.current_operation = None
    
    async def _execute_hotkey(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a keyboard hotkey combination."""
        combo = args.get('combo', [])
        if not combo:
            return {'success': False, 'message': 'No key combination provided'}
        
        try:
            # Convert key names to pyautogui format
            keys = [self._normalize_key_name(key) for key in combo]
            pyautogui.hotkey(*keys)
            
            logger.info(f"Executed hotkey: {'+'.join(combo)}")
            return {
                'success': True, 
                'message': f'Executed hotkey: {"+".join(combo)}',
                'keys': combo
            }
        except Exception as e:
            return {'success': False, 'message': f'Hotkey failed: {str(e)}'}
    
    async def _type_text(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Type text on the keyboard."""
        text = args.get('text', '')
        interval = args.get('interval', 0.05)
        
        if not text:
            return {'success': False, 'message': 'No text provided'}
        
        try:
            pyautogui.write(text, interval=interval)
            logger.info(f"Typed text: {text[:50]}{'...' if len(text) > 50 else ''}")
            return {
                'success': True,
                'message': f'Typed {len(text)} characters',
                'text': text
            }
        except Exception as e:
            return {'success': False, 'message': f'Type text failed: {str(e)}'}
    
    async def _press_key(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Press a single key."""
        key = args.get('key', '')
        if not key:
            return {'success': False, 'message': 'No key provided'}
        
        try:
            normalized_key = self._normalize_key_name(key)
            pyautogui.press(normalized_key)
            logger.info(f"Pressed key: {key}")
            return {
                'success': True,
                'message': f'Pressed key: {key}',
                'key': key
            }
        except Exception as e:
            return {'success': False, 'message': f'Key press failed: {str(e)}'}
    
    async def _click(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Click at specified coordinates."""
        x = args.get('x')
        y = args.get('y')
        button = args.get('button', 'left')
        clicks = args.get('clicks', 1)
        
        if x is None or y is None:
            return {'success': False, 'message': 'No coordinates provided'}
        
        try:
            # Ensure coordinates are within screen bounds
            screen_width, screen_height = pyautogui.size()
            if not (0 <= x <= screen_width and 0 <= y <= screen_height):
                return {'success': False, 'message': 'Coordinates out of screen bounds'}
            
            pyautogui.click(x, y, clicks=clicks, button=button)
            logger.info(f"Clicked at ({x}, {y}) with {button} button")
            return {
                'success': True,
                'message': f'Clicked at ({x}, {y})',
                'coordinates': {'x': x, 'y': y},
                'button': button
            }
        except Exception as e:
            return {'success': False, 'message': f'Click failed: {str(e)}'}
    
    async def _wait(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Wait for specified duration."""
        seconds = args.get('seconds', 1)
        
        try:
            await asyncio.sleep(seconds)
            logger.info(f"Waited {seconds} seconds")
            return {
                'success': True,
                'message': f'Waited {seconds} seconds',
                'duration': seconds
            }
        except Exception as e:
            return {'success': False, 'message': f'Wait failed: {str(e)}'}
    
    async def _launch_app(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Launch an application."""
        app = args.get('app', '')
        
        if not app:
            return {'success': False, 'message': 'No application provided'}
        
        try:
            # Use Windows key + R to open Run dialog
            pyautogui.hotkey('win', 'r')
            await asyncio.sleep(0.5)
            
            # Type the application name
            pyautogui.write(app)
            await asyncio.sleep(0.2)
            
            # Press Enter
            pyautogui.press('enter')
            
            logger.info(f"Launched application: {app}")
            return {
                'success': True,
                'message': f'Launched application: {app}',
                'app': app
            }
        except Exception as e:
            return {'success': False, 'message': f'Launch failed: {str(e)}'}
    
    async def _take_screenshot_step(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Take a screenshot as a step."""
        try:
            screenshot = await self.take_screenshot()
            return {
                'success': True,
                'message': 'Screenshot taken',
                'screenshot': screenshot
            }
        except Exception as e:
            return {'success': False, 'message': f'Screenshot failed: {str(e)}'}
    
    async def _ocr_click(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Find text using OCR and click on it."""
        text = args.get('text', '')
        confidence = args.get('confidence', 0.7)
        
        if not text:
            return {'success': False, 'message': 'No text provided for OCR search'}
        
        try:
            # Take screenshot
            screenshot = ImageGrab.grab()
            
            # Perform OCR to find text
            ocr_data = pytesseract.image_to_data(screenshot, config=self.tesseract_config, output_type=pytesseract.Output.DICT)
            
            # Find the text
            for i, detected_text in enumerate(ocr_data['text']):
                if text.lower() in detected_text.lower() and int(ocr_data['conf'][i]) > confidence * 100:
                    x = ocr_data['left'][i] + ocr_data['width'][i] // 2
                    y = ocr_data['top'][i] + ocr_data['height'][i] // 2
                    
                    # Click on the found text
                    pyautogui.click(x, y)
                    
                    logger.info(f"Found and clicked on text '{text}' at ({x}, {y})")
                    return {
                        'success': True,
                        'message': f'Found and clicked on text: {text}',
                        'text': text,
                        'coordinates': {'x': x, 'y': y},
                        'confidence': ocr_data['conf'][i]
                    }
            
            return {'success': False, 'message': f'Text "{text}" not found on screen'}
            
        except Exception as e:
            return {'success': False, 'message': f'OCR click failed: {str(e)}'}
    
    async def _scroll(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Scroll the mouse wheel."""
        clicks = args.get('clicks', 3)
        direction = args.get('direction', 'up')
        x = args.get('x')
        y = args.get('y')
        
        try:
            scroll_amount = clicks if direction == 'up' else -clicks
            
            if x is not None and y is not None:
                pyautogui.scroll(scroll_amount, x=x, y=y)
            else:
                pyautogui.scroll(scroll_amount)
            
            logger.info(f"Scrolled {direction} {clicks} clicks")
            return {
                'success': True,
                'message': f'Scrolled {direction} {clicks} clicks',
                'direction': direction,
                'clicks': clicks
            }
        except Exception as e:
            return {'success': False, 'message': f'Scroll failed: {str(e)}'}
    
    async def _drag(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Drag from one point to another."""
        start_x = args.get('start_x')
        start_y = args.get('start_y')
        end_x = args.get('end_x')
        end_y = args.get('end_y')
        duration = args.get('duration', 1)
        
        if None in [start_x, start_y, end_x, end_y]:
            return {'success': False, 'message': 'Missing drag coordinates'}
        
        try:
            pyautogui.drag(end_x - start_x, end_y - start_y, duration=duration, button='left')
            logger.info(f"Dragged from ({start_x}, {start_y}) to ({end_x}, {end_y})")
            return {
                'success': True,
                'message': f'Dragged from ({start_x}, {start_y}) to ({end_x}, {end_y})',
                'start': {'x': start_x, 'y': start_y},
                'end': {'x': end_x, 'y': end_y}
            }
        except Exception as e:
            return {'success': False, 'message': f'Drag failed: {str(e)}'}
    
    async def take_screenshot(self) -> str:
        """Take a screenshot and return it as base64 string."""
        try:
            # Use cache if screenshot was taken recently (within 1 second)
            current_time = time.time()
            if (self.last_screenshot and 
                current_time - self.last_screenshot_time < 1.0):
                return self.last_screenshot
            
            # Take new screenshot
            screenshot = ImageGrab.grab()
            
            # Convert to base64
            buffer = io.BytesIO()
            screenshot.save(buffer, format='PNG')
            screenshot_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            
            # Cache the screenshot
            self.last_screenshot = screenshot_base64
            self.last_screenshot_time = current_time
            
            logger.debug("Screenshot taken and encoded")
            return screenshot_base64
            
        except Exception as e:
            logger.error(f"Failed to take screenshot: {e}")
            return ""
    
    async def emergency_stop(self) -> None:
        """Emergency stop all operations."""
        logger.warning("EMERGENCY STOP ACTIVATED")
        self.emergency_stopped = True
        
        # Stop any current mouse/keyboard operations
        try:
            pyautogui.FAILSAFE = True
            # Move mouse to fail-safe corner to trigger stop
            pyautogui.moveTo(0, 0)
        except:
            pass
    
    def _normalize_key_name(self, key: str) -> str:
        """Normalize key names for pyautogui."""
        key_mapping = {
            'ctrl': 'ctrl',
            'control': 'ctrl', 
            'alt': 'alt',
            'shift': 'shift',
            'win': 'win',
            'windows': 'win',
            'cmd': 'cmd',
            'command': 'cmd',
            'enter': 'enter',
            'return': 'enter',
            'space': 'space',
            'tab': 'tab',
            'esc': 'esc',
            'escape': 'esc',
            'backspace': 'backspace',
            'delete': 'delete',
            'home': 'home',
            'end': 'end',
            'pageup': 'pageup',
            'pagedown': 'pagedown',
            'up': 'up',
            'down': 'down',
            'left': 'left',
            'right': 'right'
        }
        
        return key_mapping.get(key.lower(), key.lower())