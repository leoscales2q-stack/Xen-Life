import React from 'react';
import { CharacterAppearance, Gender, LifeStage } from '../types/game';

interface Props {
  appearance: CharacterAppearance;
  age: number;
  gender?: Gender;
  lifeStage?: LifeStage;
  happiness?: number;
  isPrisoner?: boolean;
  isSick?: boolean;
  isRoyal?: boolean;
  stress?: number;
  size?: number;
  className?: string;
}

const LIP_COLOR_MAP: Record<NonNullable<CharacterAppearance['lipTint']>, string> = {
  natural: '#7C2D12',
  rose: '#BE185D',
  crimson: '#991B1B',
  plum: '#7E22CE',
};

export const CharacterAvatar: React.FC<Props> = ({
  appearance,
  age,
  gender,
  happiness = 75,
  isPrisoner = false,
  isSick = false,
  isRoyal = false,
  stress = 15,
  size = 64,
  className = '',
}) => {
  const isBaby = age < 3;
  const isAdultJaw = age >= 16;
  const isElderly = age >= 65;
  const hairColor = isElderly ? '#CBD5E1' : appearance.hairColor;
  const lipStroke = LIP_COLOR_MAP[appearance.lipTint ?? 'natural'];
  const showLashes = appearance.eyelashes ?? gender === 'Female';
  const facialHair = isAdultJaw ? (appearance.facialHair ?? 'none') : 'none';
  const accessory = appearance.accessory ?? 'none';

  const smilePath =
    happiness >= 65
      ? 'M42 63 Q50 70 58 63'
      : happiness >= 35
      ? 'M43 65 L57 65'
      : 'M42 68 Q50 62 58 68';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`rounded-2xl shrink-0 select-none ${className}`}
      aria-label="Character portrait"
    >
      <defs>
        <linearGradient id="avatarBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="22" fill="url(#avatarBg)" />

      {/* Shoulders / Outfit */}
      <path
        d="M18 100 C18 79 33 74 50 74 C67 74 82 79 82 100 Z"
        fill={
          isPrisoner
            ? '#EA580C'
            : appearance.wardrobe === 'scrubs'
            ? '#0D9488'
            : appearance.wardrobe === 'robe'
            ? '#1E293B'
            : appearance.wardrobe === 'uniform'
            ? '#334155'
            : appearance.wardrobe === 'suit'
            ? '#0F172A'
            : appearance.wardrobe === 'luxury'
            ? '#1E1B4B'
            : appearance.outfitColor
        }
      />
      {/* Wardrobe Collar & Details */}
      {isPrisoner ? (
        <g>
          <path d="M40 74 L50 86 L60 74 Z" fill="#F8FAFC" />
          <path d="M40 74 L50 86 L60 74" fill="none" stroke="#9A3412" strokeWidth="1.5" />
          <rect x="61" y="84" width="9" height="4" rx="1" fill="#FDBA74" />
        </g>
      ) : appearance.wardrobe === 'suit' ? (
        <g>
          <path d="M40 74 L50 88 L60 74 Z" fill="#FFFFFF" />
          <path d="M48 79 L52 79 L53 96 L50 99 L47 96 Z" fill="#BE123C" />
        </g>
      ) : appearance.wardrobe === 'scrubs' ? (
        <g>
          <path d="M42 74 L50 85 L58 74" fill="none" stroke="#99F6E4" strokeWidth="2" />
          <rect x="61" y="84" width="7" height="5" rx="1" fill="#F8FAFC" />
        </g>
      ) : appearance.wardrobe === 'robe' ? (
        <g>
          <path d="M43 74 L46 92 L41 92 Z" fill="#FFFFFF" />
          <path d="M57 74 L54 92 L59 92 Z" fill="#FFFFFF" />
        </g>
      ) : appearance.wardrobe === 'uniform' ? (
        <g>
          <rect x="23" y="79" width="11" height="3" rx="1" fill="#FBBF24" />
          <rect x="66" y="79" width="11" height="3" rx="1" fill="#FBBF24" />
          <path d="M41 74 L50 84 L59 74 Z" fill="#CBD5E1" />
        </g>
      ) : appearance.wardrobe === 'luxury' ? (
        <g>
          <path d="M40 74 L50 88 L60 74 Z" fill="#F8FAFC" />
          <circle cx="62" cy="85" r="2.2" fill="#FBBF24" />
        </g>
      ) : (
        <path d="M40 75 L50 85 L60 75 Z" fill="#FFFFFF" opacity="0.85" />
      )}

      {/* Neck */}
      <rect x="44" y="65" width="12" height="14" rx="5" fill={appearance.skinTone} />

      {/* Hair Back for long/bob */}
      {(appearance.hairStyle === 'long' || appearance.hairStyle === 'bob') && !isBaby && (
        <path
          d={
            appearance.hairStyle === 'long'
              ? 'M24 44 C24 22 76 22 76 44 L78 82 L22 82 Z'
              : 'M25 44 C25 22 75 22 75 44 L75 64 L25 64 Z'
          }
          fill={hairColor}
        />
      )}

      {/* Ears */}
      <circle cx="28" cy="50" r="5" fill={appearance.skinTone} />
      <circle cx="72" cy="50" r="5" fill={appearance.skinTone} />

      {/* Earrings accessory */}
      {accessory === 'earrings' && !isBaby && (
        <g>
          <circle cx="27.5" cy="55" r="2" fill="#F59E0B" stroke="#B45309" strokeWidth="0.6" />
          <circle cx="72.5" cy="55" r="2" fill="#F59E0B" stroke="#B45309" strokeWidth="0.6" />
        </g>
      )}

      {/* Head */}
      <ellipse
        cx="50"
        cy="49"
        rx={isBaby ? 22 : 21}
        ry={isBaby ? 21 : 23}
        fill={appearance.skinTone}
      />

      {/* Elderly wrinkles */}
      {isElderly && (
        <g stroke="#000000" strokeOpacity="0.16" strokeWidth="1.2" fill="none">
          <path d="M41 34 Q50 32 59 34" />
          <path d="M35 55 Q37 59 39 62" />
          <path d="M65 55 Q63 59 61 62" />
        </g>
      )}

      {/* Facial Hair */}
      {facialHair === 'stubble' && (
        <path
          d="M31 54 C32 69 40 73 50 73 C60 73 68 69 69 54 C66 64 59 69 50 69 C41 69 34 64 31 54 Z"
          fill={hairColor}
          fillOpacity="0.32"
        />
      )}
      {facialHair === 'goatee' && (
        <path
          d="M42 60 Q50 57 58 60 L56 71 Q50 74 44 71 Z"
          fill={hairColor}
          fillOpacity="0.9"
        />
      )}
      {facialHair === 'beard' && (
        <path
          d="M30 51 C30 69 40 75 50 75 C60 75 70 69 70 51 C66 59 59 61 50 61 C41 61 34 59 30 51 Z"
          fill={hairColor}
          fillOpacity="0.92"
        />
      )}

      {/* Eyelashes */}
      {showLashes && !isBaby && (
        <g stroke="#1E293B" strokeWidth="1.25" strokeLinecap="round">
          <line x1="38.5" y1="46" x2="36.5" y2="44.2" />
          <line x1="40" y1="45.2" x2="38.8" y2="43.2" />
          <line x1="61.5" y1="46" x2="63.5" y2="44.2" />
          <line x1="60" y1="45.2" x2="61.2" y2="43.2" />
        </g>
      )}

      {/* Eyes */}
      <circle cx="41" cy="48" r="2.7" fill={appearance.eyeColor} />
      <circle cx="59" cy="48" r="2.7" fill={appearance.eyeColor} />
      <circle cx="42" cy="47" r="0.8" fill="#FFFFFF" />
      <circle cx="60" cy="47" r="0.8" fill="#FFFFFF" />

      {/* Sickness / Fatigue cues */}
      {isSick && (
        <g>
          <ellipse cx="50" cy="49" rx={isBaby ? 22 : 21} ry={isBaby ? 21 : 23} fill="#D9F99D" fillOpacity="0.24" />
          <circle cx="36" cy="57" r="3.8" fill="#FB7185" fillOpacity="0.35" />
          <circle cx="64" cy="57" r="3.8" fill="#FB7185" fillOpacity="0.35" />
          <path d="M37 52 Q41 53.5 45 52" stroke="#64748B" strokeWidth="1" fill="none" />
          <path d="M55 52 Q59 53.5 63 52" stroke="#64748B" strokeWidth="1" fill="none" />
        </g>
      )}

      {/* Eyebrows */}
      {stress >= 75 || isSick ? (
        <g>
          <path d="M36 41 L46 43.5" stroke={hairColor} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M54 43.5 L64 41" stroke={hairColor} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <g>
          <path d="M36 42 Q41 40 46 42" stroke={hairColor} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M54 42 Q59 40 64 42" stroke={hairColor} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Glasses */}
      {appearance.glasses && !isBaby && (
        <g stroke="#1E293B" strokeWidth="1.8" fill="none">
          <rect x="34" y="43" width="14" height="10" rx="3" />
          <rect x="52" y="43" width="14" height="10" rx="3" />
          <line x1="48" y1="47" x2="52" y2="47" />
        </g>
      )}

      {/* Mouth / Lip Tint */}
      <path
        d={smilePath}
        stroke={lipStroke}
        strokeWidth={appearance.lipTint && appearance.lipTint !== 'natural' ? '2.7' : '2.2'}
        strokeLinecap="round"
        fill="none"
      />

      {/* Hair Top */}
      {isBaby ? (
        <path d="M46 27 Q51 21 55 27" stroke={hairColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      ) : (
        <>
          {appearance.hairStyle === 'short' && (
            <path d="M29 43 C29 24 71 24 71 43 C66 34 34 34 29 43 Z" fill={hairColor} />
          )}
          {appearance.hairStyle === 'fade' && (
            <path d="M30 40 C30 22 70 22 70 40 C65 30 35 30 30 40 Z" fill={hairColor} />
          )}
          {appearance.hairStyle === 'curly' && (
            <g fill={hairColor}>
              <circle cx="34" cy="32" r="7" />
              <circle cx="44" cy="27" r="8" />
              <circle cx="56" cy="27" r="8" />
              <circle cx="66" cy="32" r="7" />
              <circle cx="29" cy="39" r="5" />
              <circle cx="71" cy="39" r="5" />
            </g>
          )}
          {appearance.hairStyle === 'bun' && (
            <g fill={hairColor}>
              <circle cx="50" cy="20" r="8" />
              <path d="M29 42 C29 25 71 25 71 42 C64 34 36 34 29 42 Z" />
            </g>
          )}
          {(appearance.hairStyle === 'long' || appearance.hairStyle === 'bob') && (
            <path d="M28 43 C30 25 70 25 72 43 C62 34 38 34 28 43 Z" fill={hairColor} />
          )}
        </>
      )}

      {/* Headband accessory */}
      {accessory === 'headband' && !isBaby && (
        <path
          d="M29 37 Q50 26 71 37"
          stroke={appearance.outfitColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Royal Crown */}
      {isRoyal && !isBaby && !isPrisoner && (
        <g>
          <path
            d="M34 25 L37 13 L44 20 L50 11 L56 20 L63 13 L66 25 Z"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="19" r="1.6" fill="#E11D48" />
          <circle cx="40" cy="21" r="1.2" fill="#0284C7" />
          <circle cx="60" cy="21" r="1.2" fill="#0284C7" />
        </g>
      )}
    </svg>
  );
};
