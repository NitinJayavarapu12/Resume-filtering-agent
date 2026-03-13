import { useState, useRef, useEffect } from "react";
import JDUploader from "./components/JDUploader";
import ConfigInputs from "./components/ConfigInputs";
import ProgressPanel from "./components/ProgressPanel";
import ResultsPanel from "./components/ResultsPanel";
import { startScreening, subscribeToProgress } from "./api/screenerAPI";

const IDLE = "idle";
const RUNNING = "running";
const COMPLETE = "complete";
const ERROR = "error";

export default function App() {
  const [jdFile, setJdFile] = useState(null);
  const [folderPath, setFolderPath] = useState("");
  const [minScore, setMinScore] = useState(60);

  const [appStatus, setAppStatus] = useState(IDLE);
  const [jobId, setJobId] = useState(null);
  const [jobState, setJobState] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const esRef = useRef(null);

  // Clean up SSE on unmount
  useEffect(() => {
    return () => esRef.current?.close();
  }, []);

  const canRun = jdFile && folderPath.trim().length > 0;

  const handleRun = async () => {
    if (!canRun) return;

    setAppStatus(RUNNING);
    setJobState(null);
    setErrorMsg("");
    esRef.current?.close();

    try {
      const { job_id } = await startScreening(jdFile, folderPath, minScore);
      setJobId(job_id);

      const es = subscribeToProgress(job_id, (data) => {
        setJobState(data);
        if (data.status === COMPLETE) {
          setAppStatus(COMPLETE);
          es.close();
        } else if (data.status === ERROR) {
          setAppStatus(ERROR);
          setErrorMsg(data.error || "An unknown error occurred.");
          es.close();
        }
      });

      esRef.current = es;
    } catch (err) {
      setAppStatus(ERROR);
      setErrorMsg(err?.response?.data?.detail || err.message || "Failed to connect to backend.");
    }
  };

  const handleReset = () => {
    esRef.current?.close();
    setAppStatus(IDLE);
    setJobId(null);
    setJobState(null);
    setErrorMsg("");
  };

  const isRunning = appStatus === RUNNING;
  const results = jobState?.results ?? [];

  return (
    <div className="min-h-screen bg-base font-body">
      {/* Background decoration */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 40% at 70% 0%, rgba(0,200,160,0.06) 0%, transparent 70%)",
        }}
      />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="relative border-b border-border/60 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal/10 border border-teal/30 flex items-center justify-center">
              <svg className="w-4 h-4 text-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h1 className="font-display italic text-cream text-lg leading-none">RecruitIQ</h1>
              <p className="text-muted text-xs">AI-Powered Resume Screener</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-teal animate-pulse2" />
            <span className="text-muted text-xs hidden sm:block">Powered by Claude</span>
          </div>
        </div>
      </header>

      {/* ── Main layout ─────────────────────────────────────────────────────── */}
      <main className="relative max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">

          {/* ── LEFT PANEL — Config ─────────────────────────────────────────── */}
          <aside className="space-y-5">
            {/* Hero text */}
            <div className="mb-2">
              <h2 className="font-display italic text-3xl text-cream leading-tight">
                Find your <br />
                <span className="text-teal">best candidates.</span>
              </h2>
              <p className="text-muted text-sm mt-2 leading-relaxed">
                Upload a job description, point to your resume folder, and let
                AI do the heavy lifting.
              </p>
            </div>

            {/* Config card */}
            <div className="rounded-2xl border border-border bg-surface p-5 space-y-5 shadow-card">
              <JDUploader file={jdFile} onChange={setJdFile} />

              <div className="border-t border-border/60" />

              <ConfigInputs
                folderPath={folderPath}
                onFolderChange={setFolderPath}
                minScore={minScore}
                onScoreChange={setMinScore}
              />

              {/* Run button */}
              <button
                onClick={isRunning ? undefined : appStatus === COMPLETE || appStatus === ERROR ? handleReset : handleRun}
                disabled={!canRun && appStatus === IDLE}
                className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200
                  ${isRunning
                    ? "bg-teal/10 border border-teal/30 text-teal cursor-not-allowed"
                    : appStatus === COMPLETE || appStatus === ERROR
                    ? "bg-surface border border-border text-muted hover:border-teal/40 hover:text-cream cursor-pointer"
                    : canRun
                    ? "bg-teal text-base hover:bg-teal-dim shadow-teal cursor-pointer"
                    : "bg-surface border border-border text-muted cursor-not-allowed opacity-50"
                  }`}
              >
                {isRunning ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Screening...
                  </span>
                ) : appStatus === COMPLETE || appStatus === ERROR ? (
                  "↺ Start New Screening"
                ) : (
                  "▶ Run Screening"
                )}
              </button>
            </div>

            {/* How it works */}
            <div className="rounded-xl border border-border/40 bg-surface/40 p-4 space-y-3">
              <p className="text-xs uppercase tracking-widest text-muted font-medium">How it works</p>
              {[
                ["01", "Keyword match", "Scans all PDFs against JD keywords"],
                ["02", "AI filter", "Claude re-ranks with contextual scoring"],
                ["03", "Export", "Saves filtered resumes + Excel report"],
              ].map(([num, title, desc]) => (
                <div key={num} className="flex gap-3">
                  <span className="text-teal font-display italic text-sm w-5 flex-shrink-0">{num}</span>
                  <div>
                    <p className="text-cream/80 text-xs font-medium">{title}</p>
                    <p className="text-muted text-xs">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* ── RIGHT PANEL — Results ───────────────────────────────────────── */}
          <section className="min-h-[500px]">
            {/* Idle empty state */}
            {appStatus === IDLE && (
              <div className="flex flex-col items-center justify-center h-full min-h-96 space-y-4">
                <div
                  className="w-20 h-20 rounded-2xl border border-border/60 flex items-center justify-center"
                  style={{ background: "radial-gradient(circle at 50% 50%, rgba(0,200,160,0.06), transparent)" }}
                >
                  <svg className="w-9 h-9 text-muted/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-cream/50 font-medium">Results will appear here</p>
                  <p className="text-muted text-sm mt-1">Configure the options and click Run Screening</p>
                </div>
              </div>
            )}

            {/* Progress */}
            {isRunning && jobState && (
              <div className="space-y-4 animate-fade-up">
                <ProgressPanel jobState={jobState} />
              </div>
            )}

            {/* Error */}
            {appStatus === ERROR && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-rose-400 font-medium text-sm">Screening Failed</p>
                </div>
                <p className="text-rose-400/80 text-sm">{errorMsg}</p>
              </div>
            )}

            {/* Complete — results */}
            {appStatus === COMPLETE && (
              <div className="animate-fade-up">
                {results.length === 0 ? (
                  <ResultsPanel results={[]} jobId={null} filteredFolder={null} isEmpty />
                ) : (
                  <ResultsPanel
                    results={results}
                    jobId={jobId}
                    filteredFolder={jobState?.filtered_folder}
                    isEmpty={false}
                  />
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}