import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { INTAKE_JSON_SCHEMA } from './schema';
import { INTAKE_API_MODEL, LLM_TIMEOUT_MS, MAX_OUTPUT_TOKENS } from './limits';

export interface LlmResult {
  text: string;
  /** Tokens Google says it billed. Null if the answer carried no usage figures. */
  inputTokens: number | null;
  /** Visible output plus hidden "thinking" tokens, because both are billed as output. */
  outputTokens: number | null;
}

/** The one thing the pipeline needs from an LLM. Tests replace it with a fake. */
export type LlmClient = (args: { system: string; user: string; signal: AbortSignal }) => Promise<LlmResult>;

/** Calls Gemini with JSON-schema output, thinking at the minimum, one attempt only (no hidden retries). */
export function createGeminiClient(apiKey: string): LlmClient {
  const ai = new GoogleGenAI({ apiKey });

  return async ({ system, user, signal }) => {
    const response = await ai.models.generateContent({
      model: INTAKE_API_MODEL,
      contents: user,
      config: {
        systemInstruction: system,
        responseMimeType: 'application/json',
        responseJsonSchema: INTAKE_JSON_SCHEMA,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        abortSignal: signal,
        // Our own timer (LLM_TIMEOUT_MS) fires first. This one is only a backstop.
        httpOptions: { timeout: LLM_TIMEOUT_MS + 2000, retryOptions: { attempts: 1 } },
      },
    });

    const usage = response.usageMetadata;
    const knowsUsage = usage?.promptTokenCount !== undefined && usage?.candidatesTokenCount !== undefined;
    return {
      text: response.text ?? '',
      inputTokens: knowsUsage ? (usage?.promptTokenCount ?? 0) : null,
      outputTokens: knowsUsage ? (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0) : null,
    };
  };
}
