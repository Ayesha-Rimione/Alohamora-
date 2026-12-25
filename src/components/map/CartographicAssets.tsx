import React from "react";

const INK = "#3b2416";
const INK_MID = "#6b472d";
const INK_LIGHT = "#8f6a47";
const PARCHMENT_FILL = "#efe2c8";
const PARCHMENT_SHADE = "#dfd0b0";

export function CartographicDefs() {
  return (
    <defs>
      {/* Subtle aged paper stipple */}
      <filter id="parchment-stipple" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="11" result="noise" />
        <feColorMatrix
          type="matrix"
          values="0.3 0.25 0.15 0 0
                  0.25 0.2 0.12 0 0
                  0.15 0.12 0.08 0 0
                  0 0 0 0.09 0"
        />
      </filter>

      {/* Aged parchment vignette wash */}
      <radialGradient id="parchment-vignette" cx="50%" cy="48%" r="70%">
        <stop offset="0%" stopColor="#f6ebd6" />
        <stop offset="68%" stopColor="#efe0c2" />
        <stop offset="100%" stopColor="#dec7a0" />
      </radialGradient>

      {/* Crisp muted ink drop shadow — no glow */}
      <filter id="carto-shadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="1.5" dy="2" stdDeviation="1.2" floodColor="#2f1c11" floodOpacity="0.22" />
      </filter>

      {/* Hand-inked Mountain Ridge Cluster */}
      <g id="mountain-cluster">
        <path
          d="M-78,24 L-44,-22 L-16,12 L4,-38 L34,10 L58,-18 L86,24 Z"
          fill="#e7d6b7"
          stroke={INK}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M-44,-22 L-38,24 M4,-38 L-4,24 M58,-18 L54,24" stroke={INK} strokeWidth="1.5" fill="none" />
        <path
          d="M-44,-22 L-56,14 M-44,-14 L-62,22 M4,-38 L-10,6 M4,-28 L-14,18 M4,-18 L-16,24 M58,-18 L44,12 M58,-8 L42,22"
          stroke={INK_MID}
          strokeWidth="1"
          opacity="0.7"
        />
      </g>

      {/* Hand-drawn Forest Grove (muted sepia/olive ink pines) */}
      <g id="forest-grove">
        <path d="M-34,16 L-24,-10 L-14,16 Z" fill="#c8be9b" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <line x1="-24" y1="16" x2="-24" y2="23" stroke={INK} strokeWidth="1.6" />
        <path d="M-16,18 L-4,-18 L8,18 Z" fill="#b9ae89" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M-11,4 L-4,-18 M-13,12 L-4,-6" stroke={INK_MID} strokeWidth="0.9" />
        <line x1="-4" y1="18" x2="-4" y2="25" stroke={INK} strokeWidth="1.7" />
        <path d="M6,16 L18,-12 L30,16 Z" fill="#c8be9b" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <line x1="18" y1="16" x2="18" y2="23" stroke={INK} strokeWidth="1.6" />
        <path d="M-24,22 L-16,3 L-8,22 Z" fill="#d5cba8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M4,22 L12,4 L20,22 Z" fill="#d5cba8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M-38,24 L36,24" stroke={INK_LIGHT} strokeWidth="1" strokeDasharray="4 4" />
      </g>

      {/* Meandering River & Lake */}
      <g id="river-main">
        <path
          d="M 960 -10 C 760 20, 620 120, 440 105 C 290 92, 220 65, 95 102 C -25 138, -110 155, -205 245 C -250 288, -255 335, -262 375"
          fill="none"
          stroke="#9aa8a4"
          strokeWidth="16"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M 960 -10 C 760 20, 620 120, 440 105 C 290 92, 220 65, 95 102 C -25 138, -110 155, -205 245 C -250 288, -255 335, -262 375"
          fill="none"
          stroke={INK_MID}
          strokeWidth="1.6"
          strokeDasharray="18 5 9 4"
          opacity="0.75"
        />
        <path
          d="M 956 4 C 760 32, 620 132, 442 117 C 292 104, 222 77, 98 114 C -18 148, -100 165, -193 254 C -236 296, -241 339, -248 377"
          fill="none"
          stroke={INK_MID}
          strokeWidth="1.3"
          opacity="0.7"
        />
      </g>

      {/* Quiet South-West Pond */}
      <g id="pond-sw">
        <ellipse cx="0" cy="0" rx="82" ry="44" fill="#c7d0cc" stroke={INK_MID} strokeWidth="1.8" opacity="0.75" />
        <ellipse cx="0" cy="0" rx="70" ry="34" fill="none" stroke={INK_MID} strokeWidth="0.9" strokeDasharray="8 6" opacity="0.6" />
        <path d="M-38,-6 Q-18,-12 0,-6 M12,8 Q30,2 48,8 M-25,14 Q-8,19 8,14" fill="none" stroke={INK_MID} strokeWidth="1" opacity="0.7" />
        <path d="M-68,12 L-72,-4 M-64,14 L-64,-6 M66,-10 L70,-24 M62,-8 L64,-22" stroke={INK} strokeWidth="1.3" />
      </g>

      {/* Arched Footbridge */}
      <g id="bridge">
        <path d="M-24,8 Q0,-12 24,8 L24,15 Q0,-3 -24,15 Z" fill="#dfc9a6" stroke={INK} strokeWidth="1.7" />
        <path d="M-22,4 Q0,-15 22,4" fill="none" stroke={INK} strokeWidth="1.3" />
        <line x1="-14" y1="0" x2="-14" y2="8" stroke={INK} strokeWidth="1.2" />
        <line x1="0" y1="-5" x2="0" y2="3" stroke={INK} strokeWidth="1.2" />
        <line x1="14" y1="0" x2="14" y2="8" stroke={INK} strokeWidth="1.2" />
      </g>

      {/* Top-Left 16-Point Sepia Compass Rose */}
      <g id="compass-rose" filter="url(#carto-shadow)">
        <circle cx="0" cy="0" r="56" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.8" />
        <circle cx="0" cy="0" r="49" fill="none" stroke={INK_MID} strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="0" cy="0" r="34" fill="none" stroke={INK_MID} strokeWidth="0.9" />
        <polygon points="34,-34 8,-3 0,0" fill={INK_MID} />
        <polygon points="-34,-34 -8,-3 0,0" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="0.8" />
        <polygon points="34,34 8,3 0,0" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="0.8" />
        <polygon points="-34,34 -8,3 0,0" fill={INK_MID} />
        <polygon points="0,-52 7,-10 0,0" fill={INK} />
        <polygon points="0,-52 -7,-10 0,0" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.1" />
        <polygon points="0,52 7,10 0,0" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.1" />
        <polygon points="0,52 -7,10 0,0" fill={INK} />
        <polygon points="52,0 10,7 0,0" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.1" />
        <polygon points="52,0 10,-7 0,0" fill={INK} />
        <polygon points="-52,0 -10,7 0,0" fill={INK} />
        <polygon points="-52,0 -10,-7 0,0" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.1" />
        <circle cx="0" cy="0" r="4" fill="#c79e54" stroke={INK} strokeWidth="1.3" />
        <text x="0" y="-62" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="bold" fontSize="16" fill={INK}>N</text>
        <text x="0" y="74" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="bold" fontSize="13" fill={INK}>S</text>
        <text x="66" y="5" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="bold" fontSize="13" fill={INK}>E</text>
        <text x="-66" y="5" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="bold" fontSize="13" fill={INK}>W</text>
      </g>

      {/* ====================================================================
          THE ONE AND ONLY CASTLE — Central Career Destination
         ==================================================================== */}
      <g id="landmark-castle" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="36" rx="86" ry="16" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.3" />
        <rect x="-64" y="-12" width="128" height="46" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="2" />
        <rect x="-74" y="-34" width="24" height="68" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="-76,-34 -62,-62 -48,-34" fill="#a88b68" stroke={INK} strokeWidth="1.8" />
        <line x1="-62" y1="-62" x2="-62" y2="-74" stroke={INK} strokeWidth="1.4" />
        <path d="M-62,-74 L-50,-70 L-62,-66 Z" fill="#5c364c" stroke={INK} strokeWidth="1" />

        <rect x="50" y="-34" width="24" height="68" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="48,-34 62,-62 76,-34" fill="#a88b68" stroke={INK} strokeWidth="1.8" />
        <line x1="62" y1="-62" x2="62" y2="-74" stroke={INK} strokeWidth="1.4" />
        <path d="M62,-74 L74,-70 L62,-66 Z" fill="#5c364c" stroke={INK} strokeWidth="1" />

        <rect x="-40" y="-52" width="24" height="86" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="2" />
        <polygon points="-42,-52 -28,-84 -14,-52" fill="#8e6c4d" stroke={INK} strokeWidth="1.8" />
        <rect x="16" y="-52" width="24" height="86" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="2" />
        <polygon points="14,-52 28,-84 42,-52" fill="#8e6c4d" stroke={INK} strokeWidth="1.8" />

        <rect x="-18" y="-68" width="36" height="102" fill="#f3e6cf" stroke={INK} strokeWidth="2.1" />
        <polygon points="-21,-68 0,-110 21,-68" fill="#5c364c" stroke={INK} strokeWidth="2" />
        <line x1="0" y1="-110" x2="0" y2="-126" stroke={INK} strokeWidth="1.6" />
        <path d="M0,-126 L16,-121 L0,-116 Z" fill="#c79e54" stroke={INK} strokeWidth="1.1" />

        <path
          d="M-50,-12 L-50,-19 L-42,-19 L-42,-12 M42,-12 L42,-19 L50,-19 L50,-12"
          fill={PARCHMENT_FILL}
          stroke={INK}
          strokeWidth="1.6"
        />

        <path d="M-12,34 L-12,10 C-12,-2 12,-2 12,10 L12,34 Z" fill="#4e3222" stroke={INK} strokeWidth="2" />
        <line x1="-6" y1="8" x2="-6" y2="34" stroke={PARCHMENT_FILL} strokeWidth="0.9" opacity="0.5" />
        <line x1="0" y1="4" x2="0" y2="34" stroke={PARCHMENT_FILL} strokeWidth="0.9" opacity="0.5" />
        <line x1="6" y1="8" x2="6" y2="34" stroke={PARCHMENT_FILL} strokeWidth="0.9" opacity="0.5" />

        <path d="M-30,-38 L-30,-28 M-26,-38 L-26,-28 M26,-38 L26,-28 M30,-38 L30,-28 M0,-54 L0,-40" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M-66,-10 L-56,-10 M-68,6 L-58,6 M56,-4 L66,-4 M58,12 L68,12 M-12,-14 L12,-14" stroke={INK_MID} strokeWidth="1" opacity="0.65" />
      </g>

      {/* ====================================================================
          NON-CASTLE REGIONAL LANDMARKS (ZERO CASTLES BELOW)
         ==================================================================== */}

      {/* 1. Competitions & Hackathons — Tournament Pavilion Tent */}
      <g id="landmark-pavilion" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="24" rx="58" ry="12" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.2" />
        <line x1="-42" y1="-22" x2="-42" y2="20" stroke={INK} strokeWidth="1.6" />
        <path d="M-42,-22 L-28,-18 L-42,-14 Z" fill="#8b3b2e" stroke={INK} strokeWidth="1" />
        <line x1="42" y1="-22" x2="42" y2="20" stroke={INK} strokeWidth="1.6" />
        <path d="M42,-22 L56,-18 L42,-14 Z" fill="#5c364c" stroke={INK} strokeWidth="1" />
        <polygon points="-38,22 -32,-10 32,-10 38,22" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.8" />
        <polygon points="0,-42 -40,-10 40,-10" fill="#e5cfa6" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M0,-42 L-20,-10 M0,-42 L-6,-10 M0,-42 L8,-10 M0,-42 L22,-10" stroke={INK_MID} strokeWidth="1.1" />
        <line x1="0" y1="-42" x2="0" y2="-56" stroke={INK} strokeWidth="1.6" />
        <path d="M0,-56 L15,-51 L0,-46 Z" fill="#c79e54" stroke={INK} strokeWidth="1" />
        <path d="M-11,22 L-7,-4 L7,-4 L11,22 Z" fill="#5b3b28" stroke={INK} strokeWidth="1.5" />
      </g>

      {/* 2. Jobs & Internships — Timber Guildhouse & Signpost */}
      <g id="landmark-guildhall" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="26" rx="64" ry="12" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.2" />
        <rect x="-42" y="-6" width="84" height="32" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="-48,-6 0,-42 48,-6" fill="#bfa37b" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <rect x="20" y="-36" width="10" height="18" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.5" />
        <line x1="-18" y1="-6" x2="-18" y2="26" stroke={INK_MID} strokeWidth="1.5" />
        <line x1="18" y1="-6" x2="18" y2="26" stroke={INK_MID} strokeWidth="1.5" />
        <line x1="-42" y1="8" x2="42" y2="8" stroke={INK_MID} strokeWidth="1.2" />
        <rect x="-8" y="8" width="16" height="18" rx="8" fill="#5b3b28" stroke={INK} strokeWidth="1.5" />
        <rect x="-34" y="1" width="10" height="11" fill="#d9c6a3" stroke={INK} strokeWidth="1.3" />
        <rect x="24" y="1" width="10" height="11" fill="#d9c6a3" stroke={INK} strokeWidth="1.3" />
        <line x1="-54" y1="26" x2="-54" y2="-10" stroke={INK} strokeWidth="1.6" />
        <line x1="-54" y1="-6" x2="-42" y2="-6" stroke={INK} strokeWidth="1.4" />
        <rect x="-61" y="-3" width="12" height="11" fill="#e6cf9f" stroke={INK} strokeWidth="1.2" />
      </g>

      {/* 3. Skills Hub — Carved Compass Courtyard & Obelisk Plinth */}
      <g id="landmark-obelisk" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="18" rx="56" ry="20" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.7" />
        <ellipse cx="0" cy="16" rx="42" ry="14" fill={PARCHMENT_FILL} stroke={INK_MID} strokeWidth="1.2" strokeDasharray="4 3" />
        <rect x="-18" y="4" width="36" height="10" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.6" />
        <rect x="-12" y="-4" width="24" height="8" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.5" />
        <polygon points="-8,-4 -5,-44 0,-54 5,-44 8,-4" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="0" cy="-26" r="5" fill="#5c364c" stroke={INK} strokeWidth="1" />
        <path d="M-2,-26 L2,-26 M0,-28 L0,-24" stroke="#f6ebd6" strokeWidth="1.2" />
      </g>

      {/* 4. Courses & Learning — University Lecture Hall & Cupola */}
      <g id="landmark-academy" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="26" rx="64" ry="12" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.2" />
        <rect x="-44" y="-8" width="88" height="34" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="-50,-8 0,-30 50,-8" fill="#c7ab82" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <rect x="-11" y="-50" width="22" height="20" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.7" />
        <polygon points="-14,-50 0,-66 14,-50" fill="#8e6c4d" stroke={INK} strokeWidth="1.7" />
        <circle cx="0" cy="-40" r="4.5" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.2" />
        <line x1="-26" y1="-8" x2="-26" y2="26" stroke={INK} strokeWidth="1.8" />
        <line x1="-14" y1="-8" x2="-14" y2="26" stroke={INK} strokeWidth="1.8" />
        <line x1="14" y1="-8" x2="14" y2="26" stroke={INK} strokeWidth="1.8" />
        <line x1="26" y1="-8" x2="26" y2="26" stroke={INK} strokeWidth="1.8" />
        <path d="M-8,26 L-8,8 C-8,0 8,0 8,8 L8,26 Z" fill="#5b3b28" stroke={INK} strokeWidth="1.6" />
      </g>

      {/* 5. Projects & Portfolio — Artisan Drafting Workshop */}
      <g id="landmark-workshop" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="26" rx="64" ry="12" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.2" />
        <rect x="14" y="0" width="32" height="26" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.7" />
        <polygon points="12,0 30,-16 48,0" fill="#bfa37b" stroke={INK} strokeWidth="1.7" />
        <rect x="-46" y="-8" width="62" height="34" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="-50,-8 -15,-38 20,-8" fill="#ab8d67" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <rect x="-36" y="-32" width="8" height="18" fill={PARCHMENT_SHADE} stroke={INK} strokeWidth="1.5" />
        <rect x="-25" y="6" width="16" height="20" rx="8" fill="#5b3b28" stroke={INK} strokeWidth="1.5" />
        <rect x="23" y="8" width="14" height="12" fill="#d9c6a3" stroke={INK} strokeWidth="1.4" />
        <line x1="30" y1="8" x2="30" y2="20" stroke={INK} strokeWidth="1" />
        <line x1="23" y1="14" x2="37" y2="14" stroke={INK} strokeWidth="1" />
      </g>

      {/* 6. Learning Resources — Gabled Archive Reading Hall */}
      <g id="landmark-library" filter="url(#carto-shadow)">
        <ellipse cx="0" cy="26" rx="64" ry="12" fill={PARCHMENT_SHADE} stroke={INK_MID} strokeWidth="1.2" />
        <rect x="-46" y="-6" width="92" height="32" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.9" />
        <polygon points="-52,-6 0,-32 52,-6" fill="#bfa37b" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <polygon points="-18,-6 0,-38 18,-6" fill={PARCHMENT_FILL} stroke={INK} strokeWidth="1.8" />
        <path d="M-34,16 L-34,4 C-34,-1 -24,-1 -24,4 L-24,16 Z" fill="#d9c6a3" stroke={INK} strokeWidth="1.4" />
        <path d="M24,16 L24,4 C24,-1 34,-1 34,4 L34,16 Z" fill="#d9c6a3" stroke={INK} strokeWidth="1.4" />
        <path d="M-7,26 L-7,8 C-7,1 7,1 7,8 L7,26 Z" fill="#5b3b28" stroke={INK} strokeWidth="1.6" />
        <circle cx="0" cy="-16" r="4.5" fill="#d9c6a3" stroke={INK} strokeWidth="1.2" />
      </g>
    </defs>
  );
}

export function CartographicBorder({
  minX,
  minY,
  width,
  height,
}: {
  minX: number;
  minY: number;
  width: number;
  height: number;
}) {
  return (
    <g className="cartographic-border pointer-events-none" aria-hidden="true">
      <rect x={minX} y={minY} width={width} height={height} fill="none" stroke={INK} strokeWidth="5" />
      <rect
        x={minX + 12}
        y={minY + 12}
        width={width - 24}
        height={height - 24}
        fill="none"
        stroke={INK_MID}
        strokeWidth="1.4"
      />
      <circle cx={minX + 12} cy={minY + 12} r="5" fill="#c79e54" stroke={INK} strokeWidth="1.6" />
      <circle cx={minX + width - 12} cy={minY + 12} r="5" fill="#c79e54" stroke={INK} strokeWidth="1.6" />
      <circle cx={minX + 12} cy={minY + height - 12} r="5" fill="#c79e54" stroke={INK} strokeWidth="1.6" />
      <circle cx={minX + width - 12} cy={minY + height - 12} r="5" fill="#c79e54" stroke={INK} strokeWidth="1.6" />
    </g>
  );
}
