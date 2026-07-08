import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { AuditReport, CreatorProfile } from "@prisma/client";
import type { AuditAiOutput } from "../ai/types";
import type { TimelineProjection } from "../audit/projection";

/**
 * Audit report PDF (build brief §19): cover, creator summary, scorecard,
 * summary/diagnosis, bottlenecks, timeline, 14-day plan, content examples,
 * AI studio prompts, disclaimer.
 */

const styles = StyleSheet.create({
  page: { padding: 48, fontSize: 10, fontFamily: "Helvetica", color: "#1a1a2e", lineHeight: 1.5 },
  cover: { padding: 48, fontFamily: "Helvetica", justifyContent: "center", backgroundColor: "#101322", color: "#ffffff" },
  coverBrand: { fontSize: 14, letterSpacing: 2, color: "#8b8fa8", marginBottom: 16 },
  coverTitle: { fontSize: 32, fontFamily: "Helvetica-Bold", marginBottom: 8 },
  coverSub: { fontSize: 14, color: "#c3c6d4" },
  coverMeta: { fontSize: 10, color: "#8b8fa8", marginTop: 32 },
  h1: { fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 8, marginTop: 16, color: "#101322" },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 4, marginTop: 10 },
  body: { marginBottom: 6 },
  listItem: { marginBottom: 3, paddingLeft: 8 },
  scoreRow: { flexDirection: "row", justifyContent: "space-between", borderBottom: "1 solid #e2e4ec", paddingVertical: 4 },
  scoreValue: { fontFamily: "Helvetica-Bold" },
  tableRow: { flexDirection: "row", borderBottom: "1 solid #e2e4ec", paddingVertical: 4 },
  tableCellDay: { width: 40, fontFamily: "Helvetica-Bold" },
  tableCellTask: { flex: 1, paddingRight: 8 },
  tableCellFormat: { width: 80 },
  small: { fontSize: 8, color: "#5a5e72" },
  footer: { position: "absolute", bottom: 24, left: 48, right: 48, fontSize: 8, color: "#8b8fa8", textAlign: "center" },
});

type Props = {
  audit: AuditReport;
  profile: CreatorProfile;
  ai: AuditAiOutput;
  projection: TimelineProjection | null;
  generatedAt: Date;
};

const DISCLAIMER =
  "GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.";

function Footer() {
  return <Text style={styles.footer} fixed render={({ pageNumber }) => `GrowthLens audit — page ${pageNumber}`} />;
}

function Scenario({ label, s }: { label: string; s: TimelineProjection["currentPace"] }) {
  return (
    <View style={styles.body}>
      <Text style={styles.h2}>{label}</Text>
      <Text>
        {`~${s.monthlyGain.toLocaleString("en-GB")} per month — ${
          s.estimatedMonths === null ? "no estimate at this pace" : `estimated ${s.estimatedMonths} months`
        }`}
      </Text>
      <Text style={styles.small}>Assumes: {s.assumptions.join("; ")}</Text>
    </View>
  );
}

function AuditPdfDocument({ audit, profile, ai, projection, generatedAt }: Props) {
  const scores: [string, number | null][] = [
    ["Overall", audit.overallScore],
    ["Content consistency", audit.contentConsistencyScore],
    ["Engagement quality", audit.engagementQualityScore],
    ["Reels performance", audit.reelsPerformanceScore],
    ["Profile conversion", audit.profileConversionScore],
    ["Niche clarity", audit.nicheClarityScore],
    ["Monetisation readiness", audit.monetisationReadinessScore],
  ];

  return (
    <Document title={`GrowthLens audit — @${profile.handle}`} author="GrowthLens">
      <Page size="A4" style={styles.cover}>
        <Text style={styles.coverBrand}>GROWTHLENS</Text>
        <Text style={styles.coverTitle}>Instagram Growth Audit</Text>
        <Text style={styles.coverSub}>@{profile.handle}</Text>
        <Text style={styles.coverMeta}>
          Generated {generatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          {"\n"}
          {DISCLAIMER}
        </Text>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Creator summary</Text>
        <Text style={styles.body}>Handle: @{profile.handle}</Text>
        <Text style={styles.body}>Niche: {profile.niche}</Text>
        {profile.targetAudience ? <Text style={styles.body}>Audience: {profile.targetAudience}</Text> : null}
        {profile.currentFollowerCount != null ? (
          <Text style={styles.body}>Followers: {profile.currentFollowerCount.toLocaleString("en-GB")}</Text>
        ) : null}
        {profile.primaryGoal ? <Text style={styles.body}>Main goal: {profile.primaryGoal}</Text> : null}

        <Text style={styles.h1}>Scorecard</Text>
        {scores.map(([label, value]) => (
          <View key={label} style={styles.scoreRow}>
            <Text>{label}</Text>
            <Text style={styles.scoreValue}>{value ?? "—"} / 100</Text>
          </View>
        ))}

        <Text style={styles.h1}>Executive summary</Text>
        <Text style={styles.body}>{ai.executiveSummary}</Text>

        <Text style={styles.h1}>Growth diagnosis</Text>
        <Text style={styles.body}>{ai.diagnosis}</Text>
        <Footer />
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Key bottlenecks</Text>
        {ai.bottlenecks.map((b, i) => (
          <View key={i} style={styles.body}>
            <Text style={styles.h2}>
              {i + 1}. {b.bottleneck} ({b.severity})
            </Text>
            <Text>Evidence: {b.evidence}</Text>
            <Text>Fix: {b.fix}</Text>
          </View>
        ))}

        {projection ? (
          <View>
            <Text style={styles.h1}>Timeline projection — {projection.goal}</Text>
            <Text style={styles.body}>
              {`Current ${projection.currentValue.toLocaleString("en-GB")} → target ${projection.targetValue.toLocaleString("en-GB")} (gap ${projection.gap.toLocaleString("en-GB")}). Confidence: ${projection.confidence}.`}
            </Text>
            <Scenario label="Current pace" s={projection.currentPace} />
            <Scenario label="Conservative" s={projection.conservative} />
            <Scenario label="Realistic" s={projection.realistic} />
            <Scenario label="Aggressive" s={projection.aggressive} />
            <Text style={styles.small}>{projection.disclaimer}</Text>
          </View>
        ) : null}
        <Footer />
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>14-day action plan</Text>
        {ai.actionPlan14Days.map((d) => (
          <View key={d.day} style={styles.tableRow}>
            <Text style={styles.tableCellDay}>Day {d.day}</Text>
            <View style={styles.tableCellTask}>
              <Text>{d.task}</Text>
              <Text style={styles.small}>
                Example: {d.example} — success: {d.successMetric}
              </Text>
            </View>
            <Text style={styles.tableCellFormat}>{d.format}</Text>
          </View>
        ))}
        <Footer />
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Hooks</Text>
        {ai.contentExamples.hooks.map((h, i) => (
          <Text key={i} style={styles.listItem}>
            • {h}
          </Text>
        ))}

        <Text style={styles.h1}>Reel scripts</Text>
        {ai.contentExamples.reelScripts.map((s, i) => (
          <View key={i} style={styles.body}>
            <Text style={styles.h2}>{s.title}</Text>
            <Text>Hook: {s.hook}</Text>
            <Text>{s.script}</Text>
            <Text style={styles.small}>Shots: {s.shotList.join(" · ")}</Text>
            <Text style={styles.small}>
              Caption: {s.caption} — CTA: {s.cta}
            </Text>
          </View>
        ))}

        <Text style={styles.h1}>Carousel outlines</Text>
        {ai.contentExamples.carouselOutlines.map((c, i) => (
          <View key={i} style={styles.body}>
            <Text style={styles.h2}>{c.title}</Text>
            {c.slides.map((slide, j) => (
              <Text key={j} style={styles.listItem}>
                {j + 1}. {slide}
              </Text>
            ))}
            <Text style={styles.small}>Caption: {c.caption}</Text>
          </View>
        ))}

        <Text style={styles.h1}>Story ideas</Text>
        {ai.contentExamples.storyIdeas.map((s, i) => (
          <Text key={i} style={styles.listItem}>
            • {s}
          </Text>
        ))}
        <Footer />
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>AI studio prompts</Text>
        <Text style={styles.h2}>Video prompts</Text>
        {ai.aiStudioPrompts.videoPrompts.map((p, i) => (
          <Text key={i} style={styles.listItem}>
            • {p}
          </Text>
        ))}
        <Text style={styles.h2}>Image prompts</Text>
        {ai.aiStudioPrompts.imagePrompts.map((p, i) => (
          <Text key={i} style={styles.listItem}>
            • {p}
          </Text>
        ))}
        <Text style={styles.h2}>Editing instructions</Text>
        {ai.aiStudioPrompts.editingInstructions.map((p, i) => (
          <Text key={i} style={styles.listItem}>
            • {p}
          </Text>
        ))}

        <Text style={styles.h1}>Disclaimer</Text>
        <Text style={styles.body}>{ai.disclaimer || DISCLAIMER}</Text>
        <Text style={styles.small}>
          Generated {generatedAt.toISOString()} — report ID {audit.id}
        </Text>
        <Footer />
      </Page>
    </Document>
  );
}

export async function renderAuditPdf(props: Props): Promise<Buffer> {
  return renderToBuffer(<AuditPdfDocument {...props} />);
}

export function auditPdfFileName(handle: string, generatedAt: Date): string {
  const date = generatedAt.toISOString().slice(0, 10);
  const safeHandle = handle.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  return `growthlens-audit-${safeHandle}-${date}.pdf`;
}
