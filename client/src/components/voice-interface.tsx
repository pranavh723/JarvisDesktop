import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useVoice } from "@/hooks/use-voice";
import { Mic, MicOff, Play, Volume2, User, Bot } from "lucide-react";

interface VoiceInterfaceProps {
  voiceActive: boolean;
  onVoiceToggle: () => void;
  isConnected: boolean;
  sendMessage: (message: any) => void;
}

export default function VoiceInterface({ voiceActive, onVoiceToggle, isConnected, sendMessage }: VoiceInterfaceProps) {
  const [language, setLanguage] = useState("en-US");
  const [lastTranscription, setLastTranscription] = useState("");
  const [lastResponse, setLastResponse] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [isListening, setIsListening] = useState(false);

  const { startListening, stopListening, isRecording } = useVoice({
    onTranscription: (text, conf) => {
      setLastTranscription(text);
      setConfidence(conf);
      
      // Send voice data to server
      if (isConnected && text.trim()) {
        sendMessage({
          type: 'voice_data',
          data: text, // In production, this would be base64 audio data
          sessionId: 'current-session'
        });
      }
    },
    onError: (error) => {
      console.error('Voice recognition error:', error);
    }
  });

  useEffect(() => {
    if (voiceActive && isConnected) {
      startListening();
      setIsListening(true);
    } else {
      stopListening();
      setIsListening(false);
    }
  }, [voiceActive, isConnected, startListening, stopListening]);

  const handleVoiceToggle = () => {
    onVoiceToggle();
  };

  const playTTS = () => {
    if (lastResponse) {
      // In production, this would play actual TTS audio
      const utterance = new SpeechSynthesisUtterance(lastResponse);
      speechSynthesis.speak(utterance);
    }
  };

  return (
    <Card className="command-input bg-gradient-to-br from-secondary to-background">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Mic className="text-primary" size={20} />
            Voice Assistant
          </h3>
          <div className="flex items-center gap-3">
            {/* Voice Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Voice Active</span>
              <Switch 
                checked={voiceActive} 
                onCheckedChange={handleVoiceToggle}
                disabled={!isConnected}
                data-testid="switch-voice-active"
              />
            </div>
            {/* Language Selector */}
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-32" data-testid="select-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en-US">English (US)</SelectItem>
                <SelectItem value="en-GB">English (UK)</SelectItem>
                <SelectItem value="es-ES">Spanish</SelectItem>
                <SelectItem value="fr-FR">French</SelectItem>
                <SelectItem value="de-DE">German</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Voice Input Visualization */}
        <div className="mb-6 p-4 bg-secondary rounded-lg">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 bg-primary rounded-full flex items-center justify-center ${isListening ? 'animate-pulse' : ''}`}>
              {voiceActive ? <Mic className="text-primary-foreground" size={20} /> : <MicOff className="text-primary-foreground" size={20} />}
            </div>
            <div className="flex-1">
              <p className="font-medium mb-1" data-testid="status-listening">
                {isListening ? 'Listening...' : voiceActive ? 'Ready to listen' : 'Voice inactive'}
              </p>
              <div className="flex items-center gap-1">
                {/* Voice Activity Bars */}
                {Array.from({ length: 8 }).map((_, i) => (
                  <div 
                    key={i}
                    className={`w-1 rounded-full transition-all duration-200 ${
                      isListening && isRecording 
                        ? `bg-green-400 h-${2 + (Math.sin(Date.now() / 200 + i) + 1) * 3}` 
                        : 'bg-muted-foreground h-2'
                    }`}
                    style={{
                      height: isListening && isRecording 
                        ? `${8 + Math.sin(Date.now() / 200 + i) * 12}px` 
                        : '8px'
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              <Volume2 size={16} className="inline mr-1" />
              <span data-testid="confidence-score">{confidence}% confidence</span>
            </div>
          </div>
        </div>
        
        {/* Real-time Transcription */}
        {lastTranscription && (
          <div className="bg-muted p-4 rounded-lg mb-4">
            <div className="flex items-start gap-3">
              <User className="text-blue-400 mt-1" size={16} />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">You said:</p>
                <p className="font-medium" data-testid="transcription-text">
                  {lastTranscription}
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* AI Response */}
        {lastResponse && (
          <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <Bot className="text-primary mt-1" size={16} />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Jarvis responds:</p>
                <p className="font-medium" data-testid="ai-response-text">
                  {lastResponse}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Button size="sm" onClick={playTTS} data-testid="button-play-tts">
                    <Play size={14} className="mr-1" />
                    Play Audio
                  </Button>
                  <span className="text-xs text-muted-foreground">2.3s</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
