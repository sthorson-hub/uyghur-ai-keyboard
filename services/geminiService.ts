import { GoogleGenAI, Type, Schema, ThinkingLevel } from "@google/genai";
import { AiMode, Suggestion, FeedbackPayload, FeedbackType } from "../types";
import { retrieveRelevantChunks } from "./ragService";

const FEEDBACK_STORAGE_KEY = 'uyghur_ai_feedback_data_v1';
const FEEDBACK_PERSISTENCE_KEY = 'uyghur_ai_learned_preferences_v1';

// Predefined local fallbacks for offline/failure scenarios
const FALLBACK_SUGGESTIONS: Record<AiMode, Suggestion[]> = {
  [AiMode.COMPLETE]: [
    { id: 'fallback-c1', text: "ئەسسالامۇ ئەلەيكۇم، ئەھۋالىڭىز قانداق؟", explanation: "Formal Islamic greeting and well-being inquiry." },
    { id: 'fallback-c2', text: "بۈگۈن كۆرىشەمدۇق ياكى ئەتە كۆرىشەمدۇق؟", explanation: "Proposing a meeting time with an either/or option." },
    { id: 'fallback-c3', text: "ياردەم كېرەك بولسا مەن بىلەن ئالاقىلىشىڭ.", explanation: "Offering future assistance." },
    { id: 'fallback-c4', text: "كەچلىك تاماققا نېمە يەيمىز؟", explanation: "Common daily question about dinner plans." },
    { id: 'fallback-c5', text: "بۇ خەۋەرنى ئاڭلاپ ئىنتايىن خۇشال بولدۇم.", explanation: "Expressing joy upon hearing news." },
    { id: 'fallback-c6', text: "ئالدىراش بولمىسىڭىز بىر پاراڭلىشايلى.", explanation: "Polite request for a conversation if the person is free." }
  ],
  [AiMode.CORRECT]: [
    { id: 'fallback-r1', text: "بۈگۈن كەچتە ئۆيگە بارىمەن.", explanation: "Fixed verb suffix for first-person future intention." },
    { id: 'fallback-r2', text: "ئۇيغۇرچە يېزىشنى ئۆگىنىۋاتىمەن.", explanation: "Corrected present continuous suffix usage." },
    { id: 'fallback-r3', text: "مەكتەپكە باردىم.", explanation: "Corrected destination case (Dative marker '-كە')." },
    { id: 'fallback-r4', text: "سىزنى كۆرگىنىمگە خۇشال بولدۇم.", explanation: "Fixed object case and relative clause structure." },
    { id: 'fallback-r5', text: "بۇ كىتاب بەك قىزىقارلىق ئىكەن.", explanation: "Corrected the usage of evidential 'ئىكەن'." },
    { id: 'fallback-r6', text: "نان بىلەن چاي ئىچتۇق.", explanation: "Standardized food/drink phrase with associative marker." }
  ],
  [AiMode.TRANSLATE]: [
    { id: 'fallback-t1', text: "رەھمەت سىزگە، كۆپ تەشەككۈر.", explanation: "Translation: Thank you very much / Many thanks." },
    { id: 'fallback-t2', text: "ماقۇل، شۇنداق قىلايلى.", explanation: "Translation: Okay, let's do that." },
    { id: 'fallback-t3', text: "مەن چۈشەنمىدىم، قايتا دەپ بېرەمسىز؟", explanation: "Translation: I didn't understand, could you repeat that?" },
    { id: 'fallback-t4', text: "نەگە بارىسىز؟", explanation: "Translation: Where are you going?" },
    { id: 'fallback-t5', text: "تۇغۇلغان كۈنىڭىزگە مۇبارەك بولسۇن!", explanation: "Translation: Happy Birthday!" },
    { id: 'fallback-t6', text: "سائەت قانچە بولدى؟", explanation: "Translation: What time is it?" }
  ]
};

// Helper to ensure we have the key or throw a friendly error handled by UI
const getClient = () => {
  const apiKey = process.env.API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
};

const SUGGESTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING, description: "The Uyghur text suggestion in Arabic script" },
          explanation: { type: Type.STRING, description: "Brief English explanation of the tone, nuance, or specific correction made." }
        },
        required: ["text", "explanation"]
      }
    }
  },
  required: ["suggestions"]
};

// Retrieve feedback history from local storage
export const getFeedbackHistory = (): FeedbackPayload[] => {
  if (typeof window === 'undefined') return [];
  try {
    const item = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    return item ? JSON.parse(item) : [];
  } catch (e) {
    console.error("Failed to read feedback history", e);
    return [];
  }
};

/**
 * Saves the current feedback history to a separate persistence key for robust backup.
 */
export const saveFeedbackToPersistence = (history: FeedbackPayload[]) => {
  if (typeof window === 'undefined') return;
  try {
    const meaningfulFeedback = history.filter(h => 
      h.type === FeedbackType.POSITIVE || h.type === FeedbackType.NEGATIVE
    );
    localStorage.setItem(FEEDBACK_PERSISTENCE_KEY, JSON.stringify(meaningfulFeedback));
  } catch (e) {
    console.error("Failed to persist feedback history", e);
  }
};

export const generateUyghurSuggestions = async (
  input: string,
  mode: AiMode
): Promise<Suggestion[]> => {
  if (!input.trim()) return [];

  try {
    const ai = getClient();
    let prompt = "";
    let temperature = 0.7;
    let thinkingLevel: ThinkingLevel = ThinkingLevel.LOW;

    const history = getFeedbackHistory();
    const positiveExamples = history
      .filter(h => h.type === FeedbackType.POSITIVE)
      .slice(0, 3);

    let learningContext = "";
    if (positiveExamples.length > 0) {
      learningContext = `\n\n[HUMAN FEEDBACK & PREFERRED STYLE]\nThe user liked: \n${positiveExamples.map(e => `- "${e.suggestionText}"`).join('\n')}`;
    }

    const relevantChunks = retrieveRelevantChunks(input, mode, 3);
    let ragContext = "";
    if (relevantChunks.length > 0) {
      ragContext = `\n\n[LITERATURE REFERENCE]\n${relevantChunks.map((c, i) => `(${i+1}) ${c.text}`).join('\n')}`;
    }

    const baseInstruction = "You are a digital scholar and apprentice of Uyghur culture. Help the user write in beautiful Arabic script. Use advanced reasoning to ensure perfect grammar and cultural nuance.";

    switch (mode) {
      case AiMode.COMPLETE:
        temperature = 1.0; 
        thinkingLevel = ThinkingLevel.MINIMAL; // Complete suggestions should be instantaneous
        prompt = `Complete this Uyghur thought: "${input}"\nSuggestions: 3 completions.${learningContext}${ragContext}`;
        break;
      case AiMode.CORRECT:
        temperature = 0.3; 
        thinkingLevel = ThinkingLevel.HIGH; // High reasoning for grammar accuracy check
        prompt = `Grammar check: "${input}"\nSuggestions: 3 corrections.${learningContext}${ragContext}`;
        break;
      case AiMode.TRANSLATE:
        temperature = 0.8; 
        thinkingLevel = ThinkingLevel.LOW; // Low-to-moderate thinking for quick translation
        prompt = `Translate to Uyghur: "${input}"\nSuggestions: 3 translations.${learningContext}${ragContext}`;
        break;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: baseInstruction + " Always reply with valid JSON containing a list of suggestions.",
        responseMimeType: "application/json",
        responseSchema: SUGGESTION_SCHEMA,
        temperature: temperature,
        thinkingConfig: { thinkingLevel: thinkingLevel }
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty AI response");

    const cleanJson = jsonText.replace(/^```json\s*/, "").replace(/^```\s*/, "").replace(/\s*```$/, "");
    const data = JSON.parse(cleanJson);
    
    return (data.suggestions || []).map((s: any, index: number) => ({
      ...s,
      id: `${Date.now()}-${index}` 
    }));
  } catch (error) {
    console.error("Gemini API Error, falling back to local dataset:", error);
    try {
      const relevantChunks = retrieveRelevantChunks(input, mode, 3);
      if (relevantChunks && relevantChunks.length > 0) {
        const ragSuggestions = relevantChunks.map((chunk, idx) => {
          let text = chunk.text;
          if (text.length > 85) {
            text = text.substring(0, 85) + "...";
          }
          return {
            id: `offline-rag-${chunk.id || idx}-${idx}`,
            text: text,
            explanation: `[Offline Local RAG] Source: ${chunk.metadata?.source || 'Knowledge Base'}`
          };
        });
        return [...ragSuggestions, ...FALLBACK_SUGGESTIONS[mode]].slice(0, 5);
      }
    } catch (ragError) {
      console.error("Failed to fetch offline RAG suggestions", ragError);
    }
    return FALLBACK_SUGGESTIONS[mode];
  }
};

/**
 * Transcription with fallback message using Pro model for better phonetic mapping
 */
export const transcribeAudio = async (
  base64Audio: string, 
  mimeType: string, 
  context?: string,
  language: 'ug' | 'en' = 'ug'
): Promise<string> => {
  try {
    const ai = getClient();
    
    const relevantChunks = context ? retrieveRelevantChunks(context, AiMode.COMPLETE, 4) : [];
    const ragContext = relevantChunks.length > 0 
      ? `\nAuthoritative Context:\n${relevantChunks.map(c => c.text).join('\n')}`
      : "";

    const isUyghur = language === 'ug';
    const systemInstruction = `You are a professional linguistic expert. Using advanced phonetic reasoning to transcribe Uyghur speech.
    ${isUyghur ? "Focus on standard Uyghur Arabic script." : ""}
    ${ragContext}`;

    let prompt = `Transcribe this audio ${isUyghur ? "into Uyghur Arabic script" : "into English"}.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Audio } },
          { text: prompt }
        ]
      },
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.0,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } // Instant transcription transcription response
      }
    });
    
    return response.text ? response.text.trim() : "";
  } catch (error) {
    console.error("Gemini Transcription Error:", error);
    return "[مۇلازىمېتىر ئۇلىنالمىدى] ئاۋازنى خەتكە ئايلاندۇرۇش مەغلۇپ بولدى. (Transcription unavailable: System is in offline mode or connection lost.)";
  }
};

export const extractTextFromPdf = async (file: File): Promise<string> => {
  try {
    const ai = getClient();
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "application/pdf", data: base64Data } },
          { text: "Extract all text verbatim, preserving line breaks. Use your advanced vision reasoning to ensure complex Uyghur ligatures are captured correctly." }
        ]
      }
    });
    return response.text ? response.text.trim() : "";
  } catch (error) {
    console.error("PDF Extraction Error:", error);
    throw new Error("I couldn't read this document. Please check your connection or file format.");
  }
};

export const submitFeedback = async (payload: FeedbackPayload): Promise<void> => {
  try {
    const current = getFeedbackHistory();
    const updated = [payload, ...current];
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(updated));
    saveFeedbackToPersistence(updated);
  } catch (e) {
    console.error("Failed to save local feedback", e);
  }
  return new Promise((resolve) => setTimeout(resolve, 300));
};

export const clearLearningData = () => {
  localStorage.removeItem(FEEDBACK_STORAGE_KEY);
  localStorage.removeItem(FEEDBACK_PERSISTENCE_KEY);
};