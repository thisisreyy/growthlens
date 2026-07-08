import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "growthlens" });

export const EVENTS = {
  auditGenerate: "audit/generate.requested",
  instagramSync: "instagram/sync.requested",
} as const;
