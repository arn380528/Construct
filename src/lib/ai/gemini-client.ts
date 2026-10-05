/**
 * Server-only Gemini client factory.
 * NEVER import this file from client components.
 */
import { GoogleGenAI } from '@google/genai';

// Single constant for easy model swaps
export const GEMINI_MODEL = 'gemini-2.5-flash';

let _client: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (_client) return _client;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }

  _client = new GoogleGenAI({ apiKey });
  return _client;
}
