// Realistic shaded gradient SVG icons for UI controls, modals, and touch pad

export const ICONS = {
  touch: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gTouch" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs>
    <rect x="6" y="2" width="12" height="20" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.6"/>
    <rect x="7.8" y="4.5" width="8.4" height="13.5" rx="1" fill="url(#gTouch)"/>
    <circle cx="12" cy="19.8" r="1" fill="#cbd5e1"/>
  </svg>`,

  pause: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs>
    <rect x="6" y="4" width="4.5" height="16" rx="1.5" fill="url(#gGold)"/>
    <rect x="13.5" y="4" width="4.5" height="16" rx="1.5" fill="url(#gGold)"/>
  </svg>`,

  musicOn: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gMusic" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f97316"/></linearGradient></defs>
    <path d="M9 17.5V6.2l10-2.2v11.3" stroke="url(#gMusic)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="6.5" cy="17.8" r="3" fill="url(#gMusic)"/>
    <circle cx="16.5" cy="15.5" r="3" fill="url(#gMusic)"/>
  </svg>`,

  musicOff: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <path d="M9 17.5V6.2l10-2.2v11.3" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="6.5" cy="17.8" r="3" fill="#64748b"/>
    <circle cx="16.5" cy="15.5" r="3" fill="#64748b"/>
    <line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,

  sfxOn: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gSfx" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4ade80"/><stop offset="100%" stop-color="#0ea5e9"/></linearGradient></defs>
    <path d="M11 5L6 9H3v6h3l5 4V5z" fill="url(#gSfx)" stroke="#e2e8f0" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M15.5 8.5a5 5 0 010 7" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
    <path d="M18.5 6a8.5 8.5 0 010 12" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  sfxOff: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <path d="M11 5L6 9H3v6h3l5 4V5z" fill="#475569" stroke="#94a3b8" stroke-width="1.2" stroke-linejoin="round"/>
    <line x1="16" y1="9" x2="21" y2="15" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="21" y1="9" x2="16" y2="15" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  gamepad: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gPad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs>
    <path d="M6.5 7h11a4.5 4.5 0 014.4 5.4l-.8 4.2a2.6 2.6 0 01-4.6 1.1L14.5 15h-5l-2 2.7a2.6 2.6 0 01-4.6-1.1l-.8-4.2A4.5 4.5 0 016.5 7z" fill="url(#gPad)" stroke="#cbd5e1" stroke-width="1.4"/>
    <path d="M8 10v3M6.5 11.5h3" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="16" cy="10.5" r="1" fill="#38bdf8"/>
    <circle cx="17.8" cy="12" r="1" fill="#facc15"/>
    <circle cx="14.2" cy="12" r="1" fill="#4ade80"/>
    <circle cx="16" cy="13.5" r="1" fill="#f43f5e"/>
  </svg>`,

  home: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gHome" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient></defs>
    <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1v-9.5z" fill="url(#gHome)" stroke="#e2e8f0" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`,

  play: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <path d="M7 4.5v15l12-7.5-12-7.5z" fill="#111827" stroke="#111827" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`,

  trophy: `<svg class="trophy-icon" viewBox="0 0 64 64" fill="none">
    <defs>
      <linearGradient id="gTrophy" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="50%" stop-color="#facc15"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
    </defs>
    <path d="M18 10h28v16c0 9-6.2 16-14 16s-14-7-14-16V10z" fill="url(#gTrophy)" stroke="#fde047" stroke-width="2"/>
    <path d="M18 14h-7c0 9 3.5 14 8 15M46 14h7c0 9-3.5 14-8 15" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="28" y="42" width="8" height="9" fill="#d97706"/>
    <rect x="20" y="51" width="24" height="6" rx="2" fill="url(#gTrophy)"/>
  </svg>`,

  news: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="18" height="16" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.4"/>
    <rect x="6" y="7" width="7" height="5" rx="1" fill="#ef4444"/>
    <line x1="15" y1="8" x2="18.5" y2="8" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="15" y1="11.5" x2="18.5" y2="11.5" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="6" y1="15" x2="18.5" y2="15" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="6" y1="17.8" x2="14" y2="17.8" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,

  shield: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gShield" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs>
    <path d="M12 2.5l8 3.2v5.8c0 5.1-3.4 9.2-8 10.5-4.6-1.3-8-5.4-8-10.5V5.7l8-3.2z" fill="url(#gShield)" stroke="#e0f2fe" stroke-width="1.5"/>
  </svg>`,

  arrowLeft: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowRight: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowUp: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none"><path d="M5 15l7-7 7 7" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

  coin: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gCoin" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#facc15"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>
    <circle cx="12" cy="12" r="9.5" fill="url(#gCoin)" stroke="#fde047" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="6.5" stroke="#92400e" stroke-width="1.2" opacity="0.55"/>
    <path d="M12 7.5v9M14.2 9.5c0-.9-1-1.5-2.2-1.5s-2.2.6-2.2 1.5 1 1.4 2.2 1.6 2.2.7 2.2 1.7-1 1.6-2.2 1.6-2.2-.7-2.2-1.6" stroke="#78350f" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,

  bolt: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <defs><linearGradient id="gBolt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f97316"/></linearGradient></defs>
    <path d="M13 2L4.5 13.5h6L9.5 22l10-12h-6L13 2z" fill="url(#gBolt)" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`,

  sun: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="4.5" fill="#facc15" stroke="#fde047" stroke-width="1.4"/>
    <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" stroke="#fde047" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  moon: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <path d="M20.2 14.5A8.5 8.5 0 019.5 3.8a8.5 8.5 0 1010.7 10.7z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  night: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none">
    <path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M18 4l.6 1.4L20 6l-1.4.6L18 8l-.6-1.4L16 6l1.4-.6L18 4z" fill="#fde047"/>
  </svg>`
};

export function setBtnContent(el, iconKey, text) {
  if (!el) return;
  el.innerHTML = `${ICONS[iconKey] || ''}<span>${text}</span>`;
}
