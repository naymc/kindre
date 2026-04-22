const boardClipPath =
  "polygon(1.2rem 0, calc(100% - 1.8rem) 0, 100% 1.8rem, 100% calc(100% - 1.2rem), calc(100% - 1.2rem) 100%, 0 100%, 0 1.2rem)";

export function BoardPanel() {
  return (
    <aside className="invisible pointer-events-none relative mx-auto w-full max-w-sm lg:mx-0 lg:justify-self-end">
      <div className="absolute inset-0 translate-x-2 translate-y-2 bg-[#08131a]/80" />
      <div
        className="relative overflow-hidden border border-white/10 bg-[#0c1720]/85 p-5 backdrop-blur-sm"
        style={{ clipPath: boardClipPath }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#97c7bd]/60 to-transparent" />
        <div className="space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#7ea29e]">
              Board
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-[#edf5f3]">
              Explanation space
            </h2>
          </div>

          <div className="space-y-3">
            <div className="border border-white/8 bg-white/[0.03] p-4">
              <p className="text-sm font-medium text-[#dbe7e4]">
                Visuals will appear here
              </p>
              <p className="mt-2 text-sm leading-6 text-[#93a8a4]">
                Reserved for concept breakdowns, diagrams, and guided study
                support beside Frost.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs uppercase tracking-[0.2em] text-[#6f8782]">
              <div className="border border-white/8 bg-black/15 px-3 py-4">
                Placeholder
              </div>
              <div className="border border-white/8 bg-black/15 px-3 py-4">
                Placeholder
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}