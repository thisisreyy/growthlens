import { db } from "./db";
import { env } from "./env";
import { logger } from "./logger";

/**
 * Feature flags: environment variables provide the default, a DB row (set
 * from the admin dashboard) overrides it. Unknown flags default to false.
 */

export const FLAG_KEYS = ["ENABLE_INSTAGRAM_OAUTH"] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];

function envDefault(key: FlagKey): boolean {
  switch (key) {
    case "ENABLE_INSTAGRAM_OAUTH":
      return env.enableInstagramOauth;
  }
}

export async function isFlagEnabled(key: FlagKey): Promise<boolean> {
  try {
    const row = await db.featureFlag.findUnique({ where: { key } });
    if (row) return row.enabled;
  } catch (e) {
    logger.warn("Feature flag lookup failed, using env default", { key, error: String(e) });
  }
  return envDefault(key);
}

export async function setFlag(key: FlagKey, enabled: boolean): Promise<void> {
  await db.featureFlag.upsert({
    where: { key },
    update: { enabled },
    create: { key, enabled },
  });
}

export async function getAllFlags(): Promise<{ key: FlagKey; enabled: boolean; source: "db" | "env" }[]> {
  const rows = await db.featureFlag.findMany().catch(() => []);
  return FLAG_KEYS.map((key) => {
    const row = rows.find((r) => r.key === key);
    return row ? { key, enabled: row.enabled, source: "db" as const } : { key, enabled: envDefault(key), source: "env" as const };
  });
}
