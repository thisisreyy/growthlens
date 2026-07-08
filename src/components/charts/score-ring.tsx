export function ScoreRing({
  score,
  size = 96,
  label,
}: {
  score: number | null | undefined;
  size?: number;
  label?: string;
}) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = score ?? 0;
  const offset = circumference * (1 - value / 100);

  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={`${label ?? "Score"}: ${score ?? "no data"} out of 100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--hairline)"
          strokeWidth={8}
        />
        {score !== null && score !== undefined ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--series-1)"
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
        <text
          x="50%"
          y="50%"
          dominantBaseline="central"
          textAnchor="middle"
          className="fill-foreground"
          fontSize={size / 4}
          fontWeight={600}
        >
          {score ?? "—"}
        </text>
      </svg>
      {label ? <span className="text-xs text-ink-muted">{label}</span> : null}
    </div>
  );
}
