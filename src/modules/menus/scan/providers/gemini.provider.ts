import { GoogleGenerativeAI } from '@google/generative-ai';
import { IMenuScanProvider } from './interface';
import { MenuScanResult } from '../types';
import { MENU_EXTRACTION_PROMPT } from '../prompt';
import { parseJsonResponse } from '../response-parser';

const DEFAULT_MODEL_NAME = 'gemini-2.5-flash';
const DEFAULT_FALLBACK_MODEL_NAME = 'gemini-1.0';
const DEFAULT_RETRY_COUNT = 3;
const DEFAULT_RETRY_DELAY_MS = 1000;
const DEFAULT_RETRY_BACKOFF = 2;

export class GeminiMenuScanProvider implements IMenuScanProvider {
  readonly name = 'gemini';
  private readonly genAI: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private isRetryableError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    const message = error.message.toLowerCase();
    return (
      message.includes('503') ||
      message.includes('500') ||
      message.includes('429') ||
      message.includes('service unavailable') ||
      message.includes('high demand') ||
      message.includes('rate limit') ||
      message.includes('timeout')
    );
  }

  private getGenerativeModel(modelName: string) {
    return this.genAI.getGenerativeModel({
      model: modelName,
      generationConfig: { maxOutputTokens: 65536, temperature: 0, responseMimeType: 'application/json' },
    });
  }

  async scan(imageBase64: string, mimeType: string): Promise<MenuScanResult> {
    const primaryModelName = process.env.GEMINI_MODEL ?? DEFAULT_MODEL_NAME;
    const fallbackModelName = process.env.GEMINI_FALLBACK_MODEL ?? DEFAULT_FALLBACK_MODEL_NAME;
    const maxAttempts = Number(process.env.GEMINI_RETRY_COUNT ?? DEFAULT_RETRY_COUNT);
    const initialDelay = Number(process.env.GEMINI_RETRY_DELAY_MS ?? DEFAULT_RETRY_DELAY_MS);
    const backoffFactor = Number(process.env.GEMINI_RETRY_BACKOFF ?? DEFAULT_RETRY_BACKOFF);
    const requestPayload = [
      { inlineData: { data: imageBase64, mimeType: mimeType || 'image/jpeg' } },
      MENU_EXTRACTION_PROMPT,
    ];

    const executeScan = async (modelName: string): Promise<MenuScanResult> => {
      let retryDelay = initialDelay;
      let lastError: unknown;

      const model = this.getGenerativeModel(modelName);

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
          const result = await model.generateContent(requestPayload);
          const raw = await result.response.text();
          return parseJsonResponse(raw);
        } catch (error) {
          lastError = error;
          if (attempt === maxAttempts || !this.isRetryableError(error)) {
            break;
          }

          await this.sleep(retryDelay);
          retryDelay *= backoffFactor;
        }
      }

      throw lastError ?? new Error('Unknown Gemini menu scan error');
    };

    try {
      return await executeScan(primaryModelName);
    } catch (primaryError) {
      if (fallbackModelName && fallbackModelName !== primaryModelName) {
        try {
          return await executeScan(fallbackModelName);
        } catch (fallbackError) {
          throw fallbackError instanceof Error ? fallbackError : new Error('Gemini fallback scan failed');
        }
      }

      throw primaryError instanceof Error ? primaryError : new Error('Gemini menu scan failed');
    }
  }
}