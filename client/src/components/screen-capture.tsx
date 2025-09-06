import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Camera, Type } from "lucide-react";

export default function ScreenCapture() {
  const [ocrMode, setOcrMode] = useState(false);
  const [lastScreenshot, setLastScreenshot] = useState<string | null>(null);

  const takeScreenshot = () => {
    // In production, this would capture actual screenshot
    setLastScreenshot("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");
  };

  const toggleOCR = () => {
    setOcrMode(!ocrMode);
  };

  return (
    <Card>
      <CardContent className="p-4">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Eye className="text-primary" size={16} />
          Visual Feed
        </h3>
        
        <div className="relative">
          {/* Desktop screenshot preview */}
          <div className="aspect-video bg-muted rounded-lg overflow-hidden" data-testid="screenshot-preview">
            <div className="w-full h-full bg-gradient-to-br from-blue-900 to-purple-900 relative">
              <div className="absolute inset-4 bg-slate-800 rounded border-2 border-slate-600">
                {/* Mock desktop elements */}
                <div className="absolute top-2 left-2 right-2 h-8 bg-slate-700 rounded flex items-center px-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  <span className="text-xs text-slate-300 ml-2">Chrome - YouTube</span>
                </div>
                
                {/* OCR Detection Boxes */}
                {ocrMode && (
                  <>
                    <div className="absolute top-12 left-8 w-20 h-6 border-2 border-green-400 bg-green-400/20"></div>
                    <div className="absolute top-12 right-8 w-16 h-6 border-2 border-blue-400 bg-blue-400/20"></div>
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="absolute top-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs">
            Live • <span data-testid="timestamp">{new Date().toLocaleTimeString()}</span>
          </div>
          
          {ocrMode && (
            <Badge className="absolute bottom-2 left-2" variant="outline">
              OCR Mode Active
            </Badge>
          )}
        </div>
        
        <div className="mt-3 flex gap-2">
          <Button 
            size="sm" 
            variant="secondary" 
            onClick={takeScreenshot}
            data-testid="button-capture"
          >
            <Camera size={14} className="mr-1" />
            Capture
          </Button>
          <Button 
            size="sm" 
            variant={ocrMode ? "default" : "secondary"}
            onClick={toggleOCR}
            data-testid="button-ocr-toggle"
          >
            <Type size={14} className="mr-1" />
            OCR View
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
