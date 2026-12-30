import { DISCIPLINES } from '../data/portfolio';

export function MarqueeDivider() {
  const sequence = [...DISCIPLINES, ...DISCIPLINES];

  return (
    <div
      aria-hidden="true"
      className="w-full border-y border-[#F4F2EC]/10 bg-[#0B0B0E] py-4 overflow-hidden select-none"
    >
      <div className="animate-marquee items-center">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center shrink-0">
            {sequence.map((label, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="flex items-center shrink-0 text-[0.75rem] tracking-[0.2em] text-[#9E9B93] px-6 whitespace-nowrap"
              >
                <span className="hover:text-[#F4F2EC] transition-colors">
                  {label}
                </span>
                <span className="ml-12 text-[#C9AE82]/60">&middot;</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
