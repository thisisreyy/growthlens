import OpenAI from "openai";
import type { ZodType } from "zod";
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

const MODEL = "gpt-4o-2024-08-06";

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private client: OpenAI;

  constructor() {
    if (!env.openaiApiKey) {
      throw new ApiError("AI_PROVIDER_ERROR", "OPENAI_API_KEY is not configured.");
    }
    this.client = new OpenAI({ apiKey: env.openaiApiKey });
  }

  private async generateJson<T>(system: string, user: string, schema: ZodType<T>): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${system}\n\nRespond with a single JSON object only.` },
        { role: "user", content: user },
      ],
    });
    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new ApiError("AI_PROVIDER_ERROR", "AI returned an empty response.");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new ApiError("AI_PROVIDER_ERROR", "AI returned invalid JSON.");
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new ApiError("AI_PROVIDER_ERROR", "AI output failed schema validation.", {
        details: parsed.error.flatten(),
      });
    }
    return parsed.data;
  }

  async generateAudit(input: AuditInput): Promise<AuditAiOutput> {
    const schemaHint = `The JSON must match this TypeScript shape exactly:\n${AUDIT_OUTPUT_SHAPE}`;
    return this.generateJson(
      `${AUDIT_SYSTEM_PROMPT}\n\n${schemaHint}`,
      buildAuditUserPrompt(input),
      auditAiOutputSchema,
    );
  }

  async generateStudioAsset(input: StudioAssetInput): Promise<StudioOutput> {
    const schemaHint =
      "The JSON must have exactly these keys: title (string), primary (string), variations (string[]), usageTips (string[]).";
    return this.generateJson(
      `${STUDIO_SYSTEM_PROMPT}\n\n${schemaHint}`,
      buildStudioUserPrompt(input),
      studioOutputSchema,
    );
  }
}

const AUDIT_OUTPUT_SHAPE = `{
  scores: { overall: number; contentConsistency: number; engagementQuality: number; reelsPerformance: number; profileConversion: number; nicheClarity: number; monetisationReadiness: number }, // integers 0-100
  executiveSummary: string,
  diagnosis: string,
  strengths: string[],
  weaknesses: string[],
  bottlenecks: { bottleneck: string; evidence: string; severity: "low" | "medium" | "high"; fix: string }[],
  topContentPatterns: string[],
  weakContentPatterns: string[],
  recommendedContentPillars: { pillar: string; rationale: string; exampleIdeas: string[] }[],
  scenarioAssumptions: { conservative: string[]; realistic: string[]; aggressive: string[] },
  actionPlan14Days: { day: number; task: string; format: string; example: string; successMetric: string }[],
  contentExamples: {
    hooks: string[],
    reelScripts: { title: string; hook: string; script: string; shotList: string[]; caption: string; cta: string }[],
    carouselOutlines: { title: string; slides: string[]; caption: string }[],
    storyIdeas: string[]
  },
  aiStudioPrompts: { videoPrompts: string[]; imagePrompts: string[]; editingInstructions: string[] },
  dataLimitations: string[],
  disclaimer: string
}`;
