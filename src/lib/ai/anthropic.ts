import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { env } from "../env";
import { ApiError } from "../errors";
import { AUDIT_SYSTEM_PROMPT, STUDIO_SYSTEM_PROMPT, buildAuditUserPrompt, buildStudioUserPrompt } from "./prompts";
import {
  auditAiOutputSchema,
  studioOutputSchema,
  type AIProvider,
  type AuditAiOutput,
  type AuditInput,
  type StudioAssetInput,
  type StudioOutput,
} from "./types";

const MODEL = "claude-opus-4-8";

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private client: Anthropic;

  constructor() {
    if (!env.anthropicApiKey) {
      throw new ApiError("AI_PROVIDER_ERROR", "ANTHROPIC_API_KEY is not configured.");
    }
    this.client = new Anthropic({ apiKey: env.anthropicApiKey });
  }

  async generateAudit(input: AuditInput): Promise<AuditAiOutput> {
    const response = await this.client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      system: AUDIT_SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildAuditUserPrompt(input) }],
      output_config: { format: zodOutputFormat(auditAiOutputSchema) },
    });
    if (!response.parsed_output) {
      throw new ApiError("AI_PROVIDER_ERROR", "AI returned no structured audit output.", {
        details: { stopReason: response.stop_reason },
      });
    }
    return response.parsed_output;
  }

  async generateStudioAsset(input: StudioAssetInput): Promise<StudioOutput> {
    const response = await this.client.messages.parse({
      model: MODEL,
      max_tokens: 4096,
      thinking: { type: "adaptive" },
      system: STUDIO_SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildStudioUserPrompt(input) }],
      output_config: { format: zodOutputFormat(studioOutputSchema) },
    });
    if (!response.parsed_output) {
      throw new ApiError("AI_PROVIDER_ERROR", "AI returned no structured studio output.", {
        details: { stopReason: response.stop_reason },
      });
    }
    return response.parsed_output;
  }
}
