import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Orb, CustomAnimations } from './components/Orb';
import { OrbState } from './types';
import { getChatResponse, getTextToSpeech } from './services/geminiService';
import { decode, decodeAudioData } from './utils/audioUtils';

// FIX: Add type definitions for browser-specific APIs (SpeechRecognition and webkitAudioContext)
// to resolve TypeScript errors.
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
    webkitAudioContext: typeof AudioContext;
  }
}

// FIX: Define a minimal interface for SpeechRecognition to provide type safety.
// Based on properties used in this component.
interface SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
}

// SpeechRecognition compatibility
// FIX: Renamed variable to avoid shadowing the 'SpeechRecognition' type interface.
const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition;

const App: React.FC = () => {
  const [orbState, setOrbState] = useState<OrbState>(OrbState.IDLE);
  const [statusText, setStatusText] = useState('Tap the orb to speak');

  const audioContextRef = useRef<AudioContext | null>(null);
  // FIX: This now correctly refers to the SpeechRecognition interface, resolving the type error.
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingRef = useRef<boolean>(false);
  const isProcessingRef = useRef<boolean>(false);

  const startListening = useCallback(() => {
    if (recognitionRef.current && orbState !== OrbState.LISTENING && !isProcessingRef.current) {
        setStatusText('Listening...');
        recognitionRef.current.start();
    }
  }, [orbState]);

  const playNextInQueue = useCallback(() => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) {
      if(audioQueueRef.current.length === 0 && !isPlayingRef.current) {
          isProcessingRef.current = false;
          startListening();
      }
      return;
    }

    isPlayingRef.current = true;
    setOrbState(OrbState.SPEAKING);
    setStatusText('...');

    const audioBuffer = audioQueueRef.current.shift();
    if (!audioBuffer || !audioContextRef.current) {
        isPlayingRef.current = false;
        return;
    }
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => {
      isPlayingRef.current = false;
      playNextInQueue();
    };
    source.start();
  }, [startListening]);

  const processTranscript = useCallback(async (transcript: string) => {
    if (!transcript.trim() || isProcessingRef.current) {
        startListening();
        return;
    }
    
    isProcessingRef.current = true;
    setOrbState(OrbState.THINKING);
    setStatusText('Thinking...');

    try {
      const chatResponse = await getChatResponse(transcript);
      const base64Audio = await getTextToSpeech(chatResponse);

      if (base64Audio && audioContextRef.current) {
        const audioBytes = decode(base64Audio);
        // The Gemini TTS model uses a 24000 sample rate and is single-channel (mono).
        const audioBuffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
        audioQueueRef.current.push(audioBuffer);
        playNextInQueue();
      } else {
        throw new Error('Failed to generate audio response.');
      }
    } catch (error) {
      console.error("Processing error:", error);
      setOrbState(OrbState.ERROR);
      setStatusText('Sorry, an error occurred. Tap to try again.');
      isProcessingRef.current = false;
    }
  }, [playNextInQueue, startListening]);

  useEffect(() => {
    // FIX: Use renamed variable to check for browser support.
    if (!SpeechRecognitionImpl) {
      setOrbState(OrbState.ERROR);
      setStatusText('Speech recognition is not supported in this browser.');
      return;
    }

    // FIX: Use renamed variable to create a new instance.
    const recognition = new SpeechRecognitionImpl();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onstart = () => {
      setOrbState(OrbState.LISTENING);
    };

    recognition.onresult = (event) => {
      finalTranscript = event.results[event.results.length - 1][0].transcript;
    };
    
    recognition.onend = () => {
      setOrbState(OrbState.IDLE);
      processTranscript(finalTranscript);
      finalTranscript = '';
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatusText('Microphone access denied. Please enable it in your browser settings.');
      } else {
        setStatusText('An error occurred. Tap to retry.');
      }
      setOrbState(OrbState.ERROR);
      isProcessingRef.current = false;
    };

    recognitionRef.current = recognition;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processTranscript]);
  
  const handleInteraction = () => {
    if (!audioContextRef.current) {
      try {
        // FIX: The `webkitAudioContext` type is now declared globally, fixing the error.
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        audioContextRef.current.resume(); // Resume context if it was suspended
      } catch (e) {
         setOrbState(OrbState.ERROR);
         setStatusText('Could not initialize audio.');
         return;
      }
    }

    if (recognitionRef.current?.start && (orbState === OrbState.IDLE || orbState === OrbState.ERROR)) {
        startListening();
    }
  };

  return (
    <div 
      className="bg-gray-900 text-white w-full h-screen flex flex-col justify-center items-center font-sans overflow-hidden cursor-pointer selection:bg-transparent"
      onClick={handleInteraction}
    >
      <CustomAnimations />
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-gray-900 via-gray-800 to-indigo-900/40" />
      <div className="z-10 flex flex-col items-center gap-8 text-center px-4">
        <Orb state={orbState} />
        <p className="text-xl text-gray-300 transition-opacity duration-300 min-h-[28px]">
          {statusText}
        </p>
      </div>
    </div>
  );
};

export default App;
