import { env } from "../env";
import { AnthropicProvider } from "./anthropic";
import { MockProvider } from "./mock";
import { OpenAIProvider } from "./openai";
import type { AIProvider } from "./types";

let provider: AIProvider | null = null;

/** Provider is selected by AI_PROVIDER (anthropic | openai | mock). */
export function getAIProvider(): AIProvider {
  if (provider) return provider;
  switch (env.aiProvider) {
    case "anthropic":
      provider = new AnthropicProvider();
      break;
    case "openai":
      provider = new OpenAIProvider();
      break;
    default:
      provider = new MockProvider();
      break;
  }
  return provider;
}

export type { AIProvider } from "./types";
