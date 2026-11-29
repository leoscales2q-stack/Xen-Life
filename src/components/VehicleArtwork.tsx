import React from 'react';
import { VehicleBodyType } from '../types/game';

interface Props {
  bodyType?: VehicleBodyType;
  colorHex?: string;
  fuelType?: 'Petrol' | 'Electric' | 'Hybrid';
  className?: string;
}

export const VehicleArtwork: React.FC<Props> = ({
  bodyType = 'sedan',
  colorHex = '#334155',
  fuelType = 'Petrol',
  className = '',
}) => {
  const isTwoWheel = bodyType === 'scooter' || bodyType === 'sportbike';
  const isTruckOrSemi = bodyType === 'truck' || bodyType === 'semi';

  return (
    <div
      className={`relative rounded-xl bg-gradient-to-b from-slate-100 to-slate-200/80 border border-slate-200/80 overflow-hidden flex items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 260 115"
        className="w-full h-24 sm:h-28 select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`paint-${bodyType}-${colorHex.replace('#', '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={colorHex} stopOpacity="1" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {/* Studio ground shadow */}
        <ellipse cx="130" cy="96" rx="92" ry="7" fill="#0F172A" fillOpacity="0.16" />

        {bodyType === 'scooter' && (
          <g>
            {/* Wheels */}
            <circle cx="72" cy="81" r="14" fill="#1E293B" />
            <circle cx="72" cy="81" r="7" fill="#94A3B8" />
            <circle cx="186" cy="81" r="14" fill="#1E293B" />
            <circle cx="186" cy="81" r="7" fill="#94A3B8" />
            {/* Deck & Body */}
            <path d="M62 72 L95 72 L112 78 L156 78 L170 46 L186 46 L194 74 L172 82 L68 82 Z" fill={colorHex} />
            {/* Seat */}
            <path d="M78 55 Q98 52 115 57 L112 66 L74 66 Z" fill="#1E293B" />
            {/* Handlebar & Shield */}
            <path d="M164 48 L156 28 L142 28" stroke="#334155" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="183" cy="52" r="4" fill="#FEF08A" />
          </g>
        )}

        {bodyType === 'sportbike' && (
          <g>
            <circle cx="66" cy="80" r="16" fill="#0F172A" />
            <circle cx="66" cy="80" r="9" fill="#CBD5E1" />
            <circle cx="192" cy="80" r="16" fill="#0F172A" />
            <circle cx="192" cy="80" r="9" fill="#CBD5E1" />
            {/* Swingarm & Exhaust */}
            <path d="M66 80 L118 74 L145 78" stroke="#64748B" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* Aggressive Fairing & Tank */}
            <path
              d="M52 54 L94 58 L122 44 L164 42 L198 62 L176 74 L126 74 L92 64 Z"
              fill={colorHex}
            />
            <path d="M158 43 L172 32 L182 44 Z" fill="#0F172A" fillOpacity="0.65" />
            <path d="M88 54 L122 50 L118 59 L86 58 Z" fill="#1E293B" />
            <circle cx="194" cy="61" r="3.5" fill="#FEF9C3" />
          </g>
        )}

        {bodyType === 'semi' && (
          <g>
            {/* Cab + Sleeper */}
            <rect x="44" y="26" width="128" height="54" rx="8" fill={colorHex} />
            <path d="M172 34 L214 40 L222 60 L222 80 L172 80 Z" fill={colorHex} />
            {/* Windshield & Side Window */}
            <path d="M176 40 L206 44 L212 57 L176 57 Z" fill="#BAE6FD" />
            <rect x="132" y="34" width="30" height="22" rx="3" fill="#0F172A" fillOpacity="0.7" />
            {/* Exhaust Stacks */}
            <rect x="166" y="18" width="4" height="36" rx="2" fill="#94A3B8" />
            {/* Grille & Bumper */}
            <rect x="215" y="61" width="9" height="17" rx="2" fill="#CBD5E1" />
            <rect x="38" y="76" width="188" height="6" rx="2" fill="#1E293B" />
            {/* Heavy Wheels */}
            {[64, 96, 198].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="84" r="13" fill="#0F172A" />
                <circle cx={wx} cy="84" r="6" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        )}

        {bodyType === 'truck' && (
          <g>
            {/* Bed + Cabin */}
            <path
              d="M36 52 L116 52 L124 34 L178 34 L196 52 L224 56 L224 78 L36 78 Z"
              fill={colorHex}
            />
            {/* Windows */}
            <path d="M128 38 L150 38 L150 52 L123 52 Z" fill="#BAE6FD" />
            <path d="M155 38 L175 38 L188 52 L155 52 Z" fill="#BAE6FD" />
            {/* Grille & Trim */}
            <rect x="219" y="58" width="6" height="12" rx="1" fill="#FEF08A" />
            <rect x="33" y="75" width="194" height="5" rx="2" fill="#1E293B" />
            {/* Offroad Tires */}
            {[68, 192].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="82" r="14" fill="#0F172A" />
                <circle cx={wx} cy="82" r="7" fill="#94A3B8" />
              </g>
            ))}
          </g>
        )}

        {(bodyType === 'suv' || bodyType === 'ev_suv') && (
          <g>
            <path
              d="M38 66 L44 46 L68 35 L162 35 L194 52 L222 57 L224 77 L36 77 Z"
              fill={colorHex}
            />
            <path d="M68 39 L114 39 L114 52 L54 52 Z" fill="#BAE6FD" />
            <path d="M120 39 L158 39 L180 52 L120 52 Z" fill="#BAE6FD" />
            <rect x="36" y="74" width="188" height="5" rx="2" fill="#0F172A" />
            <rect x="217" y="59" width="7" height="7" rx="2" fill="#FEF08A" />
            <rect x="38" y="55" width="6" height="7" rx="1" fill="#F43F5E" />
            {[72, 190].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="82" r="13.5" fill="#0F172A" />
                <circle cx={wx} cy="82" r="7" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        )}

        {(bodyType === 'hatchback' || bodyType === 'ev_hatch') && (
          <g>
            <path
              d="M44 68 L52 44 L86 35 L146 35 L184 54 L216 60 L218 78 L42 78 Z"
              fill={colorHex}
            />
            <path d="M76 39 L112 39 L112 53 L60 53 Z" fill="#BAE6FD" />
            <path d="M117 39 L144 39 L172 53 L117 53 Z" fill="#BAE6FD" />
            <rect x="210" y="61" width="8" height="6" rx="2" fill="#FEF08A" />
            <rect x="44" y="58" width="6" height="7" rx="1" fill="#F43F5E" />
            {[76, 186].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="82" r="12.5" fill="#0F172A" />
                <circle cx={wx} cy="82" r="6.5" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        )}

        {(bodyType === 'sedan' || bodyType === 'ev_sedan') && (
          <g>
            <path
              d="M36 68 L42 54 L76 50 L102 36 L160 36 L192 53 L224 59 L224 78 L36 78 Z"
              fill={colorHex}
            />
            <path d="M104 40 L128 40 L128 52 L84 52 Z" fill="#BAE6FD" />
            <path d="M133 40 L158 40 L180 52 L133 52 Z" fill="#BAE6FD" />
            <rect x="215" y="61" width="9" height="5" rx="2" fill="#FEF08A" />
            <rect x="37" y="57" width="7" height="5" rx="1" fill="#F43F5E" />
            {[74, 190].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="82" r="12.5" fill="#0F172A" />
                <circle cx={wx} cy="82" r="6.5" fill="#CBD5E1" />
              </g>
            ))}
          </g>
        )}

        {(bodyType === 'coupe' || bodyType === 'supercar') && (
          <g>
            {/* Low aero silhouette + rear spoiler for supercar */}
            {bodyType === 'supercar' && (
              <path d="M38 45 L56 45 L54 53 L44 53 Z" fill="#0F172A" />
            )}
            <path
              d="M34 72 L40 56 L78 52 L106 38 L156 38 L194 54 L228 63 L228 78 L34 78 Z"
              fill={colorHex}
            />
            {/* Aero side intake */}
            <path d="M104 62 L138 58 L134 71 L100 71 Z" fill="#0F172A" fillOpacity="0.45" />
            {/* Sleek Canopy */}
            <path d="M104 41 L152 41 L182 54 L88 54 Z" fill="#7DD3FC" />
            <rect x="217" y="64" width="10" height="4" rx="2" fill="#FEF9C3" />
            <rect x="35" y="60" width="8" height="4" rx="1" fill="#F43F5E" />
            {[74, 192].map((wx) => (
              <g key={wx}>
                <circle cx={wx} cy="82" r="12.5" fill="#0F172A" />
                <circle cx={wx} cy="82" r="7" fill="#E2E8F0" />
                <circle cx={wx} cy="82" r="2.5" fill="#0F172A" />
              </g>
            ))}
          </g>
        )}

        {!isTwoWheel && !isTruckOrSemi && (
          <line x1="78" y1="62" x2="174" y2="62" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" />
        )}
      </svg>

      {/* Fuel Powertrain Tag (Clean unboxed corner label) */}
      <span className="absolute top-2 right-2.5 text-[10px] font-bold text-slate-600 font-mono-num">
        {fuelType}
      </span>
    </div>
  );
};
