import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface ActionPlanResponse {
  goal: string;
  steps: Array<{
    tool: string;
    args: Record<string, any>;
    why: string;
  }>;
  safety: {
    requiresConfirmation: boolean;
    riskLevel: "low" | "medium" | "high";
  };
}

export async function generateActionPlan(userCommand: string, systemContext?: any): Promise<ActionPlanResponse> {
  try {
    const prompt = `You are Jarvis, an AI desktop assistant. The user wants: "${userCommand}"

Convert this into a detailed action plan with specific steps. Consider the current system context if provided.

Available tools:
- hotkey: Execute keyboard shortcuts (args: {combo: ["key1", "key2"]})
- type_text: Type text (args: {text: "string"})
- key: Press single key (args: {key: "enter"})
- click: Click coordinates (args: {x: number, y: number})
- wait: Wait for duration (args: {seconds: number})
- launch: Launch application (args: {app: "name"})
- ocr_click: Click text found via OCR (args: {text: "target text"})
- screenshot: Take screenshot (args: {})

Respond with JSON in this format:
{
  "goal": "Brief description of what will be accomplished",
  "steps": [
    {"tool": "hotkey", "args": {"combo": ["win", "s"]}, "why": "Open search menu"},
    {"tool": "type_text", "args": {"text": "notepad"}, "why": "Search for notepad"}
  ],
  "safety": {
    "requiresConfirmation": false,
    "riskLevel": "low"
  }
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are an expert desktop automation assistant. Always respond with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result as ActionPlanResponse;
  } catch (error) {
    throw new Error("Failed to generate action plan: " + (error as Error).message);
  }
}

export async function generateConversationalResponse(userInput: string, context?: any): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are Jarvis, a helpful AI desktop assistant. Respond conversationally and naturally. Keep responses concise but friendly."
        },
        {
          role: "user",
          content: userInput
        }
      ],
    });

    return response.choices[0].message.content || "I understand, let me help you with that.";
  } catch (error) {
    throw new Error("Failed to generate response: " + (error as Error).message);
  }
}

export async function transcribeAudio(audioBuffer: Buffer): Promise<{ text: string; confidence: number }> {
  try {
    // Create a temporary file-like object for the API
    const audioFile = new File([audioBuffer], "audio.wav", { type: "audio/wav" });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
    });

    return {
      text: transcription.text,
      confidence: 95, // Whisper doesn't return confidence, so we estimate
    };
  } catch (error) {
    throw new Error("Failed to transcribe audio: " + (error as Error).message);
  }
}

export async function analyzeScreenshot(base64Image: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this screenshot and describe what's visible on the screen. Focus on UI elements, applications, and any text that might be relevant for desktop automation."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/png;base64,${base64Image}`
              }
            }
          ],
        },
      ],
      max_tokens: 500,
    });

    return response.choices[0].message.content || "Unable to analyze screenshot.";
  } catch (error) {
    throw new Error("Failed to analyze screenshot: " + (error as Error).message);
  }
}
