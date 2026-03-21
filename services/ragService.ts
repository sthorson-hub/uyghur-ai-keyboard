import { ReferenceChunk, AiMode } from "../types";

const RAG_STORAGE_KEY = 'uyghur_rag_knowledge_base_v1';

// 1. Chunking Configuration
const SHORT_CHUNK_LENGTH = 150; // For suggestions
const LONG_CHUNK_LENGTH = 600;  // For grammar analysis
const MIN_CHUNK_LENGTH = 30;

/**
 * Step 1: Intelligent Chunking with Dynamic Length
 */
const chunkText = (text: string, maxLength: number): string[] => {
  const chunks: string[] = [];
  const paragraphs = text.split(/\n\s*\n/);

  for (const para of paragraphs) {
    const cleanPara = para.trim();
    if (!cleanPara) continue;

    if (cleanPara.length <= maxLength) {
      chunks.push(cleanPara);
    } else {
      // Split by Uyghur/Arabic punctuation
      const sentences = cleanPara.match(/[^.?!؟。]+[.?!؟。]+/g) || [cleanPara];
      let currentChunk = "";
      for (const sentence of sentences) {
        if ((currentChunk + sentence).length > maxLength && currentChunk.length > MIN_CHUNK_LENGTH) {
          chunks.push(currentChunk.trim());
          currentChunk = sentence;
        } else {
          currentChunk += " " + sentence;
        }
      }
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
    }
  }
  return chunks;
};

/**
 * Step 2: Tagging & Storage (Multi-Scale Ingestion)
 */
export const ingestReferenceMaterial = (rawText: string, sourceName: string = 'diadict'): number => {
  // Create both short and long chunks for the same material
  const shortChunks = chunkText(rawText, SHORT_CHUNK_LENGTH);
  const longChunks = chunkText(rawText, LONG_CHUNK_LENGTH);
  
  const createReferenceChunk = (text: string, type: 'short' | 'long', idx: number): ReferenceChunk => ({
    id: `${sourceName}-${Date.now()}-${type}-${idx}`,
    text: text,
    metadata: {
      source: sourceName,
      language: "uyghur",
      script: "arabic",
      level: "advanced",
      style: "idiomatic",
      role: "grammar_authority",
      weight: 0.2,
      chunkType: type
    }
  });

  const newReferenceChunks: ReferenceChunk[] = [
    ...shortChunks.map((text, idx) => createReferenceChunk(text, 'short', idx)),
    ...longChunks.map((text, idx) => createReferenceChunk(text, 'long', idx))
  ];

  const existing = getReferenceChunks();
  const updated = [...existing, ...newReferenceChunks];
  
  try {
    localStorage.setItem(RAG_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Storage quota exceeded", e);
    throw new Error("Local storage full.");
  }
  
  return newReferenceChunks.length;
};

export const getReferenceChunks = (): ReferenceChunk[] => {
  if (typeof window === 'undefined') return [];
  try {
    const item = localStorage.getItem(RAG_STORAGE_KEY);
    return item ? JSON.parse(item) : [];
  } catch (e) {
    return [];
  }
};

/**
 * NEW: Export for Mobile Sync
 * Converts chunks into a compact JSON format for native AppGroups/SharedPreferences.
 */
export const exportForMobileSync = () => {
  const chunks = getReferenceChunks();
  const exportData = {
    version: 2, // Bump version
    lastUpdated: Date.now(),
    chunks: chunks.map(c => ({ 
      t: c.text, 
      s: c.metadata.source,
      ct: c.metadata.chunkType // Export chunk type
    }))
  };
  return JSON.stringify(exportData);
};

export const clearReferenceMaterial = () => {
  localStorage.removeItem(RAG_STORAGE_KEY);
};

/**
 * Step 3: Retrieval Logic with Mode Awareness & Dynamic Chunk Selection
 */
export const retrieveRelevantChunks = (userInput: string, mode: AiMode, limit: number = 3): ReferenceChunk[] => {
  const allChunks = getReferenceChunks();
  if (allChunks.length === 0) return [];

  // Determine target chunk type based on AiMode
  // COMPLETE (suggestions) -> short chunks for speed and focus
  // CORRECT/TRANSLATE -> long chunks for context and grammar analysis
  const targetType = (mode === AiMode.COMPLETE) ? 'short' : 'long';
  
  // Filter chunks by type, falling back to all if no typed chunks exist (legacy support)
  const chunks = allChunks.some(c => c.metadata.chunkType) 
    ? allChunks.filter(c => c.metadata.chunkType === targetType)
    : allChunks;

  const tokens = userInput.split(/[\s,.،؛؟!()«»"\-]+/).filter(t => t.length > 2);
  if (tokens.length === 0) return [];

  const scored = chunks.map(chunk => {
    let score = 0;
    tokens.forEach(token => {
      if (chunk.text.includes(token)) score += 1;
    });

    // Apply mode-specific multipliers to enhance contextual relevance
    if (score > 0) {
      // For Correction mode, prioritize authoritative grammar sources
      if (mode === AiMode.CORRECT && chunk.metadata.role === 'grammar_authority') {
        score *= 2.0;
      }
      
      // For Autocomplete or Translation, prioritize natural idiomatic expressions
      if ((mode === AiMode.COMPLETE || mode === AiMode.TRANSLATE) && chunk.metadata.style === 'idiomatic') {
        score *= 1.5;
      }

      // Add small weight based on predefined metadata weights
      score += (chunk.metadata.weight || 0);
    }

    return { chunk, score };
  });

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => s.chunk);
};