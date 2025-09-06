import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VoiceInterface from "@/components/voice-interface";
import ActionMonitor from "@/components/action-monitor";
import ScreenCapture from "@/components/screen-capture";
import SafetyModal from "@/components/safety-modal";
import { useWebSocket } from "@/hooks/use-websocket";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { 
  Mic, MicOff, Keyboard, Play, Camera, Eye, Terminal, 
  Home, History, Settings, Shield, Bot, AlertTriangle,
  Chrome, Code, Terminal as TerminalIcon
} from "lucide-react";

interface SystemStatus {
  cpu: number;
  memory: number;
  activeApps: Array<{
    name: string;
    pid: number;
    status: string;
  }>;
}

interface ActionPlan {
  id: string;
  goal: string;
  steps: Array<{
    tool: string;
    args: Record<string, any>;
    why: string;
  }>;
  status: string;
  currentStep: number;
}

export default function Dashboard() {
  const [voiceActive, setVoiceActive] = useState(false);
  const [textCommand, setTextCommand] = useState("");
  const [currentPlan, setCurrentPlan] = useState<ActionPlan | null>(null);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [pendingPlan, setPendingPlan] = useState<ActionPlan | null>(null);
  const [sessionStats, setSessionStats] = useState({
    commandsExecuted: 0,
    successRate: 100,
    sessionTime: "0h 0m"
  });

  const { isConnected, sendMessage, lastMessage } = useWebSocket();

  const { data: systemStatus } = useQuery<SystemStatus>({
    queryKey: ['/api/system-status'],
    refetchInterval: 3000,
  });

  const { data: recentLogs } = useQuery({
    queryKey: ['/api/recent-logs'],
    refetchInterval: 5000,
  });

  const { data: activePlans } = useQuery({
    queryKey: ['/api/active-plans'],
    refetchInterval: 2000,
  });

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      const message = JSON.parse(lastMessage);
      
      switch (message.type) {
        case 'action_plan_created':
        case 'text_command_processed':
          if (message.data.requiresConfirmation) {
            setPendingPlan(message.data);
            setShowSafetyModal(true);
          } else {
            setCurrentPlan(message.data);
            sendMessage({
              type: 'execute_plan',
              planId: message.data.planId
            });
          }
          break;
          
        case 'plan_execution_started':
          if (currentPlan) {
            setCurrentPlan(prev => prev ? { ...prev, status: 'executing' } : null);
          }
          break;
          
        case 'step_completed':
          if (currentPlan && message.data.planId === currentPlan.id) {
            setCurrentPlan(prev => prev ? {
              ...prev,
              currentStep: message.data.stepIndex + 1
            } : null);
          }
          break;
          
        case 'plan_execution_completed':
          if (message.data.success) {
            setSessionStats(prev => ({
              ...prev,
              commandsExecuted: prev.commandsExecuted + 1
            }));
          }
          setTimeout(() => setCurrentPlan(null), 2000);
          break;
      }
    }
  }, [lastMessage, currentPlan, sendMessage]);

  const handleVoiceToggle = () => {
    setVoiceActive(!voiceActive);
  };

  const handleTextCommand = () => {
    if (textCommand.trim()) {
      sendMessage({
        type: 'text_command',
        command: textCommand
      });
      setTextCommand("");
    }
  };

  const handleEmergencyStop = () => {
    sendMessage({ type: 'emergency_stop' });
    setCurrentPlan(null);
    setShowSafetyModal(false);
  };

  const handleSafetyConfirm = () => {
    if (pendingPlan) {
      setCurrentPlan(pendingPlan);
      sendMessage({
        type: 'execute_plan',
        planId: pendingPlan.id
      });
      setPendingPlan(null);
    }
    setShowSafetyModal(false);
  };

  const handleSafetyCancel = () => {
    setPendingPlan(null);
    setShowSafetyModal(false);
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-80 bg-card border-r border-border flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Bot className="text-primary-foreground" size={20} />
            </div>
            <div>
              <h1 className="font-bold text-xl">Jarvis-on-PC</h1>
              <p className="text-muted-foreground text-sm">AI Desktop Assistant</p>
            </div>
          </div>
          
          {/* Connection Status */}
          <div className="flex items-center gap-2 p-3 bg-secondary rounded-lg">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm font-medium">
              {isConnected ? 'Connected to Local Runner' : 'Disconnected'}
            </span>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="p-6 flex-1">
          <div className="space-y-3">
            <Link href="/">
              <button className="w-full flex items-center gap-3 p-3 rounded-lg bg-primary text-primary-foreground" data-testid="nav-dashboard">
                <Home size={16} />
                <span className="font-medium">Dashboard</span>
              </button>
            </Link>
            <Link href="/history">
              <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors" data-testid="nav-history">
                <History size={16} />
                <span className="font-medium">Action History</span>
              </button>
            </Link>
            <Link href="/settings">
              <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors" data-testid="nav-settings">
                <Settings size={16} />
                <span className="font-medium">Settings</span>
              </button>
            </Link>
            <Link href="/safety">
              <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-secondary transition-colors" data-testid="nav-safety">
                <Shield size={16} />
                <span className="font-medium">Safety & Permissions</span>
              </button>
            </Link>
          </div>
          
          {/* Quick Stats */}
          <Card className="mt-8">
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3">Session Stats</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Commands executed</span>
                  <span className="font-mono" data-testid="stat-commands">{sessionStats.commandsExecuted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Success rate</span>
                  <span className="font-mono text-green-400" data-testid="stat-success-rate">{sessionStats.successRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Session time</span>
                  <span className="font-mono" data-testid="stat-session-time">{sessionStats.sessionTime}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </nav>
        
        {/* System Resource Monitor */}
        <div className="p-6 border-t border-border">
          <h3 className="font-semibold mb-3">System Resources</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-muted-foreground">CPU</span>
                <span className="text-sm font-mono" data-testid="resource-cpu">{systemStatus?.cpu || 0}%</span>
              </div>
              <Progress value={systemStatus?.cpu || 0} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-muted-foreground">Memory</span>
                <span className="text-sm font-mono" data-testid="resource-memory">{systemStatus?.memory || 0}%</span>
              </div>
              <Progress value={systemStatus?.memory || 0} className="h-2" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 border-b border-border bg-card px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="font-semibold text-lg">Control Center</h2>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm text-muted-foreground" data-testid="status-current-activity">
                {currentPlan ? `Executing: ${currentPlan.goal}` : 'Ready for commands'}
              </span>
            </div>
          </div>
          
          <Button 
            variant="destructive" 
            onClick={handleEmergencyStop} 
            className="flex items-center gap-2"
            data-testid="button-emergency-stop"
          >
            <AlertTriangle size={16} />
            EMERGENCY STOP
          </Button>
        </header>

        {/* Content Grid */}
        <div className="flex-1 p-6 grid grid-cols-12 gap-6">
          {/* Command Interface */}
          <div className="col-span-8 space-y-6">
            {/* Voice Chat Interface */}
            <VoiceInterface 
              voiceActive={voiceActive}
              onVoiceToggle={handleVoiceToggle}
              isConnected={isConnected}
              sendMessage={sendMessage}
            />
            
            {/* Text Command Interface */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                  <Keyboard className="text-primary" size={20} />
                  Text Commands
                </h3>
                
                <div className="flex gap-3">
                  <Input 
                    type="text" 
                    placeholder="Type a command or describe what you want me to do..." 
                    value={textCommand}
                    onChange={(e) => setTextCommand(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleTextCommand()}
                    className="flex-1"
                    data-testid="input-text-command"
                  />
                  <Button onClick={handleTextCommand} data-testid="button-send-command">
                    <Play size={16} />
                  </Button>
                </div>
                
                {/* Quick Command Suggestions */}
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground mb-2">Quick commands:</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className="cursor-pointer" onClick={() => setTextCommand("Open Calculator")} data-testid="quick-calculator">
                      Open Calculator
                    </Badge>
                    <Badge variant="secondary" className="cursor-pointer" onClick={() => setTextCommand("Take Screenshot")} data-testid="quick-screenshot">
                      Take Screenshot
                    </Badge>
                    <Badge variant="secondary" className="cursor-pointer" onClick={() => setTextCommand("Open File Explorer")} data-testid="quick-explorer">
                      Open File Explorer
                    </Badge>
                    <Badge variant="secondary" className="cursor-pointer" onClick={() => setTextCommand("Search Google for latest news")} data-testid="quick-search">
                      Search Google for...
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Current Action Plan */}
            <ActionMonitor currentPlan={currentPlan} onCancelPlan={() => setCurrentPlan(null)} />
          </div>

          {/* Right Panel */}
          <div className="col-span-4 space-y-6">
            {/* Screen Capture Preview */}
            <ScreenCapture />
            
            {/* Active Applications */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Terminal className="text-primary" size={16} />
                  Active Applications
                </h3>
                
                <div className="space-y-2">
                  {systemStatus?.activeApps?.map((app, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 bg-secondary rounded-lg" data-testid={`app-${index}`}>
                      {app.name.includes('Chrome') && <Chrome className="text-blue-400" size={16} />}
                      {app.name.includes('Code') && <Code className="text-purple-400" size={16} />}
                      {app.name.includes('Command') && <TerminalIcon className="text-green-400" size={16} />}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{app.name}</p>
                        <p className="text-xs text-muted-foreground">PID: {app.pid}</p>
                      </div>
                      <div className={`w-2 h-2 rounded-full ${app.status === 'running' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                    </div>
                  )) || (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      No active applications detected
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Action Log */}
            <Card className="flex-1">
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Terminal className="text-primary" size={16} />
                  Action Log
                </h3>
                
                <div className="bg-black rounded-lg p-3 font-mono text-sm max-h-80 overflow-y-auto" data-testid="action-log">
                  {recentLogs && Array.isArray(recentLogs) && recentLogs.length > 0 ? (
                    recentLogs.slice(0, 10).map((log: any, index: number) => (
                      <div key={index} className={`mb-1 ${log.status === 'success' ? 'text-green-400' : log.status === 'failed' ? 'text-red-400' : 'text-yellow-400'}`}>
                        <span className="text-gray-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span> 
                        <span className="text-blue-400 ml-2">{log.action?.toUpperCase()}</span> 
                        <span className="ml-2">{log.status.toUpperCase()}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-500">No recent actions</div>
                  )}
                </div>
                
                <div className="mt-3 flex gap-2 text-xs">
                  <Button size="sm" variant="secondary" data-testid="button-clear-log">
                    Clear Log
                  </Button>
                  <Button size="sm" variant="secondary" data-testid="button-export-log">
                    Export
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Safety Modal */}
      <SafetyModal 
        isOpen={showSafetyModal}
        onConfirm={handleSafetyConfirm}
        onCancel={handleSafetyCancel}
        actionDescription={pendingPlan?.goal || ""}
      />
    </div>
  );
}
