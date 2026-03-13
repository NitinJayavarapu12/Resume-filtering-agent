import { useState } from "react";
import { downloadExcel } from "../api/screenerAPI";

function tierStyle(tier) {
  if (tier === "Strong Match") return "tier-strong";
  if (tier === "Good Match") return "tier-good";
  return "tier-partial";
}

function ScoreRing({ score }) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = score >= 80 ? "#00C8A0" : score >= 60 ? "#FBBF24" : "#FB7185";

  return (
    <div className="relative w-14 h-14 flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#232E45" strokeWidth="4" />
        <circle
          cx="24" cy="24" r={r} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-xs font-bold"
        style={{ color }}
      >
        {score}
      </span>
    </div>
  );
}

function CandidateCard({ result, rank }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="result-card rounded-xl border border-border bg-card overflow-hidden hover:border-teal/30 transition-colors duration-200">
      {/* Main row */}
      <div className="flex items-center gap-4 p-4">
        {/* Rank */}
        <span className="text-muted text-sm font-medium w-5 text-center flex-shrink-0">
          #{rank}
        </span>

        {/* Score ring */}
        <ScoreRing score={result.score} />

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-cream font-medium text-sm">{result.name || "Unknown"}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tierStyle(result.tier)}`}>
              {result.tier}
            </span>
          </div>
          <p className="text-muted text-xs mt-0.5 truncate">{result.filename}</p>

          {/* Skills pills */}
          {result.matched_skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {result.matched_skills.slice(0, 5).map((skill) => (
                <span
                  key={skill}
                  className="text-xs px-2 py-0.5 rounded-md bg-surface border border-border text-cream/70"
                >
                  {skill}
                </span>
              ))}
              {result.matched_skills.length > 5 && (
                <span className="text-xs px-2 py-0.5 rounded-md text-muted">
                  +{result.matched_skills.length - 5} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Phone */}
        <div className="hidden sm:flex flex-col items-end flex-shrink-0 text-right">
          <span className="text-xs text-muted">Phone</span>
          <span className="text-cream/80 text-xs mt-0.5">{result.phone || "N/A"}</span>
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-7 h-7 rounded-lg bg-surface border border-border flex items-center justify-center
            text-muted hover:text-teal hover:border-teal/40 transition-all duration-150 flex-shrink-0"
        >
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border px-4 py-3 space-y-3 bg-surface/50">
          {result.work_experience && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted font-medium mb-1">Work Experience</p>
              <p className="text-cream/80 text-sm leading-relaxed">{result.work_experience}</p>
            </div>
          )}
          {result.reasoning && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted font-medium mb-1">AI Reasoning</p>
              <p className="text-cream/70 text-sm leading-relaxed italic">{result.reasoning}</p>
            </div>
          )}
          {result.keyword_score !== undefined && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>Keyword match:</span>
              <span className="text-teal font-medium">{result.keyword_score}%</span>
              <span>·</span>
              <span>AI score:</span>
              <span className="text-teal font-medium">{result.score}%</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ResultsPanel({ results, jobId, filteredFolder, isEmpty }) {
  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-card border border-border flex items-center justify-center">
          <svg className="w-6 h-6 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-muted text-sm">No candidates matched the threshold.</p>
        <p className="text-muted/60 text-xs">Try lowering the minimum score and re-running.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-cream font-display italic text-xl">
            {results.length} Candidate{results.length !== 1 ? "s" : ""} Found
          </h2>
          {filteredFolder && (
            <p className="text-xs text-muted mt-0.5">
              Saved to <span className="text-teal/80 font-mono">{filteredFolder}</span>
            </p>
          )}
        </div>

        {jobId && (
          <button
            onClick={() => downloadExcel(jobId)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg
              bg-teal/10 border border-teal/30 text-teal text-sm font-medium
              hover:bg-teal/20 hover:border-teal/50 transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download Excel
          </button>
        )}
      </div>

      {/* Tier summary pills */}
      <div className="flex gap-2 flex-wrap">
        {["Strong Match", "Good Match", "Partial Match"].map((tier) => {
          const count = results.filter((r) => r.tier === tier).length;
          if (!count) return null;
          return (
            <span key={tier} className={`text-xs px-2.5 py-1 rounded-full ${tierStyle(tier)}`}>
              {count} {tier}
            </span>
          );
        })}
      </div>

      {/* Candidate cards */}
      <div className="space-y-2.5">
        {results.map((result, i) => (
          <CandidateCard key={result.filename} result={result} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}