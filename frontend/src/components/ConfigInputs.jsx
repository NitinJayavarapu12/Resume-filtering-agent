export default function ConfigInputs({ folderPath, onFolderChange, minScore, onScoreChange }) {
  return (
    <div className="space-y-5">
      {/* Folder path */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-widest text-muted mb-2">
          Resume Folder Path
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <svg className="w-4 h-4 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
            </svg>
          </div>
          <input
            type="text"
            value={folderPath}
            onChange={(e) => onFolderChange(e.target.value)}
            placeholder="/Users/you/resumes"
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-white border border-border
              text-ink placeholder-muted text-sm
              focus:border-blue focus:ring-2 focus:ring-blue/20 transition-all duration-150"
          />
        </div>
        <p className="text-muted text-xs mt-1.5">
          Filtered resumes → saved to <span className="text-blue font-medium">/filtered</span> subfolder
        </p>
      </div>

      {/* Score threshold */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs font-semibold uppercase tracking-widest text-muted">
            Minimum Match Score
          </label>
          <span className="text-blue font-bold text-base font-display">{minScore}%</span>
        </div>

        <input
          type="range"
          min={10} max={95} step={5}
          value={minScore}
          onChange={(e) => onScoreChange(Number(e.target.value))}
          className="w-full"
          style={{
            background: `linear-gradient(to right, #2563EB 0%, #2563EB ${((minScore - 10) / 85) * 100}%, #DDD9D2 ${((minScore - 10) / 85) * 100}%, #DDD9D2 100%)`,
          }}
        />

        <div className="flex justify-between mt-2">
          {[{ val: 30, label: "Broad" }, { val: 60, label: "Balanced" }, { val: 80, label: "Strict" }].map(({ val, label }) => (
            <button
              key={val}
              onClick={() => onScoreChange(val)}
              className={`text-xs px-2.5 py-1 rounded-md border transition-all duration-150
                ${minScore === val
                  ? "bg-blue text-white border-blue"
                  : "text-muted border-border hover:border-blue/40 hover:text-blue bg-white"}`}
            >
              {label} ({val}%)
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}