"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AuditScreen, GoalScreen, InsightsScreen, PhoneFrame, PlanScreen, ProfileScreen } from "./phone";

/**
 * One continuous scroll story: the hero and the four product steps share a
 * single pinned viewport. The iPhone is the through-line. It swaps sides,
 * tilts and changes screens in lockstep with scroll position.
 */

type Step = {
  kicker: string;
  title: string;
  body: string;
  screen: React.ComponentType;
  window: [number, number];
  side: "left" | "right";
};

const HERO_END = 0.14;

const STEPS: Step[] = [
  {
    kicker: "Step 1",
    title: "Import your insights",
    body: "Copy the numbers straight from your Instagram insights: reach, saves, follower history, posting rhythm. No password, no scraping. Your data stays yours.",
    screen: InsightsScreen,
    window: [0.14, 0.35],
    side: "right",
  },
  {
    kicker: "Step 2",
    title: "Set a real goal",
    body: "Tell GrowthLens where you want to be: 50,000 followers, a stronger engagement rate, monetisation readiness. Every audit measures against it.",
    screen: GoalScreen,
    window: [0.35, 0.56],
    side: "left",
  },
  {
    kicker: "Step 3",
    title: "Get your audit",
    body: "Six health scores computed from your actual numbers, the bottlenecks holding you back, and three honest timeline scenarios. Estimates, never promises.",
    screen: AuditScreen,
    window: [0.56, 0.77],
    side: "right",
  },
  {
    kicker: "Step 4",
    title: "Execute the plan",
    body: "A 14-day action plan with hooks, Reel scripts and carousel outlines written for your niche and voice, plus prompts for any AI tool you already use.",
    screen: PlanScreen,
    window: [0.77, 1],
    side: "left",
  },
];

/* Keyframes for the phone. Values hold inside each phase and travel between them. */
const PHONE_T = [0, 0.1, 0.17, 0.31, 0.38, 0.52, 0.59, 0.73, 0.8, 1];
const PHONE_X = ["21vw", "21vw", "-21vw", "-21vw", "21vw", "21vw", "-21vw", "-21vw", "21vw", "21vw"];
const PHONE_R = [0, 0, 5, 5, -5, -5, 5, 5, -5, -5];
const PHONE_S = [1, 1, 0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.94];

export function ScrollStory() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, mass: 0.35 });

  const phoneX = useTransform(progress, PHONE_T, PHONE_X);
  const phoneRotate = useTransform(progress, PHONE_T, PHONE_R);
  const phoneScale = useTransform(progress, PHONE_T, PHONE_S);

  const heroOpacity = useTransform(progress, [0, 0.09, HERO_END], [1, 1, 0]);
  const heroY = useTransform(progress, [0, HERO_END], [0, -60]);
  const railOpacity = useTransform(progress, [HERO_END - 0.02, HERO_END + 0.04, 0.96, 1], [0, 1, 1, 0]);
  const barScale = useTransform(progress, [HERO_END, 1], [0, 1]);

  if (reduceMotion) return <StaticStory />;

  return (
    <>
      {/* Animated story: needs a tall track and a pinned stage */}
      <div ref={ref} className="relative hidden h-[560vh] lg:block">
        <div className="sticky top-0 h-screen overflow-hidden">
          <Backdrop />

          {/* Section progress bar */}
          <motion.div
            className="absolute inset-x-0 top-0 z-30 h-[3px] origin-left bg-linear-to-r from-brand to-[#7c5cff]"
            style={{ scaleX: barScale }}
          />

          {/* Step rail */}
          <motion.div className="absolute left-8 top-1/2 z-20 -translate-y-1/2 space-y-5" style={{ opacity: railOpacity }}>
            {STEPS.map((s, i) => (
              <RailDot key={s.title} progress={progress} window={s.window} index={i} />
            ))}
          </motion.div>

          {/* Hero copy */}
          <motion.div className="absolute inset-0 z-10 flex items-center" style={{ opacity: heroOpacity, y: heroY }}>
            <div className="mx-auto grid w-full max-w-6xl grid-cols-2 items-center px-6">
              <HeroCopy />
              <div />
            </div>
          </motion.div>

          {/* Step copy */}
          {STEPS.map((s, i) => (
            <StepCopy key={s.title} step={s} index={i} progress={progress} />
          ))}

          {/* The phone */}
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <motion.div style={{ x: phoneX, rotate: phoneRotate, scale: phoneScale }}>
              <PhoneFrame className="w-[300px] xl:w-[320px]">
                <ScreenLayer progress={progress} window={[0, HERO_END]} first>
                  <ProfileScreen />
                </ScreenLayer>
                {STEPS.map((s, i) => (
                  <ScreenLayer key={s.title} progress={progress} window={s.window} last={i === STEPS.length - 1}>
                    <s.screen />
                  </ScreenLayer>
                ))}
              </PhoneFrame>
              <FloatingChips progress={progress} />
            </motion.div>
          </div>

          {/* Scroll cue */}
          <motion.div
            className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-center"
            style={{ opacity: heroOpacity }}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-ink-muted">Scroll</p>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="mx-auto mt-1 w-fit text-ink-muted"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Static story for smaller screens */}
      <div className="lg:hidden">
        <StaticStory />
      </div>
    </>
  );
}

/* ---------- pieces ---------- */

function Backdrop() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_0%,#eceafb_0%,transparent_60%)]" />
      <div className="absolute -left-40 top-1/3 h-[480px] w-[480px] rounded-full bg-brand/10 blur-[120px]" />
      <div className="absolute -right-40 bottom-0 h-[420px] w-[420px] rounded-full bg-[#7c5cff]/10 blur-[120px]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(11,11,11,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(11,11,11,0.03)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]" />
    </div>
  );
}

function HeroCopy({ centered = false }: { centered?: boolean }) {
  return (
    <div className={cn(centered && "mx-auto max-w-2xl text-center")}>
      <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand" />
        AI growth strategist for Instagram creators
      </p>
      <h1 className="mt-5 text-5xl font-bold leading-[1.04] tracking-tight xl:text-6xl">
        Know exactly why your account isn&apos;t{" "}
        <span className="bg-linear-to-r from-brand to-[#7c5cff] bg-clip-text text-transparent">growing</span>.
      </h1>
      <p className={cn("mt-5 max-w-md text-lg leading-relaxed text-ink-secondary", centered && "mx-auto")}>
        GrowthLens reads your real Instagram data, finds what is blocking you, and hands you a plan you can execute
        this week.
      </p>
      <div className={cn("mt-8 flex flex-wrap items-center gap-3", centered && "justify-center")}>
        <Link href="/signup" className={buttonVariants({ size: "lg" })}>
          Get your free scan
        </Link>
        <Link href="/pricing" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          See pricing
        </Link>
      </div>
      <p className="mt-5 text-xs text-ink-muted">No password needed · 1 free scan every month · Cancel anytime</p>
    </div>
  );
}

function StepCopy({ step, index, progress }: { step: Step; index: number; progress: MotionValue<number> }) {
  const [a, b] = step.window;
  const isLast = b >= 1;
  const opacity = useTransform(
    progress,
    isLast ? [a - 0.02, a + 0.045, 1] : [a - 0.02, a + 0.045, b - 0.045, b + 0.02],
    isLast ? [0, 1, 1] : [0, 1, 1, 0],
  );
  const y = useTransform(progress, isLast ? [a - 0.02, a + 0.045, 1] : [a - 0.02, a + 0.045, b - 0.045, b + 0.02], isLast ? [48, 0, 0] : [48, 0, 0, -48]);

  return (
    <motion.div className="absolute inset-0 z-10 flex items-center" style={{ opacity, y }}>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 items-center gap-12 px-6">
        <div className={cn("relative", step.side === "right" && "col-start-2")}>
          <span
            className="pointer-events-none absolute -left-6 -top-24 select-none text-[180px] font-bold leading-none text-brand/10"
            aria-hidden
          >
            0{index + 1}
          </span>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">{step.kicker}</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight xl:text-5xl">{step.title}</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-secondary">{step.body}</p>
        </div>
      </div>
    </motion.div>
  );
}

function ScreenLayer({
  progress,
  window: [a, b],
  first = false,
  last = false,
  children,
}: {
  progress: MotionValue<number>;
  window: [number, number];
  first?: boolean;
  last?: boolean;
  children: React.ReactNode;
}) {
  const f = 0.03;
  const opacity = useTransform(
    progress,
    first ? [0, b - f, b + f] : last ? [a - f, a + f, 1] : [a - f, a + f, b - f, b + f],
    first ? [1, 1, 0] : last ? [0, 1, 1] : [0, 1, 1, 0],
  );
  return (
    <motion.div className="absolute inset-0" style={{ opacity }}>
      {children}
    </motion.div>
  );
}

function RailDot({ progress, window: [a, b], index }: { progress: MotionValue<number>; window: [number, number]; index: number }) {
  const active = useTransform(progress, [a - 0.02, a + 0.02, b - 0.02, b + 0.02], [0.25, 1, 1, 0.25]);
  return (
    <motion.div className="flex items-center gap-2.5" style={{ opacity: active }}>
      <span className="h-2 w-2 rounded-full bg-brand" />
      <span className="text-[11px] font-bold tabular-nums text-foreground">0{index + 1}</span>
    </motion.div>
  );
}

function FloatingChips({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.09, HERO_END], [1, 1, 0]);
  const drift1 = useTransform(progress, [0, HERO_END], [0, -90]);
  const drift2 = useTransform(progress, [0, HERO_END], [0, -140]);
  const drift3 = useTransform(progress, [0, HERO_END], [0, -50]);
  return (
    <motion.div style={{ opacity }} aria-hidden>
      <motion.div
        style={{ y: drift1 }}
        className="absolute -left-40 top-16 rounded-2xl border border-hairline bg-surface/90 px-4 py-3 shadow-lg shadow-brand/5 backdrop-blur"
      >
        <p className="text-[10px] font-medium text-ink-muted">This month</p>
        <p className="text-sm font-bold text-[#006300]">+180 followers</p>
      </motion.div>
      <motion.div
        style={{ y: drift2 }}
        className="absolute -right-36 top-40 rounded-2xl border border-hairline bg-surface/90 px-4 py-3 shadow-lg shadow-brand/5 backdrop-blur"
      >
        <p className="text-[10px] font-medium text-ink-muted">Account health</p>
        <p className="text-sm font-bold text-brand">74 / 100</p>
      </motion.div>
      <motion.div
        style={{ y: drift3 }}
        className="absolute -left-32 bottom-24 rounded-2xl border border-hairline bg-surface/90 px-4 py-3 shadow-lg shadow-brand/5 backdrop-blur"
      >
        <p className="text-[10px] font-medium text-ink-muted">30-day reach</p>
        <p className="text-sm font-bold">45.2K</p>
      </motion.div>
    </motion.div>
  );
}

/* ---------- static fallback (small screens / reduced motion) ---------- */

function StaticStory() {
  return (
    <div className="relative overflow-hidden">
      <Backdrop />
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 text-center sm:pt-28">
        <HeroCopy centered />
        <div className="mt-14 flex justify-center">
          <PhoneFrame className="w-[260px]">
            <ProfileScreen />
          </PhoneFrame>
        </div>
      </section>
      <div className="relative mx-auto max-w-6xl space-y-20 px-6 pb-24">
        {STEPS.map((s, i) => (
          <section key={s.title} className="grid items-center gap-10 sm:grid-cols-2">
            <div className={cn(i % 2 === 1 && "sm:order-2")}>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-brand">{s.kicker}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">{s.title}</h2>
              <p className="mt-4 text-base leading-relaxed text-ink-secondary">{s.body}</p>
            </div>
            <div className="flex justify-center">
              <PhoneFrame className="w-[240px]">
                <s.screen />
              </PhoneFrame>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
