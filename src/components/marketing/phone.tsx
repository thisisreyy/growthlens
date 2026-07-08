import { cn } from "@/lib/utils";

/**
 * Hand-built iPhone mockup. Pure CSS, no images, so it stays crisp at any
 * scale and weighs nothing. Screens are composed as children.
 */
export function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative aspect-[9/19.4] w-[290px] select-none", className)}>
      {/* Body */}
      <div className="absolute -inset-[3px] rounded-[3.2rem] bg-linear-to-b from-[#3d3d42] via-[#1c1c20] to-[#3a3a40]" />
      <div className="absolute inset-0 rounded-[3rem] bg-[#0b0b0d] shadow-[0_60px_120px_-30px_rgba(23,15,60,0.5)]" />
      {/* Side buttons */}
      <div className="absolute -left-[5px] top-[18%] h-7 w-[3px] rounded-l-md bg-[#2e2e33]" />
      <div className="absolute -left-[5px] top-[26%] h-12 w-[3px] rounded-l-md bg-[#2e2e33]" />
      <div className="absolute -left-[5px] top-[36%] h-12 w-[3px] rounded-l-md bg-[#2e2e33]" />
      <div className="absolute -right-[5px] top-[28%] h-16 w-[3px] rounded-r-md bg-[#2e2e33]" />
      {/* Screen */}
      <div className="absolute inset-[11px] overflow-hidden rounded-[2.45rem] bg-white">
        {children}
        {/* Dynamic island */}
        <div className="absolute left-1/2 top-2.5 z-50 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}

/* ---------- shared bits ---------- */

const GRID_TILES = [
  "from-violet-400 to-fuchsia-500",
  "from-amber-300 to-orange-500",
  "from-sky-400 to-indigo-500",
  "from-rose-300 to-pink-500",
  "from-emerald-300 to-teal-500",
  "from-indigo-400 to-violet-600",
  "from-orange-300 to-rose-400",
  "from-teal-300 to-cyan-500",
  "from-fuchsia-400 to-purple-600",
];

function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between px-6 pb-1 pt-3.5 text-[10px] font-semibold", dark ? "text-white" : "text-black")}>
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <svg width="14" height="9" viewBox="0 0 14 9" fill="currentColor" aria-hidden>
          <rect x="0" y="6" width="2.5" height="3" rx="0.5" />
          <rect x="3.75" y="4" width="2.5" height="5" rx="0.5" />
          <rect x="7.5" y="2" width="2.5" height="7" rx="0.5" />
          <rect x="11.25" y="0" width="2.5" height="9" rx="0.5" opacity="0.35" />
        </svg>
        <svg width="18" height="9" viewBox="0 0 18 9" fill="none" aria-hidden>
          <rect x="0.5" y="0.5" width="14" height="8" rx="2" stroke="currentColor" opacity="0.5" />
          <rect x="2" y="2" width="9" height="5" rx="1" fill="currentColor" />
          <rect x="15.5" y="3" width="2" height="3" rx="1" fill="currentColor" opacity="0.5" />
        </svg>
      </span>
    </div>
  );
}

function BottomNav() {
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-center justify-around border-t border-black/5 bg-white/95 px-4 pb-4 pt-2.5 text-black">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M3 10.5 12 3l9 7.5V21h-6v-6h-6v6H3z" strokeLinejoin="round" />
      </svg>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
      </svg>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M12 21s-7.5-4.6-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12c-2 4.4-9.5 9-9.5 9z" strokeLinejoin="round" />
      </svg>
      <div className="h-5 w-5 rounded-full bg-linear-to-br from-violet-400 to-fuchsia-500 ring-1 ring-black/20" />
    </div>
  );
}

function Avatar({ size = "h-16 w-16", ring = true }: { size?: string; ring?: boolean }) {
  return (
    <div className={cn("rounded-full p-[2.5px]", ring && "bg-linear-to-tr from-amber-400 via-rose-500 to-fuchsia-600")}>
      <div className={cn("flex items-center justify-center rounded-full border-2 border-white bg-linear-to-br from-violet-200 to-fuchsia-200", size)}>
        <span className="text-lg">🌿</span>
      </div>
    </div>
  );
}

/* ---------- Screen 1: Instagram profile ---------- */

export function ProfileScreen() {
  return (
    <div className="relative h-full bg-white pb-14 text-black">
      <StatusBar />
      <div className="flex items-center justify-between px-4 pt-3">
        <p className="text-[13px] font-bold">maya.creates</p>
        <div className="flex gap-3 text-black">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <div className="flex items-center gap-5 px-4 pt-3">
        <Avatar />
        <div className="flex flex-1 justify-between pr-2 text-center">
          {[
            ["214", "posts"],
            ["12.8K", "followers"],
            ["862", "following"],
          ].map(([n, label]) => (
            <div key={label}>
              <p className="text-[13px] font-bold leading-tight">{n}</p>
              <p className="text-[10px] text-black/60">{label}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 pt-2.5">
        <p className="text-[11px] font-semibold">Maya 🌿 student life, honest budgets</p>
        <p className="text-[10.5px] leading-snug text-black/70">
          Uni survival tips that actually save you money
          <br />
          New Reel every Tue + Fri ↓
        </p>
      </div>
      <div className="flex gap-1.5 px-4 pt-3">
        <div className="flex-1 rounded-lg bg-[#0095f6] py-1.5 text-center text-[11px] font-semibold text-white">Follow</div>
        <div className="flex-1 rounded-lg bg-black/5 py-1.5 text-center text-[11px] font-semibold">Message</div>
      </div>
      <div className="flex gap-4 px-4 pt-4">
        {["Uni 📚", "Budget 💸", "Food 🥑", "Fits 🧥"].map((h) => (
          <div key={h} className="flex flex-col items-center gap-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-black/15 bg-black/5 text-[13px]">
              {h.split(" ")[1]}
            </div>
            <span className="text-[8.5px] text-black/70">{h.split(" ")[0]}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-[2px]">
        {GRID_TILES.map((g, i) => (
          <div key={i} className={cn("aspect-square bg-linear-to-br", g)} />
        ))}
      </div>
      <BottomNav />
    </div>
  );
}

/* ---------- Screen 2: Instagram insights ---------- */

const REACH_BARS = [38, 52, 44, 61, 47, 70, 58, 42, 66, 74, 55, 81, 63, 90];

export function InsightsScreen() {
  return (
    <div className="relative h-full bg-white pb-4 text-black">
      <StatusBar />
      <div className="flex items-center justify-between px-4 pt-3">
        <p className="text-[14px] font-bold">Insights</p>
        <span className="flex items-center gap-1 text-[10px] text-black/60">
          Last 30 days
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <div className="mx-4 mt-3 rounded-xl border border-black/8 p-3">
        <p className="text-[10px] text-black/60">Accounts reached</p>
        <div className="flex items-end justify-between">
          <p className="text-[22px] font-bold leading-tight">45,231</p>
          <span className="pb-1 text-[10px] font-semibold text-emerald-600">+12.4%</span>
        </div>
        <div className="mt-2 flex h-14 items-end gap-[3px]">
          {REACH_BARS.map((h, i) => (
            <div key={i} className="flex-1 rounded-sm bg-[#0095f6]" style={{ height: `${h}%`, opacity: i === REACH_BARS.length - 1 ? 1 : 0.75 }} />
          ))}
        </div>
      </div>
      <div className="mx-4 mt-2.5 space-y-2">
        {[
          ["Accounts engaged", "6,911", "+8.2%"],
          ["Total followers", "12,847", "+180"],
          ["Profile visits", "9,204", "+15.1%"],
        ].map(([label, value, delta]) => (
          <div key={label} className="flex items-center justify-between rounded-xl border border-black/8 px-3 py-2.5">
            <p className="text-[11px] text-black/70">{label}</p>
            <p className="text-[12px] font-bold">
              {value} <span className="ml-1 text-[9.5px] font-semibold text-emerald-600">{delta}</span>
            </p>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-2.5 rounded-xl border border-black/8 p-3">
        <p className="text-[10px] text-black/60">By content type</p>
        {[
          ["Reels", 78],
          ["Carousels", 46],
          ["Stories", 31],
        ].map(([label, w]) => (
          <div key={label as string} className="mt-1.5 flex items-center gap-2">
            <span className="w-14 text-[9.5px] text-black/70">{label}</span>
            <div className="h-1.5 flex-1 rounded-full bg-black/8">
              <div className="h-full rounded-full bg-[#0095f6]" style={{ width: `${w}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Screen 3: GrowthLens goal ---------- */

export function GoalScreen() {
  return (
    <div className="relative h-full bg-[#f7f6fc] pb-4 text-black">
      <StatusBar />
      <div className="px-4 pt-3">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#4a3aa7]">GrowthLens</p>
        <p className="text-[15px] font-bold">Set your growth goal</p>
      </div>
      <div className="mx-4 mt-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <p className="text-[10px] text-black/50">Goal</p>
        <p className="text-[13px] font-bold">Followers</p>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-[9px] text-black/50">Now</p>
            <p className="text-[16px] font-bold">12,847</p>
          </div>
          <svg width="40" height="14" viewBox="0 0 40 14" fill="none" stroke="#4a3aa7" strokeWidth="2" aria-hidden>
            <path d="M2 7h32m0 0-5-5m5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="text-right">
            <p className="text-[9px] text-black/50">Target</p>
            <p className="text-[16px] font-bold text-[#4a3aa7]">50,000</p>
          </div>
        </div>
        <div className="mt-3 h-2 rounded-full bg-[#eceafb]">
          <div className="h-full w-[26%] rounded-full bg-linear-to-r from-[#4a3aa7] to-[#7c5cff]" />
        </div>
        <p className="mt-1.5 text-[9px] text-black/50">26% of the way there</p>
      </div>
      <div className="mx-4 mt-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
          <p className="text-[9px] text-black/50">Target date</p>
          <p className="text-[12px] font-bold">Aug 2027</p>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
          <p className="text-[9px] text-black/50">Capacity</p>
          <p className="text-[12px] font-bold">5 posts / week</p>
        </div>
      </div>
      <div className="mx-4 mt-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
        <p className="text-[9px] text-black/50">Preferred formats</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {["Reels", "Carousels", "Stories"].map((f, i) => (
            <span
              key={f}
              className={cn(
                "rounded-full px-2.5 py-1 text-[9.5px] font-semibold",
                i < 2 ? "bg-[#4a3aa7] text-white" : "bg-black/5 text-black/60",
              )}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
      <div className="mx-4 mt-3 rounded-xl bg-[#4a3aa7] py-2.5 text-center text-[11px] font-bold text-white shadow-lg shadow-[#4a3aa7]/30">
        Save goal
      </div>
    </div>
  );
}

/* ---------- Screen 4: GrowthLens audit ---------- */

const AUDIT_SCORES: [string, number][] = [
  ["Consistency", 60],
  ["Engagement", 82],
  ["Reels", 71],
  ["Conversion", 55],
  ["Niche clarity", 80],
  ["Monetisation", 64],
];

export function AuditScreen() {
  return (
    <div className="relative h-full bg-[#f7f6fc] pb-4 text-black">
      <StatusBar />
      <div className="px-4 pt-3">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#4a3aa7]">GrowthLens</p>
        <p className="text-[15px] font-bold">Your audit is ready</p>
      </div>
      <div className="mx-4 mt-3 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <div className="relative h-16 w-16 shrink-0">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#eceafb" strokeWidth="4" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="#4a3aa7"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${0.74 * 97.4} 97.4`}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[17px] font-bold">74</span>
        </div>
        <div>
          <p className="text-[12px] font-bold">Account health</p>
          <p className="text-[9.5px] leading-snug text-black/55">Strong engagement, held back by posting rhythm</p>
        </div>
      </div>
      <div className="mx-4 mt-2.5 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-black/5">
        {AUDIT_SCORES.map(([label, v]) => (
          <div key={label} className="mt-1.5 flex items-center gap-2 first:mt-0">
            <span className="w-[70px] text-[9.5px] text-black/60">{label}</span>
            <div className="h-1.5 flex-1 rounded-full bg-[#eceafb]">
              <div className="h-full rounded-full bg-[#4a3aa7]" style={{ width: `${v}%` }} />
            </div>
            <span className="w-5 text-right text-[9.5px] font-bold">{v}</span>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-2.5 rounded-2xl border-l-[3px] border-[#ec835a] bg-white p-3 shadow-sm ring-1 ring-black/5">
        <p className="text-[9px] font-bold uppercase tracking-wide text-[#ec835a]">Top bottleneck</p>
        <p className="mt-0.5 text-[10.5px] leading-snug text-black/75">
          You post 3x one week, 0x the next. Reach resets every time you disappear.
        </p>
      </div>
    </div>
  );
}

/* ---------- Screen 5: GrowthLens 14-day plan ---------- */

const PLAN_ITEMS: [string, string, boolean][] = [
  ["Day 1", "Reel: '5 things I stopped buying at uni'", true],
  ["Day 2", "Story poll: what should I break down next?", true],
  ["Day 3", "Carousel: your weekly budget template", true],
  ["Day 4", "Reel: reply to top comment on camera", false],
  ["Day 5", "Rest day. Engage 20 min in your niche", false],
  ["Day 6", "Reel: 'POV: freshers week on £30'", false],
];

export function PlanScreen() {
  return (
    <div className="relative h-full bg-[#f7f6fc] pb-4 text-black">
      <StatusBar />
      <div className="px-4 pt-3">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#4a3aa7]">GrowthLens</p>
        <p className="text-[15px] font-bold">Your 14-day plan</p>
      </div>
      <div className="mx-4 mt-3 flex items-center justify-between rounded-2xl bg-linear-to-r from-[#4a3aa7] to-[#7c5cff] p-3.5 text-white shadow-lg shadow-[#4a3aa7]/25">
        <div>
          <p className="text-[9px] uppercase tracking-wide text-white/70">Week 1 focus</p>
          <p className="text-[12px] font-bold">Never miss Tue + Fri</p>
        </div>
        <p className="text-[18px] font-bold">3/6</p>
      </div>
      <div className="mx-4 mt-2.5 space-y-1.5">
        {PLAN_ITEMS.map(([day, task, done]) => (
          <div key={day} className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 shadow-sm ring-1 ring-black/5">
            <div
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                done ? "bg-emerald-500" : "border-[1.5px] border-black/20",
              )}
            >
              {done ? (
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" aria-hidden>
                  <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="text-[8.5px] font-bold uppercase tracking-wide text-black/40">{day}</p>
              <p className={cn("truncate text-[10.5px] font-medium", done && "text-black/45 line-through")}>{task}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
