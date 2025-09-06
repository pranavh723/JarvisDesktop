import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage.js";
import { voiceProcessor } from "./services/voice.js";
import { desktopController } from "./services/desktop.js";
import { generateActionPlan } from "./services/openai.js";
import { insertVoiceCommandSchema, insertActionPlanSchema, insertActionLogSchema } from "@shared/schema.js";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws' 
  });

  // Store active WebSocket connections
  const connections = new Set<WebSocket>();

  wss.on('connection', (ws) => {
    connections.add(ws);
    console.log('Client connected to WebSocket');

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
      connections.delete(ws);
      console.log('Client disconnected from WebSocket');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      connections.delete(ws);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to Jarvis backend'
    }));
  });

  // Broadcast to all connected clients
  function broadcast(message: any) {
    const messageStr = JSON.stringify(message);
    connections.forEach(ws => {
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

            broadcast({
              type: 'action_plan_created',
              data: {
                planId: plan.id,
                goal: actionPlan.goal,
                steps: actionPlan.steps,
                requiresConfirmation: actionPlan.safety.requiresConfirmation,
              }
            });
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

          broadcast({
            type: 'plan_execution_started',
            data: { planId: message.planId }
          });

          // Execute the plan
          const results = await desktopController.executeActionPlan(plan.steps as any[]);
          
          // Log each step result
          for (let index = 0; index < results.length; index++) {
            const result = results[index];
            await storage.createActionLog({
              planId: message.planId,
              stepIndex: index,
              action: (plan.steps as any[])[index]?.tool || 'unknown',
              status: result.success ? 'success' : 'failed',
              details: result,
            });

            broadcast({
              type: 'step_completed',
              data: {
                planId: message.planId,
                stepIndex: index,
                result,
              }
            });
          }

          // Update plan completion status
          const allSuccessful = results.every(r => r.success);
          await storage.updateActionPlan(message.planId, {
            status: allSuccessful ? 'completed' : 'failed',
            completedAt: new Date(),
          });

          broadcast({
            type: 'plan_execution_completed',
            data: {
              planId: message.planId,
              success: allSuccessful,
              results,
            }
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

          ws.send(JSON.stringify({
            type: 'text_command_processed',
            data: {
              planId: plan.id,
              goal: actionPlan.goal,
              steps: actionPlan.steps,
              requiresConfirmation: actionPlan.safety.requiresConfirmation,
            }
          }));
        } catch (error) {
          ws.send(JSON.stringify({
            type: 'error',
            message: `Text command processing failed: ${(error as Error).message}`
          }));
        }
        break;

      case 'emergency_stop':
        broadcast({
          type: 'emergency_stop',
          message: 'All operations halted by user'
        });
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
      res.json(plans);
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

      broadcast({
        type: 'system_status_update',
        data: status
      });
    } catch (error) {
      console.error('Failed to update system status:', error);
    }
  }, 3000);

  return httpServer;
}
