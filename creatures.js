/* ==========================================================================
   MODULAR SKIN / VISUAL REGISTRY
   Swap creature/station graphics here later (e.g., robots -> cats/animals)
   without altering GameRules, SaveStore, or combat/care state machines.
   ========================================================================== */
const SKIN_PACKS = {
  robots: {
    id: 'robots',
    stations: {
      charge:    { icon: '⚡', label: 'DOCK' },
      oil:       { icon: '🛢', label: 'OIL' },
      shower:    { icon: '🚿', label: 'WASH' },
      workbench: { icon: '🔧', label: 'BENCH' }
    },
    roster: [
      { id:'beep',   name:'BEEP-01', role:'Scout',    accent:'#38bdf8', belly:'#0ea5e9', ear:'round' },
      { id:'voltix', name:'VOLTIX',  role:'Spark',    accent:'#facc15', belly:'#eab308', ear:'coil'  },
      { id:'mira',   name:'MIRA-7',  role:'Medic',    accent:'#34d399', belly:'#10b981', ear:'halo'  },
      { id:'crabby', name:'CRABBY',  role:'Brawler',  accent:'#fb7185', belly:'#e11d48', ear:'claw'  },
      { id:'punk',   name:'PUNK-X',  role:'Raider',   accent:'#c084fc', belly:'#9333ea', ear:'crest' },
      { id:'lux',    name:'LUX-9',   role:'Sentinel', accent:'#fb923c', belly:'#ea580c', ear:'visor' }
    ]
  }
};
const ACTIVE_SKIN = SKIN_PACKS.robots;
const ROBOTS = ACTIVE_SKIN.roster;
const WHEEL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function renderCreatureSvg(bot, ko = false, mood = 'normal') {
  const ears = {
    round: `<circle cx="23" cy="34" r="7" fill="${bot.accent}"/><circle cx="77" cy="34" r="7" fill="${bot.accent}"/>`,
    coil:  `<rect x="17" y="20" width="8" height="22" rx="4" fill="${bot.accent}"/><rect x="75" y="20" width="8" height="22" rx="4" fill="${bot.accent}"/>`,
    halo:  `<ellipse cx="50" cy="11" rx="22" ry="5" fill="none" stroke="${bot.accent}" stroke-width="3"/>`,
    claw:  `<path d="M18 36 L10 26 L18 22 Z" fill="${bot.accent}"/><path d="M82 36 L90 26 L82 22 Z" fill="${bot.accent}"/>`,
    crest: `<polygon points="50,6 40,22 60,22" fill="${bot.accent}"/>`,
    visor: `<rect x="28" y="16" width="44" height="6" rx="3" fill="${bot.accent}"/>`
  }[bot.ear] || '';
  return `
    <svg class="bot-svg ${ko ? 'ko' : ''} ${mood === 'loyal' ? 'loyal' : mood === 'slow' ? 'slow' : ''}" viewBox="0 0 100 100" aria-label="${esc(bot.name)}">
      ${ears}
      <rect x="25" y="20" width="50" height="36" rx="14" fill="#1e293b" stroke="${bot.accent}" stroke-width="3"/>
      <circle cx="40" cy="38" r="6" fill="#000"/><circle cx="60" cy="38" r="6" fill="#000"/>
      <circle cx="41" cy="37" r="2.4" fill="#fff"/><circle cx="61" cy="37" r="2.4" fill="#fff"/>
      <rect x="30" y="60" width="40" height="28" rx="11" fill="#0f172a" stroke="${bot.belly}" stroke-width="3"/>
      <circle cx="50" cy="74" r="7" fill="${bot.belly}" opacity=".88"/>
    </svg>`;
}
const robotSvg = renderCreatureSvg;
