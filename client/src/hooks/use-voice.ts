import { useState, useCallback, useRef, useEffect } from 'react';

// Extend Window interface for speech recognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
  
  var SpeechRecognition: any;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      [index: number]: {
        transcript: string;
        confidence: number;
      };
      isFinal: boolean;
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface UseVoiceOptions {
  onTranscription: (text: string, confidence: number) => void;
  onError: (error: string) => void;
  language?: string;
}

export function useVoice({ onTranscription, onError, language = 'en-US' }: UseVoiceOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognition = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    // Check if speech recognition is supported
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      recognition.current = new SpeechRecognition();
      
      // Configure recognition
      recognition.current.continuous = true;
      recognition.current.interimResults = true;
      recognition.current.lang = language;

      recognition.current.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          const confidence = event.results[i][0].confidence || 0.9;

          if (event.results[i].isFinal) {
            finalTranscript += transcript;
            onTranscription(finalTranscript, Math.round(confidence * 100));
          } else {
            interimTranscript += transcript;
          }
        }
      };

      recognition.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error:', event.error);
        onError(`Speech recognition error: ${event.error}`);
        setIsRecording(false);
      };

      recognition.current.onend = () => {
        setIsRecording(false);
      };
    } else {
      setIsSupported(false);
      onError('Speech recognition is not supported in this browser');
    }

    return () => {
      if (recognition.current) {
        recognition.current.stop();
      }
    };
  }, [language, onTranscription, onError]);

  const startListening = useCallback(() => {
    if (recognition.current && !isRecording) {
      try {
        recognition.current.start();
        setIsRecording(true);
      } catch (error) {
        console.error('Failed to start speech recognition:', error);
        onError('Failed to start speech recognition');
      }
    }
  }, [isRecording, onError]);

  const stopListening = useCallback(() => {
    if (recognition.current && isRecording) {
      recognition.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const toggle = useCallback(() => {
    if (isRecording) {
      stopListening();
    } else {
      startListening();
    }
  }, [isRecording, startListening, stopListening]);

  return {
    isRecording,
    isSupported,
    startListening,
    stopListening,
    toggle,
  };
}
