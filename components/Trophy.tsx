import React from 'react';

const Trophy: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`trophy ${className}`.trim()}
    viewBox="0 0 360 420"
    role="img"
    aria-label="Trofeo de Los Tribilines"
  >
    <defs>
      <linearGradient id="tb-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F7D98A" />
        <stop offset="0.38" stopColor="#D7A24A" />
        <stop offset="0.72" stopColor="#A8752D" />
        <stop offset="1" stopColor="#E9BE6A" />
      </linearGradient>
      <linearGradient id="tb-gold-light" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FBE7B0" />
        <stop offset="0.55" stopColor="#D7A24A" />
        <stop offset="1" stopColor="#8C5C22" />
      </linearGradient>
      <linearGradient id="tb-gold-dark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8C5C22" />
        <stop offset="0.5" stopColor="#C18C3C" />
        <stop offset="1" stopColor="#6F4618" />
      </linearGradient>
    </defs>

    <ellipse cx="180" cy="402" rx="94" ry="11" fill="rgba(0,0,0,0.38)" />

    {/* manijas */}
    <g fill="none" stroke="url(#tb-gold)" strokeWidth="11" strokeLinecap="round">
      <path d="M99 82 C50 76 36 132 72 171 C88 188 110 194 128 192" />
      <path d="M261 82 C310 76 324 132 288 171 C272 188 250 194 232 192" />
    </g>

    {/* copa */}
    <path
      d="M93 58 H267 V80 C267 139 244 196 211 226 L197 238 H163 L149 226 C116 196 93 139 93 80 Z"
      fill="url(#tb-gold)"
    />
    <path d="M108 100 C110 144 128 187 155 211" fill="none" stroke="#FBE7B0" strokeWidth="5" opacity="0.55" strokeLinecap="round" />

    {/* borde */}
    <rect x="84" y="47" width="192" height="24" rx="12" fill="url(#tb-gold-light)" stroke="#8C5C22" strokeWidth="2" />

    {/* estrella */}
    <path
      d="M180 113 L190 139 L218 141 L196 158 L203 185 L180 170 L157 185 L164 158 L142 141 L170 139 Z"
      fill="#FBE7B0"
      opacity="0.92"
    />

    {/* tallo y base */}
    <path d="M164 237 H196 L202 297 H158 Z" fill="url(#tb-gold-dark)" />
    <path d="M142 289 H218 L244 357 H116 Z" fill="url(#tb-gold)" />
    <rect x="106" y="357" width="148" height="24" rx="5" fill="url(#tb-gold-dark)" stroke="#6F4618" strokeWidth="1.5" />
    <rect x="127" y="368" width="106" height="39" rx="5" fill="none" stroke="url(#tb-gold-light)" strokeWidth="2" />
    <path d="M152 387 H208" stroke="url(#tb-gold-light)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M165 396 H195" stroke="url(#tb-gold-light)" strokeWidth="2.5" strokeLinecap="round" />

    {/* destellos */}
    <g fill="#FBE7B0" className="trophy__sparkles">
      <path d="M70 46 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" />
      <path d="M296 118 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" opacity="0.8" />
      <path d="M286 44 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" opacity="0.65" />
    </g>
  </svg>
);

export default Trophy;
