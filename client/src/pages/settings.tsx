import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Settings, Mic, Shield, Monitor, Globe, Save, RotateCcw } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    // Voice Settings
    voiceLanguage: "en-US",
    voiceConfidenceThreshold: 80,
    continuousListening: true,
    voiceResponseEnabled: true,
    
    // Safety Settings
    confirmRiskyActions: true,
    allowFileOperations: false,
    allowSystemChanges: false,
    allowNetworkAccess: true,
    
    // System Settings
    screenshotInterval: 3000,
    systemMonitoring: true,
    logRetentionDays: 30,
    autoSaveHistory: true,
    
    // UI Settings
    theme: "dark",
    compactMode: false,
    showAdvancedOptions: false,
  });

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveSettings = () => {
    // In production, this would save to the backend
    console.log("Saving settings:", settings);
  };

  const resetSettings = () => {
    // Reset to defaults
    setSettings({
      voiceLanguage: "en-US",
      voiceConfidenceThreshold: 80,
      continuousListening: true,
      voiceResponseEnabled: true,
      confirmRiskyActions: true,
      allowFileOperations: false,
      allowSystemChanges: false,
      allowNetworkAccess: true,
      screenshotInterval: 3000,
      systemMonitoring: true,
      logRetentionDays: 30,
      autoSaveHistory: true,
      theme: "dark",
      compactMode: false,
      showAdvancedOptions: false,
    });
  };

  return (
    <div className="flex-1 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="text-primary" size={24} />
            Settings
          </h1>
          <p className="text-muted-foreground">Configure your Jarvis assistant preferences</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetSettings} data-testid="button-reset-settings">
            <RotateCcw size={16} className="mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={saveSettings} data-testid="button-save-settings">
            <Save size={16} className="mr-2" />
            Save Settings
          </Button>
        </div>
      </div>

      {/* Voice Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="text-primary" size={20} />
            Voice & Speech Recognition
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="voice-language">Language</Label>
              <Select value={settings.voiceLanguage} onValueChange={(value) => handleSettingChange('voiceLanguage', value)}>
                <SelectTrigger data-testid="select-voice-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-US">English (US)</SelectItem>
                  <SelectItem value="en-GB">English (UK)</SelectItem>
                  <SelectItem value="es-ES">Spanish</SelectItem>
                  <SelectItem value="fr-FR">French</SelectItem>
                  <SelectItem value="de-DE">German</SelectItem>
                  <SelectItem value="hi-IN">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Confidence Threshold: {settings.voiceConfidenceThreshold}%</Label>
              <Slider
                value={[settings.voiceConfidenceThreshold]}
                onValueChange={(value) => handleSettingChange('voiceConfidenceThreshold', value[0])}
                max={100}
                min={50}
                step={5}
                data-testid="slider-confidence-threshold"
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="continuous-listening">Continuous Listening</Label>
                <p className="text-sm text-muted-foreground">Keep voice recognition active</p>
              </div>
              <Switch
                id="continuous-listening"
                checked={settings.continuousListening}
                onCheckedChange={(checked) => handleSettingChange('continuousListening', checked)}
                data-testid="switch-continuous-listening"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="voice-response">Voice Responses</Label>
                <p className="text-sm text-muted-foreground">Enable text-to-speech responses</p>
              </div>
              <Switch
                id="voice-response"
                checked={settings.voiceResponseEnabled}
                onCheckedChange={(checked) => handleSettingChange('voiceResponseEnabled', checked)}
                data-testid="switch-voice-response"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Safety & Permissions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="text-primary" size={20} />
            Safety & Permissions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="confirm-risky">Confirm Risky Actions</Label>
              <p className="text-sm text-muted-foreground">Require confirmation for potentially dangerous operations</p>
            </div>
            <Switch
              id="confirm-risky"
              checked={settings.confirmRiskyActions}
              onCheckedChange={(checked) => handleSettingChange('confirmRiskyActions', checked)}
              data-testid="switch-confirm-risky"
            />
          </div>
          
          <Separator />
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="file-operations">Allow File Operations</Label>
              <p className="text-sm text-muted-foreground">Create, delete, and modify files</p>
            </div>
            <Switch
              id="file-operations"
              checked={settings.allowFileOperations}
              onCheckedChange={(checked) => handleSettingChange('allowFileOperations', checked)}
              data-testid="switch-file-operations"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="system-changes">Allow System Changes</Label>
              <p className="text-sm text-muted-foreground">Install software and modify system settings</p>
            </div>
            <Switch
              id="system-changes"
              checked={settings.allowSystemChanges}
              onCheckedChange={(checked) => handleSettingChange('allowSystemChanges', checked)}
              data-testid="switch-system-changes"
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="network-access">Allow Network Access</Label>
              <p className="text-sm text-muted-foreground">Browse web and download files</p>
            </div>
            <Switch
              id="network-access"
              checked={settings.allowNetworkAccess}
              onCheckedChange={(checked) => handleSettingChange('allowNetworkAccess', checked)}
              data-testid="switch-network-access"
            />
          </div>
        </CardContent>
      </Card>

      {/* System Monitoring */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="text-primary" size={20} />
            System Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Screenshot Interval: {settings.screenshotInterval / 1000}s</Label>
            <Slider
              value={[settings.screenshotInterval]}
              onValueChange={(value) => handleSettingChange('screenshotInterval', value[0])}
              max={10000}
              min={1000}
              step={1000}
              data-testid="slider-screenshot-interval"
            />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="system-monitoring">Enable System Monitoring</Label>
                <p className="text-sm text-muted-foreground">Monitor CPU, memory, and running applications</p>
              </div>
              <Switch
                id="system-monitoring"
                checked={settings.systemMonitoring}
                onCheckedChange={(checked) => handleSettingChange('systemMonitoring', checked)}
                data-testid="switch-system-monitoring"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="auto-save">Auto-save History</Label>
                <p className="text-sm text-muted-foreground">Automatically save command history and logs</p>
              </div>
              <Switch
                id="auto-save"
                checked={settings.autoSaveHistory}
                onCheckedChange={(checked) => handleSettingChange('autoSaveHistory', checked)}
                data-testid="switch-auto-save"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="log-retention">Log Retention (days)</Label>
            <Input
              id="log-retention"
              type="number"
              value={settings.logRetentionDays}
              onChange={(e) => handleSettingChange('logRetentionDays', parseInt(e.target.value))}
              min={1}
              max={365}
              data-testid="input-log-retention"
            />
          </div>
        </CardContent>
      </Card>

      {/* Interface Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="text-primary" size={20} />
            Interface
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme</Label>
              <Select value={settings.theme} onValueChange={(value) => handleSettingChange('theme', value)}>
                <SelectTrigger data-testid="select-theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="auto">Auto</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="compact-mode">Compact Mode</Label>
                <p className="text-sm text-muted-foreground">Use smaller interface elements</p>
              </div>
              <Switch
                id="compact-mode"
                checked={settings.compactMode}
                onCheckedChange={(checked) => handleSettingChange('compactMode', checked)}
                data-testid="switch-compact-mode"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="advanced-options">Show Advanced Options</Label>
                <p className="text-sm text-muted-foreground">Display technical settings and debug information</p>
              </div>
              <Switch
                id="advanced-options"
                checked={settings.showAdvancedOptions}
                onCheckedChange={(checked) => handleSettingChange('showAdvancedOptions', checked)}
                data-testid="switch-advanced-options"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}