import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createXai } from "@ai-sdk/xai";

export type AIProviderName = "gemini" | "grok" | "openai";

export type ProviderConfig = {
  provider: AIProviderName;
  apiKey: string;
  model: string;
};

export function getLanguageModel(config: ProviderConfig) {
  if (!config.apiKey) throw new Error("API key belum diisi.");

  switch (config.provider) {
    case "gemini":
      return createGoogleGenerativeAI({ apiKey: config.apiKey })(config.model);
    case "grok":
      return createXai({ apiKey: config.apiKey })(config.model);
    case "openai":
      return createOpenAI({ apiKey: config.apiKey })(config.model);
    default:
      throw new Error("Provider AI tidak dikenal.");
  }
}
