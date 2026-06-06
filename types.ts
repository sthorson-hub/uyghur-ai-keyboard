import React from 'react';

export enum AppTab {
  WRITE = 'WRITE',
  GRAMMAR = 'GRAMMAR',
  HISTORY = 'HISTORY',
}

export enum AiMode {
  COMPLETE = 'COMPLETE',
  CORRECT = 'CORRECT',
  TRANSLATE = 'TRANSLATE'
}

export interface Suggestion {
  id: string;
  text: string;
  explanation?: string;
}

export interface HistoryEntry {
  id: string;
  text: string;
  timestamp: number;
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

export interface ReferenceChunk {
  id: string;
  text: string;
  metadata: {
    source: string;
    language: string;
    script: string;
    level: string;
    style: string;
    role: string;
    weight: number;
    chunkType?: 'short' | 'long';
  };
}
