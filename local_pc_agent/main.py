#!/usr/bin/env python3
"""
Jarvis Local PC Agent - Desktop Controller
This application runs on the user's PC and connects to the Jarvis Web Dashboard
to execute desktop automation commands.
"""

import asyncio
import json
import logging
import sys
import signal
from pathlib import Path
from typing import Dict, Any, Optional
import websockets
from websockets.exceptions import ConnectionClosed, InvalidURI

from desktop_controller import DesktopController
from system_monitor import SystemMonitor
from config import Config

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('jarvis_agent.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class JarvisLocalAgent:
    """Main Local PC Agent that connects to the web dashboard and executes commands."""
    
    def __init__(self):
        self.config = Config()
        self.desktop_controller = DesktopController()
        self.system_monitor = SystemMonitor()
        self.websocket = None
        self.running = False
        self.reconnect_attempts = 0
        self.max_reconnect_attempts = 10
        
    async def connect_to_dashboard(self) -> bool:
        """Connect to the Jarvis Web Dashboard via WebSocket."""
        try:
            dashboard_url = self.config.get_dashboard_url()
            logger.info(f"Connecting to Jarvis Dashboard at {dashboard_url}")
            
            self.websocket = await websockets.connect(
                dashboard_url,
                ping_interval=30,
                ping_timeout=10,
                close_timeout=10
            )
            
            # Send initial connection message
            await self.send_message({
                'type': 'agent_connected',
                'agent_id': self.config.agent_id,
                'capabilities': self.desktop_controller.get_capabilities(),
                'system_info': await self.system_monitor.get_system_info()
            })
            
            logger.info("Successfully connected to Jarvis Dashboard")
            self.reconnect_attempts = 0
            return True
            
        except Exception as e:
            logger.error(f"Failed to connect to dashboard: {e}")
            return False
    
    async def send_message(self, message: Dict[str, Any]) -> None:
        """Send a message to the web dashboard."""
        if self.websocket and not self.websocket.closed:
            try:
                await self.websocket.send(json.dumps(message))
            except Exception as e:
                logger.error(f"Failed to send message: {e}")
    
    async def handle_message(self, message: Dict[str, Any]) -> None:
        """Handle incoming messages from the web dashboard."""
        message_type = message.get('type')
        
        try:
            if message_type == 'execute_action_plan':
                await self.execute_action_plan(message.get('plan', {}))
            
            elif message_type == 'take_screenshot':
                screenshot = await self.desktop_controller.take_screenshot()
                await self.send_message({
                    'type': 'screenshot_taken',
                    'screenshot': screenshot,
                    'timestamp': self.system_monitor.get_timestamp()
                })
            
            elif message_type == 'get_system_status':
                status = await self.system_monitor.get_system_status()
                await self.send_message({
                    'type': 'system_status',
                    'status': status
                })
            
            elif message_type == 'emergency_stop':
                logger.warning("Emergency stop received from dashboard")
                await self.desktop_controller.emergency_stop()
                await self.send_message({
                    'type': 'emergency_stopped',
                    'message': 'All operations halted'
                })
            
            elif message_type == 'ping':
                await self.send_message({'type': 'pong'})
            
            else:
                logger.warning(f"Unknown message type: {message_type}")
                
        except Exception as e:
            logger.error(f"Error handling message {message_type}: {e}")
            await self.send_message({
                'type': 'error',
                'error': str(e),
                'message_type': message_type
            })
    
    async def execute_action_plan(self, plan: Dict[str, Any]) -> None:
        """Execute an action plan received from the dashboard."""
        plan_id = plan.get('id', 'unknown')
        steps = plan.get('steps', [])
        
        logger.info(f"Executing action plan {plan_id} with {len(steps)} steps")
        
        await self.send_message({
            'type': 'plan_execution_started',
            'plan_id': plan_id
        })
        
        for step_index, step in enumerate(steps):
            try:
                # Execute the step
                result = await self.desktop_controller.execute_step(step)
                
                # Send step completion update
                await self.send_message({
                    'type': 'step_completed',
                    'plan_id': plan_id,
                    'step_index': step_index,
                    'result': result
                })
                
                # Take screenshot after each step for monitoring
                if step_index % 3 == 0:  # Every 3rd step
                    screenshot = await self.desktop_controller.take_screenshot()
                    await self.send_message({
                        'type': 'step_screenshot',
                        'plan_id': plan_id,
                        'step_index': step_index,
                        'screenshot': screenshot
                    })
                
                if not result.get('success', False):
                    logger.error(f"Step {step_index} failed: {result.get('message', 'Unknown error')}")
                    break
                    
            except Exception as e:
                logger.error(f"Error executing step {step_index}: {e}")
                await self.send_message({
                    'type': 'step_error',
                    'plan_id': plan_id,
                    'step_index': step_index,
                    'error': str(e)
                })
                break
        
        await self.send_message({
            'type': 'plan_execution_completed',
            'plan_id': plan_id
        })
    
    async def listen_for_messages(self) -> None:
        """Listen for messages from the web dashboard."""
        try:
            async for message_data in self.websocket:
                try:
                    message = json.loads(message_data)
                    await self.handle_message(message)
                except json.JSONDecodeError as e:
                    logger.error(f"Invalid JSON received: {e}")
                except Exception as e:
                    logger.error(f"Error processing message: {e}")
                    
        except ConnectionClosed:
            logger.warning("WebSocket connection closed")
        except Exception as e:
            logger.error(f"Error listening for messages: {e}")
    
    async def send_periodic_updates(self) -> None:
        """Send periodic system status updates to the dashboard."""
        while self.running:
            try:
                if self.websocket and not self.websocket.closed:
                    status = await self.system_monitor.get_system_status()
                    await self.send_message({
                        'type': 'periodic_status_update',
                        'status': status,
                        'timestamp': self.system_monitor.get_timestamp()
                    })
                
                await asyncio.sleep(5)  # Send updates every 5 seconds
                
            except Exception as e:
                logger.error(f"Error sending periodic update: {e}")
                await asyncio.sleep(5)
    
    async def reconnect_loop(self) -> None:
        """Handle reconnection logic."""
        while self.running and self.reconnect_attempts < self.max_reconnect_attempts:
            if not self.websocket or self.websocket.closed:
                logger.info(f"Attempting to reconnect... (attempt {self.reconnect_attempts + 1})")
                
                if await self.connect_to_dashboard():
                    # Start listening for messages
                    listen_task = asyncio.create_task(self.listen_for_messages())
                    
                    # Wait for the connection to close
                    await listen_task
                
                self.reconnect_attempts += 1
                if self.reconnect_attempts < self.max_reconnect_attempts:
                    wait_time = min(2 ** self.reconnect_attempts, 60)  # Exponential backoff, max 60s
                    logger.info(f"Waiting {wait_time} seconds before reconnecting...")
                    await asyncio.sleep(wait_time)
            else:
                await asyncio.sleep(1)
        
        if self.reconnect_attempts >= self.max_reconnect_attempts:
            logger.error("Max reconnection attempts reached. Shutting down.")
            self.running = False
    
    async def start(self) -> None:
        """Start the Local PC Agent."""
        logger.info("Starting Jarvis Local PC Agent...")
        self.running = True
        
        # Initialize desktop controller
        await self.desktop_controller.initialize()
        
        # Start tasks
        tasks = [
            asyncio.create_task(self.reconnect_loop()),
            asyncio.create_task(self.send_periodic_updates())
        ]
        
        try:
            await asyncio.gather(*tasks)
        except KeyboardInterrupt:
            logger.info("Shutdown signal received")
        finally:
            await self.stop()
    
    async def stop(self) -> None:
        """Stop the Local PC Agent."""
        logger.info("Stopping Jarvis Local PC Agent...")
        self.running = False
        
        if self.websocket and not self.websocket.closed:
            await self.websocket.close()
        
        await self.desktop_controller.cleanup()

def signal_handler(signum, frame):
    """Handle shutdown signals."""
    logger.info(f"Received signal {signum}, shutting down...")
    sys.exit(0)

async def main():
    """Main entry point."""
    # Setup signal handlers
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Create and start the agent
    agent = JarvisLocalAgent()
    
    try:
        await agent.start()
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())