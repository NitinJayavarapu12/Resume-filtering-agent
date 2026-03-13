export default function ConfigInputs({ folderPath, onFolderChange, minScore, onScoreChange }) {
  return (
    <div className="space-y-5">
      {/* Resume folder path */}
      <div>
        <label className="block text-xs font-medium uppercase tracking-widest text-muted mb-2">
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
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-card border border-border
              text-cream placeholder-muted text-sm
              focus:outline-none focus:border-teal/60 focus:ring-1 focus:ring-teal/30
              transition-all duration-150"
          />
        </div>
        <p className="text-muted text-xs mt-1.5">
          Filtered resumes will be saved to <span className="text-teal/80">/filtered</span> inside this folder
        </p>
      </div>

      {/* Minimum match score */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-xs font-medium uppercase tracking-widest text-muted">
            Minimum Match Score
          </label>
          <span className="text-teal font-semibold text-lg font-display">
            {minScore}%
          </span>
        </div>

        <div className="relative">
          <input
            type="range"
            min={10}
            max={95}
            step={5}
            value={minScore}
            onChange={(e) => onScoreChange(Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #00C8A0 0%, #00C8A0 ${((minScore - 10) / 85) * 100}%, #232E45 ${((minScore - 10) / 85) * 100}%, #232E45 100%)`,
            }}
          />
        </div>

        {/* Score labels */}
        <div className="flex justify-between mt-2">
          {[
            { val: 30, label: "Broad", color: "text-rose-400" },
            { val: 60, label: "Balanced", color: "text-amber-400" },
            { val: 80, label: "Strict", color: "text-teal" },
          ].map(({ val, label, color }) => (
            <button
              key={val}
              onClick={() => onScoreChange(val)}
              className={`text-xs px-2 py-0.5 rounded-md border transition-all duration-150
                ${minScore === val
                  ? `${color} border-current bg-white/5`
                  : "text-muted border-border hover:border-muted"
                }`}
            >
              {label} ({val}%)
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}