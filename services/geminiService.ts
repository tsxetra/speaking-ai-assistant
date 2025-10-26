import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // In a real app, you'd want to handle this more gracefully.
  // For this context, we assume the key is provided.
  console.warn("API_KEY environment variable not set. App may not function.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function getChatResponse(prompt: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
      config: {
        systemInstruction: "You are a friendly, witty, and helpful AI assistant. You are conversational and have a personality. Avoid being robotic or stating that you are an AI. Engage with the user like a friend.",
      },
    });
    return response.text;
  } catch (error) {
    console.error("Error getting chat response:", error);
    return "I'm sorry, I encountered an error while thinking. Please try again.";
  }
}

export async function getTextToSpeech(text: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // A natural, friendly voice
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return base64Audio;
    }
    return null;
  } catch (error) {
    console.error("Error getting text to speech:", error);
    return null;
  }
}
