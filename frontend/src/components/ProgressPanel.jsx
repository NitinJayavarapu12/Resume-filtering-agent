const PHASE_ICONS = {
  parsing_jd: "📄",
  scanning: "🔍",
  keyword_matching: "🔑",
  claude_reranking: "🤖",
  saving: "💾",
  generating: "📊",
  done: "✅",
};

export default function ProgressPanel({ jobState }) {
  const { status, phase, progress, total, current_file } = jobState;

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;
  const isComplete = status === "complete";
  const isError = status === "error";

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0
          ${isComplete ? "bg-teal" : isError ? "bg-rose-500" : "bg-teal animate-pulse2"}`}
        />
        <p className="text-cream font-medium text-sm">{phase || "Processing..."}</p>
      </div>

      {/* Progress bar */}
      {!isComplete && !isError && total > 0 && (
        <div>
          <div className="flex justify-between text-xs text-muted mb-1.5">
            <span>
              {progress < total
                ? `Processing resume ${progress} of ${total}`
                : `Analysing ${total} matched resume${total !== 1 ? "s" : ""} with Claude...`}
            </span>
            <span className="text-teal font-semibold">{pct}%</span>
          </div>

          <div className="h-1.5 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full progress-glow transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: "linear-gradient(90deg, #00A885, #00C8A0)",
              }}
            />
          </div>

          {/* Current file */}
          {current_file && progress < total && (
            <p className="text-xs text-muted mt-1.5 truncate">
              <span className="text-teal/70">→</span> {current_file}
            </p>
          )}
        </div>
      )}

      {/* Claude spinner */}
      {!isComplete && !isError && status === "running" && progress >= total && total > 0 && (
        <div className="flex items-center gap-2 text-xs text-muted">
          <svg className="w-3.5 h-3.5 animate-spin-slow text-teal" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Claude is thinking...
        </div>
      )}

      {/* Indeterminate bar for JD parsing */}
      {!isComplete && !isError && total === 0 && (
        <div className="h-1 rounded-full bg-surface overflow-hidden">
          <div
            className="h-full rounded-full w-1/3 animate-shimmer"
            style={{
              background: "linear-gradient(90deg, transparent, #00C8A0, transparent)",
              backgroundSize: "200% 100%",
            }}
          />
        </div>
      )}
    </div>
  );
}