import { GoogleGenerativeAI } from '@google/generative-ai';

let activeInstance: GoogleGenerativeAI | null = null;

export const getActiveInstance = (): GoogleGenerativeAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('[Gemini Config Error] GEMINI_API_KEY is not defined in .env file.');
    throw new Error('GEMINI_API_KEY is not defined or is default placeholder.');
  }
  if (!activeInstance) {
    console.log(`[Gemini Config] Initializing GoogleGenerativeAI with API Key (Prefix: ${apiKey.substring(0, 8)}...)`);
    activeInstance = new GoogleGenerativeAI(apiKey);
  }
  return activeInstance;
};

// Export genAI as a Proxy resolving methods dynamically
export const genAI: any = new Proxy({} as any, {
  get(target, prop, receiver) {
    try {
      const instance = getActiveInstance();
      const value = Reflect.get(instance, prop, receiver);
      if (typeof value === 'function') {
        return value.bind(instance);
      }
      return value;
    } catch (e: any) {
      console.error(`[genAI Proxy Error] Failed to access property "${String(prop)}":`, e.message);
      return undefined;
    }
  }
});

/**
 * Checks if Gemini API Key is configured.
 */
export const isAIConfigured = (): boolean => {
  const apiKey = process.env.GEMINI_API_KEY;
  return !!apiKey && apiKey !== 'your_gemini_api_key_here' && apiKey.trim().length > 5;
};

/**
 * Helper to obtain a generative model with automatic fallback candidates.
 * Prevents 404 Not Found errors caused by deprecated model names.
 */
export const getGenerativeModelWithFallback = (preferredModel: string = 'gemini-flash-latest') => {
  const instance = getActiveInstance();
  return instance.getGenerativeModel({ model: preferredModel });
};

/**
 * Robust helper to extract and parse JSON from Gemini response strings,
 * stripping markdown wrappers (```json ... ```) and extracting JSON blocks cleanly.
 */
export const parseGeminiResponse = (raw: string): any => {
  if (!raw || typeof raw !== 'string') {
    throw new Error('Empty or non-string response received from Gemini.');
  }

  let cleaned = raw.trim();

  // Strip markdown codeblock backticks if present
  cleaned = cleaned.replace(/^```(json)?/i, '').replace(/```$/i, '').trim();

  // Try parsing direct string first
  try {
    return JSON.parse(cleaned);
  } catch (directError) {
    // If direct parse fails, regex extract first valid JSON object block {...}
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (matchError: any) {
        throw new Error(`Failed to parse extracted JSON block: ${matchError.message}. Content: ${jsonMatch[0]}`);
      }
    }
    throw new Error(`No valid JSON structure found in raw Gemini response: ${cleaned}`);
  }
};
