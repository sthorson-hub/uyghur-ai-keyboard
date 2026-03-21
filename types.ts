import React from 'react';

export enum AppTab {
  EDITOR = 'EDITOR',
  ARCHITECTURE = 'ARCHITECTURE',
  LEARNING = 'LEARNING',
  ABOUT = 'ABOUT'
}

export enum AiMode {
  COMPLETE = 'COMPLETE',
  CORRECT = 'CORRECT',
  TRANSLATE = 'TRANSLATE'
}

export enum SimulatedApp {
  IMESSAGE = 'IMESSAGE',
  WHATSAPP = 'WHATSAPP',
  WECHAT = 'WECHAT',
  MESSENGER = 'MESSENGER'
}

export interface Suggestion {
  id: string; // Added ID for tracking feedback
  text: string;
  explanation?: string;
}

export interface ArchitectureNode {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

export enum FeedbackType {
  POSITIVE = 'POSITIVE',
  NEGATIVE = 'NEGATIVE',
  USED = 'USED'
}

export interface FeedbackPayload {
  suggestionId: string;
  suggestionText: string;
  originalInput: string;
  type: FeedbackType;
  timestamp: number;
}

// --- RAG Interfaces ---

export interface ReferenceChunk {
  id: string;
  text: string;
  metadata: {
    source: string;
    language: string; // 'uyghur'
    script: string; // 'arabic'
    level: string; // 'advanced'
    style: string; // 'idiomatic'
    role: string; // 'grammar_authority'
    weight: number; // 0.2
    chunkType?: 'short' | 'long'; // Added for dynamic retrieval
  };
}