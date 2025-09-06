/**
 * Agent Manager - Manages connections and communication with Local PC Agents
 */

import { WebSocket } from 'ws';
import { EventEmitter } from 'events';

export interface LocalAgent {
  id: string;
  websocket: WebSocket;
  capabilities: string[];
  systemInfo: any;
  lastHeartbeat: number;
  status: 'connected' | 'disconnected' | 'error';
}

export interface ActionPlan {
  id: string;
  title: string;
  description: string;
  steps: ActionStep[];
  agentId?: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
}

export interface ActionStep {
  tool: string;
  args: Record<string, any>;
  description: string;
}

export class AgentManager extends EventEmitter {
  private agents: Map<string, LocalAgent> = new Map();
  private actionPlans: Map<string, ActionPlan> = new Map();
  private heartbeatInterval: NodeJS.Timeout;

  constructor() {
    super();
    
    // Start heartbeat monitoring
    this.heartbeatInterval = setInterval(() => {
      this.checkHeartbeats();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Register a new Local PC Agent
   */
  registerAgent(websocket: WebSocket, connectionData: any): void {
    const agent: LocalAgent = {
      id: connectionData.agent_id || `agent-${Date.now()}`,
      websocket,
      capabilities: connectionData.capabilities || [],
      systemInfo: connectionData.system_info || {},
      lastHeartbeat: Date.now(),
      status: 'connected'
    };

    this.agents.set(agent.id, agent);
    
    console.log(`[AgentManager] Agent ${agent.id} connected with capabilities:`, agent.capabilities);
    
    // Setup WebSocket event handlers
    websocket.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleAgentMessage(agent.id, message);
      } catch (error) {
        console.error('[AgentManager] Error parsing agent message:', error);
      }
    });

    websocket.on('close', () => {
      this.disconnectAgent(agent.id);
    });

    websocket.on('error', (error) => {
      console.error(`[AgentManager] Agent ${agent.id} WebSocket error:`, error);
      agent.status = 'error';
    });

    // Emit agent connected event
    this.emit('agentConnected', agent);
  }

  /**
   * Disconnect an agent
   */
  disconnectAgent(agentId: string): void {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.status = 'disconnected';
      this.agents.delete(agentId);
      console.log(`[AgentManager] Agent ${agentId} disconnected`);
      this.emit('agentDisconnected', agentId);
    }
  }

  /**
   * Handle messages from Local PC Agents
   */
  private handleAgentMessage(agentId: string, message: any): void {
    const agent = this.agents.get(agentId);
    if (!agent) return;

    agent.lastHeartbeat = Date.now();

    switch (message.type) {
      case 'pong':
        // Heartbeat response
        break;

      case 'plan_execution_started':
        this.updateActionPlanStatus(message.plan_id, 'executing');
        this.emit('planExecutionStarted', message);
        break;

      case 'step_completed':
        this.emit('stepCompleted', message);
        break;

      case 'step_error':
        this.emit('stepError', message);
        break;

      case 'plan_execution_completed':
        this.updateActionPlanStatus(message.plan_id, 'completed');
        this.emit('planExecutionCompleted', message);
        break;

      case 'screenshot_taken':
        this.emit('screenshotTaken', { agentId, ...message });
        break;

      case 'system_status':
        agent.systemInfo = { ...agent.systemInfo, ...message.status };
        this.emit('systemStatusUpdate', { agentId, status: message.status });
        break;

      case 'periodic_status_update':
        agent.systemInfo = { ...agent.systemInfo, ...message.status };
        this.emit('periodicStatusUpdate', { agentId, status: message.status });
        break;

      case 'emergency_stopped':
        this.emit('emergencyStopped', { agentId, message: message.message });
        break;

      case 'error':
        console.error(`[AgentManager] Agent ${agentId} error:`, message.error);
        this.emit('agentError', { agentId, error: message.error });
        break;

      default:
        console.warn(`[AgentManager] Unknown message type from agent ${agentId}:`, message.type);
    }
  }

  /**
   * Send message to a specific agent
   */
  sendToAgent(agentId: string, message: any): boolean {
    const agent = this.agents.get(agentId);
    if (!agent || agent.websocket.readyState !== WebSocket.OPEN) {
      return false;
    }

    try {
      agent.websocket.send(JSON.stringify(message));
      return true;
    } catch (error) {
      console.error(`[AgentManager] Error sending message to agent ${agentId}:`, error);
      return false;
    }
  }

  /**
   * Broadcast message to all connected agents
   */
  broadcastToAgents(message: any): number {
    let sent = 0;
    for (const [agentId] of Array.from(this.agents.keys())) {
      if (this.sendToAgent(agentId, message)) {
        sent++;
      }
    }
    return sent;
  }

  /**
   * Execute an action plan on an agent
   */
  executeActionPlan(plan: ActionPlan, targetAgentId?: string): boolean {
    // Store the action plan
    this.actionPlans.set(plan.id, plan);

    // Find target agent
    let targetAgent: LocalAgent | undefined;
    
    if (targetAgentId) {
      targetAgent = this.agents.get(targetAgentId);
    } else {
      // Use the first available agent
      for (const agent of Array.from(this.agents.values())) {
        if (agent.status === 'connected') {
          targetAgent = agent;
          break;
        }
      }
    }

    if (!targetAgent) {
      console.error('[AgentManager] No available agent to execute action plan');
      return false;
    }

    // Update plan with agent assignment
    plan.agentId = targetAgent.id;
    plan.status = 'pending';
    
    // Send execution command to agent
    const success = this.sendToAgent(targetAgent.id, {
      type: 'execute_action_plan',
      plan: plan
    });

    if (success) {
      console.log(`[AgentManager] Action plan ${plan.id} sent to agent ${targetAgent.id}`);
    }

    return success;
  }

  /**
   * Request screenshot from agent
   */
  requestScreenshot(agentId?: string): boolean {
    if (agentId) {
      return this.sendToAgent(agentId, { type: 'take_screenshot' });
    } else {
      return this.broadcastToAgents({ type: 'take_screenshot' }) > 0;
    }
  }

  /**
   * Emergency stop all agents
   */
  emergencyStopAll(): void {
    this.broadcastToAgents({ type: 'emergency_stop' });
    console.log('[AgentManager] Emergency stop sent to all agents');
  }

  /**
   * Check agent heartbeats and disconnect stale agents
   */
  private checkHeartbeats(): void {
    const now = Date.now();
    const staleTimeout = 60000; // 60 seconds

    for (const [agentId, agent] of Array.from(this.agents.entries())) {
      if (now - agent.lastHeartbeat > staleTimeout) {
        console.log(`[AgentManager] Agent ${agentId} heartbeat timeout, disconnecting`);
        this.disconnectAgent(agentId);
      } else {
        // Send ping to keep connection alive
        this.sendToAgent(agentId, { type: 'ping' });
      }
    }
  }

  /**
   * Update action plan status
   */
  private updateActionPlanStatus(planId: string, status: ActionPlan['status']): void {
    const plan = this.actionPlans.get(planId);
    if (plan) {
      plan.status = status;
      if (status === 'completed' || status === 'failed') {
        plan.completedAt = new Date().toISOString();
      }
    }
  }

  /**
   * Get all connected agents
   */
  getConnectedAgents(): LocalAgent[] {
    return Array.from(this.agents.values()).filter(agent => agent.status === 'connected');
  }

  /**
   * Get agent by ID
   */
  getAgent(agentId: string): LocalAgent | undefined {
    return this.agents.get(agentId);
  }

  /**
   * Get all action plans
   */
  getActionPlans(): ActionPlan[] {
    return Array.from(this.actionPlans.values());
  }

  /**
   * Get active action plans
   */
  getActiveActionPlans(): ActionPlan[] {
    return Array.from(this.actionPlans.values()).filter(
      plan => plan.status === 'pending' || plan.status === 'executing'
    );
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    clearInterval(this.heartbeatInterval);
    
    // Close all agent connections
    for (const agent of Array.from(this.agents.values())) {
      if (agent.websocket.readyState === WebSocket.OPEN) {
        agent.websocket.close();
      }
    }
    
    this.agents.clear();
    this.actionPlans.clear();
  }
}

// Global agent manager instance
export const agentManager = new AgentManager();