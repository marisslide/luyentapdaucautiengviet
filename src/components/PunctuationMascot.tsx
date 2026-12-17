import React from 'react';
import type { PunctuationId } from '../types/app';

interface MascotProps {
  id: PunctuationId;
  size?: number;
  mood?: 'normal' | 'happy' | 'curious';
  className?: string;
  animate?: boolean;
}

export const PunctuationMascot: React.FC<MascotProps> = ({
  id,
  size = 96,
  mood = 'normal',
  className = '',
  animate = false,
}) => {
  const animClass = animate ? 'animate-float-gentle' : '';
  const uid = React.useId().replace(/:/g, '');

  const renderEyes = (cx1: number, cx2: number, cy: number, scale = 1, surprised = false) => {
    const r = (surprised ? 7.2 : 6.2) * scale;
    const pupilR = (surprised ? 3.2 : 3.6) * scale;
    return (
      <g>
        {/* Left Eye */}
        <ellipse cx={cx1} cy={cy} rx={r} ry={r * 1.15} fill="#FFFFFF" stroke="#1E293B" strokeWidth={1.4 * scale} />
        <circle cx={cx1 + (mood === 'curious' ? 1.2 : 0.4)} cy={cy} r={pupilR} fill="#0F172A" />
        <circle cx={cx1 - 1.4 * scale} cy={cy - 1.8 * scale} r={1.6 * scale} fill="#FFFFFF" />
        <circle cx={cx1 + 1.4 * scale} cy={cy + 1.4 * scale} r={0.8 * scale} fill="#FFFFFF" opacity="0.85" />

        {/* Right Eye */}
        <ellipse cx={cx2} cy={cy} rx={r} ry={r * 1.15} fill="#FFFFFF" stroke="#1E293B" strokeWidth={1.4 * scale} />
        <circle cx={cx2 + (mood === 'curious' ? 1.2 : 0.4)} cy={cy} r={pupilR} fill="#0F172A" />
        <circle cx={cx2 - 1.4 * scale} cy={cy - 1.8 * scale} r={1.6 * scale} fill="#FFFFFF" />
        <circle cx={cx2 + 1.4 * scale} cy={cy + 1.4 * scale} r={0.8 * scale} fill="#FFFFFF" opacity="0.85" />

        {/* Mouth */}
        {mood === 'happy' ? (
          <path
            d={`M ${(cx1 + cx2) / 2 - 6 * scale} ${cy + 10 * scale} Q ${(cx1 + cx2) / 2} ${cy + 16 * scale} ${(cx1 + cx2) / 2 + 6 * scale} ${cy + 10 * scale}`}
            fill="#F43F5E"
            stroke="#1E293B"
            strokeWidth={1.5 * scale}
            strokeLinecap="round"
          />
        ) : surprised ? (
          <ellipse
            cx={(cx1 + cx2) / 2}
            cy={cy + 11 * scale}
            rx={3.2 * scale}
            ry={4 * scale}
            fill="#1E293B"
          />
        ) : (
          <path
            d={`M ${(cx1 + cx2) / 2 - 5 * scale} ${cy + 10 * scale} Q ${(cx1 + cx2) / 2} ${cy + 14 * scale} ${(cx1 + cx2) / 2 + 5 * scale} ${cy + 10 * scale}`}
            fill="none"
            stroke="#1E293B"
            strokeWidth={1.7 * scale}
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const renderLimbs = (bodyColor: string, legY: number, leftArm: string, rightArm: string, leftX = 48, rightX = 72) => (
    <g stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {/* Legs */}
      <path d={`M ${leftX} ${legY} L ${leftX - 3} ${legY + 14}`} fill="none" stroke={bodyColor} strokeWidth="5.5" />
      <path d={`M ${rightX} ${legY} L ${rightX + 3} ${legY + 14}`} fill="none" stroke={bodyColor} strokeWidth="5.5" />
      <ellipse cx={leftX - 5} cy={legY + 16} rx="7" ry="4" fill="#FFFFFF" />
      <ellipse cx={rightX + 5} cy={legY + 16} rx="7" ry="4" fill="#FFFFFF" />

      {/* Arms */}
      <path d={leftArm} fill="none" stroke={bodyColor} strokeWidth="5" />
      <path d={rightArm} fill="none" stroke={bodyColor} strokeWidth="5" />
    </g>
  );

  if (id === 'period') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu chấm">
        <defs>
          <radialGradient id={`g-dot-${uid}`} cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="45%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="110" rx="28" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#1D4ED8', 88, 'M 33 66 Q 20 60 18 48', 'M 87 66 Q 98 56 96 42')}
        {/* Checkered Finish Flag held in right hand */}
        <g transform="translate(92, 16)">
          <line x1="2" y1="0" x2="2" y2="34" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(3, 1)">
            <rect x="0" y="0" width="22" height="16" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.4" />
            <rect x="0" y="0" width="5.5" height="5.3" fill="#0F172A" />
            <rect x="11" y="0" width="5.5" height="5.3" fill="#0F172A" />
            <rect x="5.5" y="5.3" width="5.5" height="5.3" fill="#0F172A" />
            <rect x="16.5" y="5.3" width="5.5" height="5.3" fill="#0F172A" />
            <rect x="0" y="10.6" width="5.5" height="5.4" fill="#0F172A" />
            <rect x="11" y="10.6" width="5.5" height="5.4" fill="#0F172A" />
          </g>
        </g>
        {/* Gloves */}
        <circle cx="18" cy="48" r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="95" cy="43" r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Sphere Body */}
        <circle cx="60" cy="64" r="30" fill={`url(#g-dot-${uid})`} stroke="#1E3A8A" strokeWidth="1.5" />
        <ellipse cx="49" cy="46" rx="10" ry="5" transform="rotate(-24 49 46)" fill="#FFFFFF" opacity="0.35" />
        {renderEyes(50, 70, 62, 1)}
      </svg>
    );
  }

  if (id === 'question') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu chấm hỏi">
        <defs>
          <radialGradient id={`g-q-${uid}`} cx="35%" cy="25%" r="75%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="48%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#0C4A6E" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="26" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#0369A1', 90, 'M 43 58 Q 28 60 22 48', 'M 73 58 Q 88 54 94 42', 52, 68)}
        {/* Magnifying Glass held in right hand */}
        <g transform="translate(86, 22)">
          <line x1="8" y1="20" x2="2" y2="30" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <circle cx="13" cy="13" r="10" fill="#E0F2FE" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M 8 9 Q 11 6 15 8" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="22" cy="48" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="92" cy="44" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Question mark body */}
        <path
          d="M 41 36 C 41 18, 79 18, 79 36 C 79 48, 66 52, 64 62 L 64 71 C 64 75, 56 75, 56 71 L 56 60 C 56 48, 68 44, 68 36 C 68 27, 52 27, 52 36 C 52 40, 41 40, 41 36 Z"
          fill={`url(#g-q-${uid})`}
          stroke="#0C4A6E"
          strokeWidth="1.6"
        />
        <circle cx="60" cy="87" r="10" fill={`url(#g-q-${uid})`} stroke="#0C4A6E" strokeWidth="1.6" />
        {renderEyes(53, 67, 37, 0.85)}
      </svg>
    );
  }

  if (id === 'exclamation') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu chấm than">
        <defs>
          <radialGradient id={`g-ex-${uid}`} cx="35%" cy="25%" r="75%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="48%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="26" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#D97706', 90, 'M 46 52 Q 26 42 22 28', 'M 74 52 Q 94 42 98 28', 52, 68)}
        <circle cx="22" cy="28" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="98" cy="28" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Vertical stem */}
        <path
          d="M 46 22 C 46 14, 74 14, 74 22 L 69 68 C 68 74, 52 74, 51 68 Z"
          fill={`url(#g-ex-${uid})`}
          stroke="#92400E"
          strokeWidth="1.6"
        />
        <ellipse cx="55" cy="26" rx="4" ry="8" fill="#FFFFFF" opacity="0.35" />
        {/* Bottom dot */}
        <circle cx="60" cy="87" r="10.5" fill={`url(#g-ex-${uid})`} stroke="#92400E" strokeWidth="1.6" />
        {renderEyes(53, 67, 42, 0.9, true)}
      </svg>
    );
  }

  if (id === 'comma') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu phẩy">
        <defs>
          <radialGradient id={`g-cm-${uid}`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="50%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#065F46" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="25" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#059669', 88, 'M 40 56 Q 24 58 20 46', 'M 80 56 Q 94 52 98 40', 48, 68)}
        <circle cx="20" cy="46" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="98" cy="40" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Comma head + curving tail */}
        <path
          d="M 60 22 C 77 22, 87 36, 85 54 C 83 74, 67 90, 48 96 C 43 97, 41 91, 46 87 C 57 80, 62 72, 62 66 C 44 65, 36 53, 38 40 C 40 28, 49 22, 60 22 Z"
          fill={`url(#g-cm-${uid})`}
          stroke="#065F46"
          strokeWidth="1.6"
        />
        <ellipse cx="52" cy="31" rx="7" ry="4" transform="rotate(-20 52 31)" fill="#FFFFFF" opacity="0.35" />
        {renderEyes(53, 70, 45, 0.9)}
      </svg>
    );
  }

  if (id === 'colon') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu hai chấm">
        <defs>
          <radialGradient id={`g-cl-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#DDD6FE" />
            <stop offset="48%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4C1D95" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="26" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#6D28D9', 90, 'M 40 66 Q 22 62 18 50', 'M 80 66 Q 98 62 102 50', 50, 70)}
        <circle cx="18" cy="50" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="102" cy="50" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Top circle */}
        <circle cx="60" cy="36" r="19" fill={`url(#g-cl-${uid})`} stroke="#4C1D95" strokeWidth="1.6" />
        <ellipse cx="53" cy="26" rx="6" ry="3.5" transform="rotate(-20 53 26)" fill="#FFFFFF" opacity="0.35" />
        {/* Bottom circle */}
        <circle cx="60" cy="76" r="19" fill={`url(#g-cl-${uid})`} stroke="#4C1D95" strokeWidth="1.6" />
        <ellipse cx="53" cy="66" rx="6" ry="3.5" transform="rotate(-20 53 66)" fill="#FFFFFF" opacity="0.3" />
        {renderEyes(53, 67, 36, 0.85)}
      </svg>
    );
  }

  if (id === 'dash') {
    return (
      <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu gạch ngang">
        <defs>
          <linearGradient id={`g-ds-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="45%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#9A3412" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="34" ry="5" fill="#0F172A" opacity="0.14" />
        {renderLimbs('#C2410C', 76, 'M 22 64 Q 14 76 20 84', 'M 98 64 Q 106 54 102 42', 46, 74)}
        {/* Microphone held in right hand */}
        <g transform="translate(95, 22)">
          <line x1="6" y1="12" x2="6" y2="26" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="6" cy="9" r="7" fill="#64748B" stroke="#0F172A" strokeWidth="1.8" />
          <line x1="1" y1="9" x2="11" y2="9" stroke="#CBD5E1" strokeWidth="1.2" />
        </g>
        <circle cx="20" cy="84" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="101" cy="43" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
        {/* Horizontal bar */}
        <rect x="18" y="48" width="84" height="28" rx="14" fill={`url(#g-ds-${uid})`} stroke="#9A3412" strokeWidth="1.6" />
        <rect x="28" y="51" width="64" height="5" rx="2.5" fill="#FFFFFF" opacity="0.32" />
        {renderEyes(50, 70, 60, 0.88)}
      </svg>
    );
  }

  // quotes (“ ”)
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={`${animClass} ${className}`} aria-label="Nhân vật dấu ngoặc kép">
      <defs>
        <radialGradient id={`g-qt-${uid}`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="50%" stopColor="#DB2777" />
          <stop offset="100%" stopColor="#831843" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="#0F172A" opacity="0.14" />
      {renderLimbs('#BE185D', 82, 'M 24 58 Q 14 54 12 42', 'M 96 58 Q 106 54 108 42', 44, 76)}
      <circle cx="12" cy="42" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
      <circle cx="108" cy="42" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
      {/* Left pair */}
      <path
        d="M 35 28 C 25 34, 21 44, 22 58 C 22 68, 28 74, 36 74 C 42 74, 46 69, 46 63 C 46 57, 42 53, 37 53 C 34 53, 32 54, 31 56 C 31 46, 35 38, 42 33 Z"
        fill={`url(#g-qt-${uid})`}
        stroke="#831843"
        strokeWidth="1.4"
      />
      <path
        d="M 55 28 C 45 34, 41 44, 42 58 C 42 68, 48 74, 56 74 C 62 74, 66 69, 66 63 C 66 57, 62 53, 57 53 C 54 53, 52 54, 51 56 C 51 46, 55 38, 62 33 Z"
        fill={`url(#g-qt-${uid})`}
        stroke="#831843"
        strokeWidth="1.4"
      />
      {/* Right pair */}
      <path
        d="M 76 74 C 86 68, 90 58, 89 44 C 89 34, 83 28, 75 28 C 69 28, 65 33, 65 39 C 65 45, 69 49, 74 49 C 77 49, 79 48, 80 46 C 80 56, 76 64, 69 69 Z"
        fill={`url(#g-qt-${uid})`}
        stroke="#831843"
        strokeWidth="1.4"
      />
      <path
        d="M 96 74 C 106 68, 110 58, 109 44 C 109 34, 103 28, 95 28 C 89 28, 85 33, 85 39 C 85 45, 89 49, 94 49 C 97 49, 99 48, 100 46 C 100 56, 96 64, 89 69 Z"
        fill={`url(#g-qt-${uid})`}
        stroke="#831843"
        strokeWidth="1.4"
      />
      {renderEyes(44, 78, 52, 0.78)}
    </svg>
  );
};
