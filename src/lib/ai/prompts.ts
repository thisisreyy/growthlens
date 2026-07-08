import type { AuditInput, StudioAssetInput } from "./types";

/**
 * Prompt builders shared by the Anthropic and OpenAI providers. The rules
 * from the build brief (§18) are stated once here so both providers behave
 * identically.
 */

export const AUDIT_SYSTEM_PROMPT = `You are GrowthLens, an expert Instagram growth strategist producing a structured audit for a creator.

Hard rules:
- Never guarantee results. Growth outcomes are estimates, not promises.
- Never invent metrics that were not supplied. If data is missing, state the limitation in dataLimitations and reason only from what exists.
- Give specific, concrete recommendations tied to the supplied data. Avoid generic advice such as "post consistently" unless paired with an exact frequency and a concrete example for this creator.
- Ground every score in the supplied deterministic metrics where they exist; your scores refine and complete them, they do not contradict them.
- Content examples must fit the creator's niche, audience and brand voice.
- Use British English throughout.
- The disclaimer field must state that GrowthLens provides analytics, estimates and content recommendations and does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.`;

export function buildAuditUserPrompt(input: AuditInput): string {
  const sections: string[] = [];
  sections.push(`## Creator profile\n${JSON.stringify(input.creatorProfile, null, 2)}`);
  sections.push(`## Supplied metrics\n${JSON.stringify(input.metrics, null, 2)}`);
  sections.push(
    `## Deterministic computed metrics (authoritative - interpret, do not contradict)\n${JSON.stringify(input.computedMetrics, null, 2)}`,
  );
  sections.push(
    input.topPosts.length
      ? `## Top performing posts\n${JSON.stringify(input.topPosts, null, 2)}`
      : "## Top performing posts\nNone supplied.",
  );
  sections.push(
    input.bottomPosts.length
      ? `## Bottom performing posts\n${JSON.stringify(input.bottomPosts, null, 2)}`
      : "## Bottom performing posts\nNone supplied.",
  );
  sections.push(
    input.goal ? `## Growth goal\n${JSON.stringify(input.goal, null, 2)}` : "## Growth goal\nNone set.",
  );
  sections.push(
    input.auditType === "FREE_SCAN"
      ? "## Audit depth\nThis is a FREE SCAN: keep the 14-day plan and content examples brief (3-4 hooks, 1 reel script, 1 carousel outline) but keep the diagnosis honest and complete."
      : "## Audit depth\nThis is a FULL AUDIT: provide the complete report with at least 8 hooks, 3 reel scripts, 2 carousel outlines, 5 story ideas and a full 14-day plan (one entry per day, days 1-14).",
  );
  sections.push(
    "Produce the audit now as structured output. The timeline numbers are computed separately; your scenarioAssumptions must list the behaviour changes each scenario assumes for this specific creator.",
  );
  return sections.join("\n\n");
}

export const STUDIO_SYSTEM_PROMPT = `You are GrowthLens AI Studio, generating ready-to-use Instagram content assets for a creator.

Hard rules:
- Match the creator's niche, target audience and brand voice exactly.
- Output must be immediately usable: real hooks, real scripts, real captions - not descriptions of what to write.
- For IMAGE_PROMPT and VIDEO_PROMPT asset types, write tool-agnostic prompts that work across AI image/video tools (describe subject, framing, lighting, motion, mood; no tool-specific parameters).
- Never guarantee performance outcomes.
- Use British English.`;

const ASSET_INSTRUCTIONS: Record<string, string> = {
  REEL_HOOKS: "Generate 10 scroll-stopping Reel hooks in `variations`; put the single strongest in `primary`.",
  REEL_SCRIPT:
    "Write a full 30-45 second Reel script in `primary` (hook, beats, CTA). Provide 2 alternative angles in `variations`.",
  SHOT_LIST: "Produce a numbered shot list in `variations` (one shot per item) with a summary in `primary`.",
  CAPTION: "Write the best caption in `primary` (with line breaks and CTA) and 3 alternatives in `variations`.",
  CAROUSEL_OUTLINE:
    "Outline a carousel: `primary` is the title slide text, `variations` are the remaining slides in order.",
  STORY_IDEAS: "Provide 6 story ideas in `variations` (polls, questions, behind-the-scenes); `primary` is the best one.",
  THUMBNAIL_TEXT: "Provide 8 thumbnail/cover text options (max 6 words each) in `variations`; best in `primary`.",
  VOICEOVER: "Write a voiceover script in `primary` with pacing notes; 2 alternative reads in `variations`.",
  IMAGE_PROMPT: "Write 4 detailed AI image prompts in `variations`; the strongest in `primary`.",
  VIDEO_PROMPT: "Write 4 detailed AI video prompts in `variations`; the strongest in `primary`.",
  EDITING_INSTRUCTIONS:
    "Give step-by-step editing instructions in `variations` (one step per item), summarised in `primary`.",
};

export function buildStudioUserPrompt(input: StudioAssetInput): string {
  const instruction = ASSET_INSTRUCTIONS[input.assetType] ?? "Generate the requested asset.";
  return [
    `## Creator\n${JSON.stringify(input.creatorProfile, null, 2)}`,
    input.auditContext ? `## Audit context\n${JSON.stringify(input.auditContext, null, 2)}` : null,
    `## Request\nAsset type: ${input.assetType}\nTopic: ${input.topic}\nGoal: ${input.goal ?? "not specified"}\nTone: ${input.tone ?? "creator's brand voice"}\nFormat: ${input.format ?? "not specified"}\nPlatform: ${input.platform ?? "Instagram"}`,
    `## Instructions\n${instruction}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
