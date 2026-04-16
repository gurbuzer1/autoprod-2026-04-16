import OpenAI from "openai";
import { env } from "@/lib/env";

let openaiSingleton: OpenAI | null = null;

/**
 * Returns a singleton OpenAI client.
 */
export function getOpenAIClient(): OpenAI {
  if (!openaiSingleton) {
    openaiSingleton = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
    });
  }
  return openaiSingleton;
}
