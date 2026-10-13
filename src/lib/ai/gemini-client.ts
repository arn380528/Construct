/**
 * Server-only Gemini client factory.
 * NEVER import this file from client components.
 */
import { GoogleGenAI } from '@google/genai';

// Fast, structured-output capable models that are actively supported
export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];

let _client: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (_client) return _client;

  const rawKey = process.env.GEMINI_API_KEY || '';
  const apiKey = rawKey.split('#')[0].trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }

  _client = new GoogleGenAI({ apiKey });
  return _client;
}
