import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage.js";
import { voiceProcessor } from "./services/voice.js";
import { desktopController } from "./services/desktop.js";
import { generateActionPlan } from "./services/openai.js";
import { agentManager } from "./services/agent-manager.js";
import { insertVoiceCommandSchema, insertActionPlanSchema, insertActionLogSchema } from "@shared/schema.js";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  // Store active WebSocket connections (dashboard clients)
  const dashboardConnections = new Set<WebSocket>();

  // Setup agent manager event listeners
  agentManager.on('planExecutionStarted', (data) => {
    broadcastToDashboard({
      type: 'plan_execution_started',
      data
    });
  });

  agentManager.on('stepCompleted', (data) => {
    broadcastToDashboard({
      type: 'step_completed',
      data
    });
  });

  agentManager.on('stepError', (data) => {
    broadcastToDashboard({
      type: 'step_error',
      data
    });
  });

  agentManager.on('planExecutionCompleted', (data) => {
    broadcastToDashboard({
      type: 'plan_execution_completed',
      data
    });
  });

  agentManager.on('screenshotTaken', (data) => {
    broadcastToDashboard({
      type: 'screenshot_taken',
      data
    });
  });

  agentManager.on('agentConnected', (agent) => {
    broadcastToDashboard({
      type: 'agent_connected',
      data: {
        id: agent.id,
        capabilities: agent.capabilities,
        systemInfo: agent.systemInfo
      }
    });
  });

  agentManager.on('agentDisconnected', (agentId) => {
    broadcastToDashboard({
      type: 'agent_disconnected',
      data: { agentId }
    });
  });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const clientType = url.searchParams.get('type') || 'dashboard';
    
    if (clientType === 'agent') {
      // Handle Local PC Agent connection
      console.log('Local PC Agent attempting to connect');
      
      // Wait for agent identification message
      ws.once('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          if (message.type === 'agent_connected') {
            agentManager.registerAgent(ws, message);
          } else {
            ws.close(1000, 'Invalid agent identification');
          }
        } catch (error) {
          ws.close(1000, 'Invalid message format');
        }
      });
      
      return; // Don't add to dashboard connections
    }
    
    // Handle dashboard client connection
    dashboardConnections.add(ws);
    console.log('Dashboard client connected to WebSocket');

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleWebSocketMessage(ws, message);
      } catch (error) {
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    ws.on('close', () => {
      dashboardConnections.delete(ws);
      console.log('Dashboard client disconnected from WebSocket');
    });

    ws.on('error', (error) => {
      console.error('Dashboard WebSocket error:', error);
      dashboardConnections.delete(ws);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to Jarvis backend'
    }));
  });

  // Broadcast to all connected dashboard clients
  function broadcastToDashboard(message: any) {
    const messageStr = JSON.stringify(message);
    dashboardConnections.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  async function handleWebSocketMessage(ws: WebSocket, message: any) {
    switch (message.type) {
      case 'voice_data':
        try {
          const audioBuffer = Buffer.from(message.data, 'base64');
          const result = await voiceProcessor.processVoiceCommand(audioBuffer);
          
          // Store voice command in database
          const voiceCommand = await storage.createVoiceCommand({
            sessionId: message.sessionId,
            transcription: result.transcription,
            confidence: result.confidence,
            aiResponse: result.aiResponse,
          });

          ws.send(JSON.stringify({
            type: 'voice_processed',
            data: {
              commandId: voiceCommand.id,
              transcription: result.transcription,
              confidence: result.confidence,
              aiResponse: result.aiResponse,
              shouldExecute: result.shouldExecute,
            }
          }));

          // If should execute, generate action plan
          if (result.shouldExecute) {
            const actionPlan = await generateActionPlan(result.transcription);
            
            const plan = await storage.createActionPlan({
              commandId: voiceCommand.id,
              goal: actionPlan.goal,
              steps: actionPlan.steps,
              status: 'pending',
            });

            // Create action plan for agent manager
            const agentActionPlan = {
              id: plan.id.toString(),
              title: actionPlan.goal,
              description: result.transcription,
              steps: actionPlan.steps,
              status: 'pending' as const,
              createdAt: new Date().toISOString()
            };

            broadcastToDashboard({
              type: 'action_plan_created',
              data: {
                planId: plan.id,
                goal: actionPlan.goal,
                steps: actionPlan.steps,
                requiresConfirmation: actionPlan.safety.requiresConfirmation,
              }
            });

            // Auto-execute if not requiring confirmation
            if (!actionPlan.safety.requiresConfirmation) {
              agentManager.executeActionPlan(agentActionPlan);
            }
          }
        } catch (error) {
          ws.send(JSON.stringify({
            type: 'error',
            message: `Voice processing failed: ${(error as Error).message}`
          }));
        }
        break;

      case 'execute_plan':
        try {
          const plan = await storage.getActionPlan(message.planId);
          if (!plan) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Action plan not found'
            }));
            return;
          }

          // Update plan status to executing
          await storage.updateActionPlan(message.planId, { status: 'executing' });

          // Create action plan for agent manager
          const agentActionPlan = {
            id: plan.id.toString(),
            title: plan.goal,
            description: plan.goal,
            steps: plan.steps as any[],
            status: 'pending' as const,
            createdAt: new Date().toISOString()
          };

          // Execute via agent manager
          const success = agentManager.executeActionPlan(agentActionPlan);
          
          if (!success) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'No Local PC Agent available to execute plan'
            }));
            return;
          }

          broadcastToDashboard({
            type: 'plan_execution_started',
            data: { planId: message.planId }
          });

        } catch (error) {
          ws.send(JSON.stringify({
            type: 'error',
            message: `Plan execution failed: ${(error as Error).message}`
          }));
        }
        break;

      case 'text_command':
        try {
          const actionPlan = await generateActionPlan(message.command);
          
          const plan = await storage.createActionPlan({
            goal: actionPlan.goal,
            steps: actionPlan.steps,
            status: 'pending',
          });

          // Create action plan for agent manager
          const agentActionPlan = {
            id: plan.id.toString(),
            title: actionPlan.goal,
            description: message.command,
            steps: actionPlan.steps,
            status: 'pending' as const,
            createdAt: new Date().toISOString()
          };

          ws.send(JSON.stringify({
            type: 'text_command_processed',
            data: {
              planId: plan.id,
              goal: actionPlan.goal,
              steps: actionPlan.steps,
              requiresConfirmation: actionPlan.safety.requiresConfirmation,
            }
          }));

          // Auto-execute if not requiring confirmation
          if (!actionPlan.safety.requiresConfirmation) {
            agentManager.executeActionPlan(agentActionPlan);
          }
        } catch (error) {
          ws.send(JSON.stringify({
            type: 'error',
            message: `Text command processing failed: ${(error as Error).message}`
          }));
        }
        break;

      case 'emergency_stop':
        // Stop all agents
        agentManager.emergencyStopAll();
        
        broadcastToDashboard({
          type: 'emergency_stop',
          message: 'All operations halted by user'
        });
        break;

      case 'request_screenshot':
        agentManager.requestScreenshot(message.agentId);
        break;

      case 'get_agents':
        const agents = agentManager.getConnectedAgents();
        ws.send(JSON.stringify({
          type: 'agents_list',
          data: agents.map(agent => ({
            id: agent.id,
            capabilities: agent.capabilities,
            status: agent.status,
            systemInfo: agent.systemInfo
          }))
        }));
        break;

      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Unknown message type'
        }));
    }
  }

  // REST API endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  app.get('/api/system-status', async (req, res) => {
    try {
      const status = await desktopController.getSystemStatus();
      await storage.updateSystemStatus({
        cpuUsage: status.cpu,
        memoryUsage: status.memory,
        activeApps: status.activeApps,
      });
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/recent-logs', async (req, res) => {
    try {
      const logs = await storage.getRecentLogs(50);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/active-plans', async (req, res) => {
    try {
      const plans = await storage.getActiveActionPlans();
      const agentPlans = agentManager.getActiveActionPlans();
      
      // Merge database plans with agent manager plans
      const combinedPlans = [...plans, ...agentPlans.map(plan => ({
        id: parseInt(plan.id),
        goal: plan.title,
        status: plan.status,
        createdAt: new Date(plan.createdAt),
        steps: plan.steps
      }))];
      
      res.json(combinedPlans);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.get('/api/agents', async (req, res) => {
    try {
      const agents = agentManager.getConnectedAgents();
      res.json(agents.map(agent => ({
        id: agent.id,
        capabilities: agent.capabilities,
        status: agent.status,
        systemInfo: agent.systemInfo,
        lastHeartbeat: new Date(agent.lastHeartbeat).toISOString()
      })));
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/execute-plan/:planId', async (req, res) => {
    try {
      const planId = req.params.planId;
      const plan = await storage.getActionPlan(parseInt(planId));
      
      if (!plan) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const agentActionPlan = {
        id: plan.id.toString(),
        title: plan.goal,
        description: plan.goal,
        steps: plan.steps as any[],
        status: 'pending' as const,
        createdAt: new Date().toISOString()
      };

      const success = agentManager.executeActionPlan(agentActionPlan, req.body.agentId);
      
      if (success) {
        await storage.updateActionPlan(parseInt(planId), { status: 'executing' });
        res.json({ success: true, message: 'Plan execution started' });
      } else {
        res.status(400).json({ error: 'No available agent or execution failed' });
      }
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  app.post('/api/emergency-stop', async (req, res) => {
    try {
      agentManager.emergencyStopAll();
      res.json({ success: true, message: 'Emergency stop sent to all agents' });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Add API endpoint for voice commands
  app.get('/api/voice-commands', async (req, res) => {
    try {
      const commands = await storage.getRecentVoiceCommands(20);
      res.json(commands);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Periodic system status updates
  setInterval(async () => {
    try {
      const status = await desktopController.getSystemStatus();
      await storage.updateSystemStatus({
        cpuUsage: status.cpu,
        memoryUsage: status.memory,
        activeApps: status.activeApps,
      });

      broadcastToDashboard({
        type: 'system_status_update',
        data: status
      });
    } catch (error) {
      console.error('Failed to update system status:', error);
    }
  }, 3000);

  return httpServer;
}