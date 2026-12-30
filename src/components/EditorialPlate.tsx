import { PlateVariant } from '../data/portfolio';

interface EditorialPlateProps {
  variant: PlateVariant;
  title: string;
  index: string;
  category: string;
}

export function EditorialPlate({
  variant,
  title,
  index,
  category,
}: EditorialPlateProps) {
  return (
    <div className="relative w-full h-full bg-[#0E0E12] overflow-hidden flex items-center justify-center">
      {variant === 'cinema-frame' && (
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          role="img"
          aria-label={`${title} editorial composition`}
        >
          <defs>
            <radialGradient id="cinemaGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#C9AE82" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#08080A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="#0D0D10" />
          <rect width="800" height="600" fill="url(#cinemaGlow)" />
          {/* Letterbox framing lines */}
          <rect
            x="76"
            y="148"
            width="648"
            height="276"
            fill="none"
            stroke="#F4F2EC"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          <rect
            x="130"
            y="188"
            width="540"
            height="196"
            fill="#141418"
            stroke="#C9AE82"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          {/* Minimalist rule of thirds */}
          <line
            x1="310"
            y1="148"
            x2="310"
            y2="424"
            stroke="#F4F2EC"
            strokeOpacity="0.1"
          />
          <line
            x1="490"
            y1="148"
            x2="490"
            y2="424"
            stroke="#F4F2EC"
            strokeOpacity="0.1"
          />
          <line
            x1="76"
            y1="286"
            x2="724"
            y2="286"
            stroke="#C9AE82"
            strokeOpacity="0.18"
          />
          {/* Timeline ticks along bottom */}
          <line
            x1="76"
            y1="484"
            x2="724"
            y2="484"
            stroke="#F4F2EC"
            strokeOpacity="0.16"
          />
          {Array.from({ length: 25 }).map((_, i) => {
            const x = 76 + i * 27;
            const h = i % 6 === 0 ? 18 : i % 3 === 0 ? 12 : 6;
            return (
              <line
                key={i}
                x1={x}
                y1={484 - h}
                x2={x}
                y2={484}
                stroke={i === 12 ? '#C9AE82' : '#F4F2EC'}
                strokeOpacity={i === 12 ? 0.9 : 0.25}
                strokeWidth={i === 12 ? 1.5 : 1}
              />
            );
          })}
          <circle cx="400" cy="286" r="24" fill="none" stroke="#C9AE82" strokeOpacity="0.55" />
          <polygon points="395,276 411,286 395,296" fill="#C9AE82" fillOpacity="0.85" />
          <text
            x="76"
            y="124"
            fill="#9E9B93"
            fontSize="12"
            letterSpacing="4"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            2.35 : 1 ANAMORPHIC
          </text>
          <text
            x="724"
            y="124"
            textAnchor="end"
            fill="#C9AE82"
            fontSize="12"
            letterSpacing="3"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {index}
          </text>
        </svg>
      )}

      {variant === 'ai-geometry' && (
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          role="img"
          aria-label={`${title} editorial composition`}
        >
          <defs>
            <radialGradient id="orbitGlow" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#C9AE82" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#1B1B22" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#08080A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="#0C0C0F" />
          <rect width="800" height="600" fill="url(#orbitGlow)" />
          <circle cx="400" cy="292" r="210" fill="none" stroke="#F4F2EC" strokeOpacity="0.1" />
          <circle cx="400" cy="292" r="158" fill="none" stroke="#C9AE82" strokeOpacity="0.32" />
          <circle cx="400" cy="292" r="106" fill="none" stroke="#F4F2EC" strokeOpacity="0.2" />
          <ellipse
            cx="400"
            cy="292"
            rx="236"
            ry="82"
            transform="rotate(-18 400 292)"
            fill="none"
            stroke="#C9AE82"
            strokeOpacity="0.45"
          />
          <ellipse
            cx="400"
            cy="292"
            rx="236"
            ry="82"
            transform="rotate(24 400 292)"
            fill="none"
            stroke="#F4F2EC"
            strokeOpacity="0.18"
          />
          <circle cx="400" cy="292" r="46" fill="#C9AE82" fillOpacity="0.16" stroke="#C9AE82" strokeOpacity="0.7" />
          <circle cx="400" cy="292" r="14" fill="#F4F2EC" fillOpacity="0.9" />
          <circle cx="575" cy="204" r="5" fill="#C9AE82" />
          <circle cx="222" cy="364" r="4" fill="#F4F2EC" fillOpacity="0.6" />
          <line x1="120" y1="292" x2="680" y2="292" stroke="#F4F2EC" strokeOpacity="0.08" />
          <line x1="400" y1="70" x2="400" y2="514" stroke="#F4F2EC" strokeOpacity="0.08" />
        </svg>
      )}

      {variant === 'web-grid' && (
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          role="img"
          aria-label={`${title} editorial composition`}
        >
          <rect width="800" height="600" fill="#0D0D11" />
          {/* Browser / layout frame */}
          <rect
            x="92"
            y="84"
            width="616"
            height="432"
            fill="#121216"
            stroke="#F4F2EC"
            strokeOpacity="0.2"
          />
          <line x1="92" y1="126" x2="708" y2="126" stroke="#F4F2EC" strokeOpacity="0.14" />
          {/* Grid columns */}
          {[195, 298, 400, 502, 605].map((x) => (
            <line
              key={x}
              x1={x}
              y1="126"
              x2={x}
              y2="516"
              stroke="#C9AE82"
              strokeOpacity="0.09"
            />
          ))}
          {/* Wireframe hierarchy blocks */}
          <rect x="130" y="162" width="228" height="22" fill="#F4F2EC" fillOpacity="0.82" />
          <rect x="130" y="198" width="164" height="10" fill="#9E9B93" fillOpacity="0.45" />
          <rect x="130" y="218" width="132" height="10" fill="#9E9B93" fillOpacity="0.3" />
          <rect x="130" y="256" width="96" height="28" fill="#C9AE82" fillOpacity="0.85" />
          <rect x="408" y="162" width="262" height="168" fill="#18181E" stroke="#C9AE82" strokeOpacity="0.35" />
          <line x1="408" y1="162" x2="670" y2="330" stroke="#F4F2EC" strokeOpacity="0.08" />
          <line x1="670" y1="162" x2="408" y2="330" stroke="#F4F2EC" strokeOpacity="0.08" />
          <rect x="130" y="368" width="162" height="110" fill="#18181E" stroke="#F4F2EC" strokeOpacity="0.14" />
          <rect x="319" y="368" width="162" height="110" fill="#18181E" stroke="#F4F2EC" strokeOpacity="0.14" />
          <rect x="508" y="368" width="162" height="110" fill="#18181E" stroke="#F4F2EC" strokeOpacity="0.14" />
          <line x1="120" y1="105" x2="180" y2="105" stroke="#F4F2EC" strokeOpacity="0.5" strokeWidth="2" />
          <line x1="612" y1="105" x2="672" y2="105" stroke="#C9AE82" strokeOpacity="0.7" strokeWidth="1.5" />
        </svg>
      )}

      {variant === 'sound-wave' && (
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          role="img"
          aria-label={`${title} editorial composition`}
        >
          <defs>
            <radialGradient id="soundGlow" cx="50%" cy="50%" r="45%">
              <stop offset="0%" stopColor="#C9AE82" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#08080A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="600" fill="#0C0C0F" />
          <rect width="800" height="600" fill="url(#soundGlow)" />
          <line x1="90" y1="300" x2="710" y2="300" stroke="#F4F2EC" strokeOpacity="0.1" />
          {Array.from({ length: 49 }).map((_, i) => {
            const x = 104 + i * 12.3;
            const norm = Math.sin((i / 48) * Math.PI);
            const harmonic =
              Math.abs(Math.sin(i * 0.42)) * 0.65 +
              Math.abs(Math.cos(i * 0.19)) * 0.35;
            const h = 14 + norm * harmonic * 185;
            const isPeak = i >= 20 && i <= 28;
            return (
              <line
                key={i}
                x1={x}
                y1={300 - h}
                x2={x}
                y2={300 + h}
                stroke={isPeak ? '#C9AE82' : '#F4F2EC'}
                strokeOpacity={isPeak ? 0.85 : 0.25 + norm * 0.35}
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}
          <text
            x="104"
            y="108"
            fill="#9E9B93"
            fontSize="12"
            letterSpacing="4"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {category.toUpperCase()}
          </text>
          <text
            x="696"
            y="108"
            textAnchor="end"
            fill="#C9AE82"
            fontSize="12"
            letterSpacing="3"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            STEREO MASTER
          </text>
        </svg>
      )}

      {/* Subtle corner index vignette for polish */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 border border-[#F4F2EC]/8"
      />
    </div>
  );
}
