import { transcribeAudio, generateConversationalResponse } from "./openai.js";

export interface VoiceProcessingResult {
  transcription: string;
  confidence: number;
  aiResponse: string;
  shouldExecute: boolean;
}

export class VoiceProcessor {
  private isProcessing = false;

  async processVoiceCommand(audioBuffer: Buffer): Promise<VoiceProcessingResult> {
    if (this.isProcessing) {
      throw new Error("Voice processor is busy");
    }

    this.isProcessing = true;

    try {
      // Transcribe audio
      const transcriptionResult = await transcribeAudio(audioBuffer);
      
      // Generate AI response
      const aiResponse = await generateConversationalResponse(transcriptionResult.text);

      // Determine if this should trigger action execution
      const shouldExecute = this.shouldExecuteCommand(transcriptionResult.text);

      return {
        transcription: transcriptionResult.text,
        confidence: transcriptionResult.confidence,
        aiResponse,
        shouldExecute,
      };
    } catch (error) {
      throw new Error("Voice processing failed: " + (error as Error).message);
    } finally {
      this.isProcessing = false;
    }
  }

  private shouldExecuteCommand(text: string): boolean {
    // Simple command detection - in production this would be more sophisticated
    const commandWords = [
      'open', 'close', 'click', 'type', 'search', 'navigate', 'launch',
      'create', 'delete', 'move', 'copy', 'paste', 'save', 'run'
    ];

    const lowerText = text.toLowerCase();
    return commandWords.some(word => lowerText.includes(word));
  }

  async generateTTSAudio(text: string): Promise<Buffer> {
    // In a real implementation, this would use a TTS service
    // For now, we'll return an empty buffer as a placeholder
    // You could integrate with services like ElevenLabs, Azure Speech, or OpenAI TTS
    return Buffer.alloc(0);
  }
}

export const voiceProcessor = new VoiceProcessor();
