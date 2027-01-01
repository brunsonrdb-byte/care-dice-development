/* ==========================================================================
   MODULAR SKIN / VISUAL REGISTRY
   Swap creature/station graphics here later (e.g., robots -> cats/animals)
   without altering GameRules, SaveStore, or combat/care state machines.
   ========================================================================== */
const SKIN_PACKS = {
  robots: {
    id: 'robots',
    label: 'SCI-FI',
    play: { icon:'🎾', action:'TRAIN TOGETHER' },
    stations: {
      charge:    { icon: '⚡', label: 'DOCK' },
      oil:       { icon: '🛢', label: 'OIL' },
      shower:    { icon: '🚿', label: 'WASH' },
      workbench: { icon: '🔧', label: 'BENCH' }
    },
    roster: [
      { id:'beep',   name:'BEEP-01', role:'Scout',    accent:'#38bdf8', belly:'#0ea5e9', ear:'round', pack:'robots', kind:'robot' },
      { id:'voltix', name:'VOLTIX',  role:'Spark',    accent:'#facc15', belly:'#eab308', ear:'coil', pack:'robots', kind:'robot' },
      { id:'mira',   name:'MIRA-7',  role:'Medic',    accent:'#34d399', belly:'#10b981', ear:'halo', pack:'robots', kind:'robot' },
      { id:'crabby', name:'CRABBY',  role:'Brawler',  accent:'#fb7185', belly:'#e11d48', ear:'claw', pack:'robots', kind:'robot' },
      { id:'punk',   name:'PUNK-X',  role:'Raider',   accent:'#c084fc', belly:'#9333ea', ear:'crest', pack:'robots', kind:'robot' },
      { id:'lux',    name:'LUX-9',   role:'Sentinel', accent:'#fb923c', belly:'#ea580c', ear:'visor', pack:'robots', kind:'robot' }
    ]
  },
  nature: {
    id: 'nature',
    label: 'NATURE',
    play: { icon:'🌱', action:'GARDEN TOGETHER' },
    stations: {
      charge: { icon:'☀️', label:'SUN' }, oil:{ icon:'💧', label:'WATER' },
      shower:{ icon:'🌿', label:'WASH' }, workbench:{ icon:'🪴', label:'NURSE' }
    },
    roster: [
      { id:'sprig', name:'SPRIG', role:'Seedling', accent:'#86efac', belly:'#22c55e', ear:'leaf', pack:'nature', kind:'nature' },
      { id:'bloom', name:'BLOOM', role:'Healer', accent:'#f9a8d4', belly:'#ec4899', ear:'petal', pack:'nature', kind:'nature' },
      { id:'moss', name:'MOSS', role:'Guardian', accent:'#a3e635', belly:'#4d7c0f', ear:'moss', pack:'nature', kind:'nature' },
      { id:'cinderfox', name:'CINDER', role:'Wildfire', accent:'#fdba74', belly:'#ea580c', ear:'fox', pack:'nature', kind:'nature' },
      { id:'shell', name:'SHELL', role:'Tide', accent:'#67e8f9', belly:'#0891b2', ear:'shell', pack:'nature', kind:'nature' },
      { id:'thorn', name:'THORN', role:'Vines', accent:'#d9f99d', belly:'#65a30d', ear:'thorn', pack:'nature', kind:'nature' }
    ]
  },
  magic: {
    id: 'magic',
    label: 'MAGIC',
    play: { icon:'✨', action:'PRACTICE MAGIC' },
    stations: {
      charge:{ icon:'✨', label:'STAR' }, oil:{ icon:'🔮', label:'MANA' },
      shower:{ icon:'🫧', label:'WASH' }, workbench:{ icon:'🪄', label:'WAND' }
    },
    roster: [
      { id:'ember', name:'EMBER', role:'Flame Mage', accent:'#fb7185', belly:'#be123c', ear:'horn', pack:'magic', kind:'magic' },
      { id:'glimmer', name:'GLIMMER', role:'Charm', accent:'#f0abfc', belly:'#c026d3', ear:'wing', pack:'magic', kind:'magic' },
      { id:'rune', name:'RUNE', role:'Seer', accent:'#818cf8', belly:'#4338ca', ear:'rune', pack:'magic', kind:'magic' },
      { id:'luna', name:'LUNA', role:'Moon', accent:'#e2e8f0', belly:'#64748b', ear:'moon', pack:'magic', kind:'magic' },
      { id:'gale', name:'GALE', role:'Storm', accent:'#7dd3fc', belly:'#0369a1', ear:'wing', pack:'magic', kind:'magic' },
      { id:'starling', name:'STARLING', role:'Celestial', accent:'#fde68a', belly:'#d97706', ear:'star', pack:'magic', kind:'magic' }
    ]
  },
  alien: {
    id: 'alien',
    label: 'ALIEN',
    play: { icon:'🪐', action:'EXPLORE TOGETHER' },
    stations: {
      charge:{ icon:'☄️', label:'PLASMA' }, oil:{ icon:'🧪', label:'FLUID' },
      shower:{ icon:'🫧', label:'RINSE' }, workbench:{ icon:'🛸', label:'REPAIR' }
    },
    roster: [
      { id:'nyx', name:'NYX', role:'Void Scout', accent:'#c084fc', belly:'#581c87', ear:'antenna', pack:'alien', kind:'alien' },
      { id:'quasar', name:'QUASAR', role:'Pulse', accent:'#22d3ee', belly:'#0e7490', ear:'orb', pack:'alien', kind:'alien' },
      { id:'zorp', name:'ZORP', role:'Slime', accent:'#86efac', belly:'#16a34a', ear:'antenna', pack:'alien', kind:'alien' },
      { id:'nebula', name:'NEBULA', role:'Dreamer', accent:'#f0abfc', belly:'#9333ea', ear:'nebula', pack:'alien', kind:'alien' },
      { id:'krill', name:'KRILL', role:'Deep Space', accent:'#67e8f9', belly:'#155e75', ear:'fins', pack:'alien', kind:'alien' },
      { id:'echo', name:'ECHO', role:'Signal', accent:'#fb7185', belly:'#be123c', ear:'orb', pack:'alien', kind:'alien' }
    ]
  }
};
const ACTIVE_SKIN = SKIN_PACKS.robots;
const ROBOTS = Object.values(SKIN_PACKS).flatMap(pack => pack.roster);
const WHEEL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function renderCreatureSvg(bot, ko = false, mood = 'normal') {
  if (bot.kind === 'animal') return renderAnimalSvg(bot, ko, mood);
  const ears = {
    round: `<circle cx="23" cy="34" r="7" fill="${bot.accent}"/><circle cx="77" cy="34" r="7" fill="${bot.accent}"/>`,
    coil:  `<rect x="17" y="20" width="8" height="22" rx="4" fill="${bot.accent}"/><rect x="75" y="20" width="8" height="22" rx="4" fill="${bot.accent}"/>`,
    halo:  `<ellipse cx="50" cy="11" rx="22" ry="5" fill="none" stroke="${bot.accent}" stroke-width="3"/>`,
    claw:  `<path d="M18 36 L10 26 L18 22 Z" fill="${bot.accent}"/><path d="M82 36 L90 26 L82 22 Z" fill="${bot.accent}"/>`,
    crest: `<polygon points="50,6 40,22 60,22" fill="${bot.accent}"/>`,
    visor: `<rect x="28" y="16" width="44" height="6" rx="3" fill="${bot.accent}"/>`,
    leaf: `<path d="M24 22 Q12 10 27 8 Q39 12 24 22Z" fill="${bot.accent}"/><path d="M76 22 Q88 10 73 8 Q61 12 76 22Z" fill="${bot.accent}"/>`,
    petal: `<ellipse cx="50" cy="12" rx="8" ry="15" fill="${bot.accent}"/><ellipse cx="34" cy="16" rx="7" ry="12" fill="${bot.accent}" transform="rotate(-35 34 16)"/><ellipse cx="66" cy="16" rx="7" ry="12" fill="${bot.accent}" transform="rotate(35 66 16)"/>`,
    moss: `<circle cx="24" cy="18" r="9" fill="${bot.accent}"/><circle cx="76" cy="18" r="9" fill="${bot.accent}"/><circle cx="50" cy="10" r="7" fill="${bot.belly}"/>`,
    fox: `<polygon points="18,34 24,10 37,28" fill="${bot.accent}"/><polygon points="82,34 76,10 63,28" fill="${bot.accent}"/>`,
    shell: `<path d="M17 34 Q25 7 38 31Z" fill="${bot.accent}"/><path d="M83 34 Q75 7 62 31Z" fill="${bot.accent}"/>`,
    thorn: `<path d="M24 35 L12 16 L30 20Z" fill="${bot.accent}"/><path d="M76 35 L88 16 L70 20Z" fill="${bot.accent}"/>`,
    horn: `<path d="M28 25 Q10 12 20 5 Q34 9 35 24Z" fill="${bot.accent}"/><path d="M72 25 Q90 12 80 5 Q66 9 65 24Z" fill="${bot.accent}"/>`,
    wing: `<path d="M26 34 Q5 18 10 8 Q28 9 36 26Z" fill="${bot.accent}" opacity=".9"/><path d="M74 34 Q95 18 90 8 Q72 9 64 26Z" fill="${bot.accent}" opacity=".9"/>`,
    rune: `<polygon points="50,4 62,18 50,28 38,18" fill="none" stroke="${bot.accent}" stroke-width="3"/><text x="50" y="19" text-anchor="middle" font-size="9" fill="${bot.accent}">R</text>`,
    moon: `<path d="M50 4 A15 15 0 1 1 36 23 A12 12 0 0 0 50 4Z" fill="${bot.accent}"/>`,
    star: `<polygon points="50,3 54,12 64,13 56,20 58,30 50,25 42,30 44,20 36,13 46,12" fill="${bot.accent}"/>`,
    antenna: `<path d="M38 20 Q30 3 18 8" fill="none" stroke="${bot.accent}" stroke-width="3"/><circle cx="17" cy="7" r="4" fill="${bot.accent}"/><path d="M62 20 Q70 3 82 8" fill="none" stroke="${bot.accent}" stroke-width="3"/><circle cx="83" cy="7" r="4" fill="${bot.accent}"/>`,
    orb: `<circle cx="21" cy="18" r="8" fill="${bot.accent}"/><circle cx="79" cy="18" r="8" fill="${bot.accent}"/>`,
    nebula: `<ellipse cx="24" cy="20" rx="10" ry="5" fill="${bot.accent}" transform="rotate(-25 24 20)"/><ellipse cx="76" cy="20" rx="10" ry="5" fill="${bot.accent}" transform="rotate(25 76 20)"/>`,
    fins: `<path d="M20 34 L8 18 L30 22Z" fill="${bot.accent}"/><path d="M80 34 L92 18 L70 22Z" fill="${bot.accent}"/>`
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
