import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { generateAudit } from "@/inngest/functions/generate-audit";
import { instagramSync } from "@/inngest/functions/instagram-sync";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [generateAudit, instagramSync],
});
