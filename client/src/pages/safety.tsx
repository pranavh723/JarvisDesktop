import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Shield, AlertTriangle, Lock, Eye, Trash2, Plus, FileText } from "lucide-react";

export default function SafetyPage() {
  const [allowedPaths, setAllowedPaths] = useState([
    "C:\\Users\\UserName\\Documents",
    "C:\\Users\\UserName\\Desktop",
    "C:\\Users\\UserName\\Downloads"
  ]);
  const [blockedApps, setBlockedApps] = useState([
    "regedit.exe",
    "cmd.exe",
    "powershell.exe"
  ]);
  const [newPath, setNewPath] = useState("");
  const [newApp, setNewApp] = useState("");

  const safetyLevels = [
    {
      level: "Low Risk",
      color: "bg-green-500/10 text-green-400 border-green-500/20",
      actions: ["Text input", "Mouse clicks", "Basic navigation", "Reading screen content"]
    },
    {
      level: "Medium Risk", 
      color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
      actions: ["File operations", "Application launches", "Window management", "Copy/paste operations"]
    },
    {
      level: "High Risk",
      color: "bg-red-500/10 text-red-400 border-red-500/20",
      actions: ["System modifications", "Installing software", "Registry changes", "Admin operations"]
    }
  ];

  const addAllowedPath = () => {
    if (newPath.trim() && !allowedPaths.includes(newPath.trim())) {
      setAllowedPaths([...allowedPaths, newPath.trim()]);
      setNewPath("");
    }
  };

  const removeAllowedPath = (index: number) => {
    setAllowedPaths(allowedPaths.filter((_, i) => i !== index));
  };

  const addBlockedApp = () => {
    if (newApp.trim() && !blockedApps.includes(newApp.trim())) {
      setBlockedApps([...blockedApps, newApp.trim()]);
      setNewApp("");
    }
  };

  const removeBlockedApp = (index: number) => {
    setBlockedApps(blockedApps.filter((_, i) => i !== index));
  };

  return (
    <div className="flex-1 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="text-primary" size={24} />
            Safety & Permissions
          </h1>
          <p className="text-muted-foreground">Configure security settings and access controls</p>
        </div>
      </div>

      {/* Safety Overview */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Jarvis has access to control your computer. Configure these safety settings carefully to prevent 
          unauthorized or dangerous operations. Always review action plans before execution.
        </AlertDescription>
      </Alert>

      {/* Risk Level Classification */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="text-primary" size={20} />
            Risk Level Classification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {safetyLevels.map((level, index) => (
            <div key={index} className="p-4 bg-secondary rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Badge className={level.color}>
                  {level.level}
                </Badge>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {level.actions.map((action, actionIndex) => (
                  <span key={actionIndex} className="text-sm text-muted-foreground bg-background px-2 py-1 rounded">
                    {action}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Allowed Paths */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="text-primary" size={20} />
            Allowed File Paths
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Jarvis can only access files and folders in these locations:
          </p>
          
          <div className="space-y-2">
            {allowedPaths.map((path, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-secondary rounded">
                <span className="flex-1 font-mono text-sm" data-testid={`allowed-path-${index}`}>{path}</span>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => removeAllowedPath(index)}
                  data-testid={`remove-path-${index}`}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              placeholder="C:\\Users\\UserName\\NewFolder"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addAllowedPath()}
              data-testid="input-new-path"
            />
            <Button onClick={addAllowedPath} data-testid="button-add-path">
              <Plus size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Blocked Applications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="text-primary" size={20} />
            Blocked Applications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            These applications cannot be launched by Jarvis:
          </p>
          
          <div className="space-y-2">
            {blockedApps.map((app, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-secondary rounded">
                <span className="flex-1 font-mono text-sm" data-testid={`blocked-app-${index}`}>{app}</span>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => removeBlockedApp(index)}
                  data-testid={`remove-app-${index}`}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              placeholder="application.exe"
              value={newApp}
              onChange={(e) => setNewApp(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addBlockedApp()}
              data-testid="input-new-app"
            />
            <Button onClick={addBlockedApp} data-testid="button-add-app">
              <Plus size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Controls */}
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="text-destructive" size={20} />
            Emergency Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button variant="destructive" size="lg" data-testid="button-emergency-stop">
              <AlertTriangle size={16} className="mr-2" />
              EMERGENCY STOP
            </Button>
            <Button variant="outline" size="lg" data-testid="button-disable-jarvis">
              <Lock size={16} className="mr-2" />
              Disable Jarvis
            </Button>
          </div>
          
          <Separator />
          
          <div className="space-y-3">
            <h4 className="font-semibold">Emergency Hotkeys</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between p-2 bg-secondary rounded">
                <span>Stop all actions:</span>
                <code className="bg-background px-2 py-1 rounded">Ctrl + Alt + S</code>
              </div>
              <div className="flex justify-between p-2 bg-secondary rounded">
                <span>Disable voice:</span>
                <code className="bg-background px-2 py-1 rounded">Ctrl + Alt + M</code>
              </div>
              <div className="flex justify-between p-2 bg-secondary rounded">
                <span>Force quit Jarvis:</span>
                <code className="bg-background px-2 py-1 rounded">Ctrl + Alt + Q</code>
              </div>
              <div className="flex justify-between p-2 bg-secondary rounded">
                <span>Open safety panel:</span>
                <code className="bg-background px-2 py-1 rounded">Ctrl + Alt + P</code>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Log */}
      <Card>
        <CardHeader>
          <CardTitle>Security Audit</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Safety checks enabled:</span>
              <Badge className="bg-green-500/10 text-green-400">Active</Badge>
            </div>
            <div className="flex justify-between">
              <span>Last security review:</span>
              <span className="text-muted-foreground">Today, 2:30 PM</span>
            </div>
            <div className="flex justify-between">
              <span>Blocked attempts (24h):</span>
              <span className="text-muted-foreground">0</span>
            </div>
            <div className="flex justify-between">
              <span>High-risk actions (24h):</span>
              <span className="text-muted-foreground">0</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}