// Shared drawing helpers plus the sea and plant creatures.
const draftArt = (() => {
  const line = c => `stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
  const eye = (x, y, iris = '#e9a23c', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="eye"><ellipse rx="5.6" ry="6.8" fill="#fffaf2"/><ellipse cy=".4" rx="4.7" ry="6.1" fill="${iris}"/><ellipse cy=".6" rx="2.9" ry="4.1" fill="#1c1410"/><circle cx="1.7" cy="-2.4" r="1.9" fill="#fff"/><circle cx="-1.5" cy="2.6" r=".9" fill="#fff"/><path d="M-6.4 -1.4 Q-1 -8.6 6.4 -2.6" fill="none" stroke="#2a1b14" stroke-width="2" stroke-linecap="round"/></g></g>`;
  const blush = (x1, x2, y) => [x1, x2].map(x => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.2" fill="#ff8f86" opacity=".55"/>`).join('');
  const smile = (x, y, c) => `<path d="M${x - 5} ${y} Q${x - 2.5} ${y + 3.5} ${x} ${y} Q${x + 2.5} ${y + 3.5} ${x + 5} ${y}" fill="none" ${line(c)}/>`;
  const face = (x, y, gap, iris, c, s) => `${eye(x - gap, y, iris, s)}${eye(x + gap, y, iris, s)}${blush(x - gap - 6, x + gap + 6, y + 9)}${smile(x, y + 9, c)}`;
  const leaf = (x, y, angle, fill, c, s = 1) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><path d="M0 0 C-10 -6 -11 -20 0 -28 C11 -20 10 -6 0 0Z" fill="${fill}" ${line(c)}/><path d="M0 -3 V-22" fill="none" ${line(c)} opacity=".55"/></g>`;
  const blossom = (x, y, fill, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-4" rx="3.4" ry="4.4" transform="rotate(${a})" fill="${fill}" stroke="${c}" stroke-width="1"/>`).join('')}<circle r="2.4" fill="#ffd86b"/></g>`;
  const bubbles = '<g fill="none" stroke="#a9dcf0" stroke-width="1.3"><circle cx="12" cy="24" r="4"/><circle cx="18" cy="12" r="2.4"/><circle cx="89" cy="30" r="3"/></g>';

  return {
    kit: { line, eye, blush, smile, leaf, blossom },

    beluga: () => { const c = '#6f8aa6'; return `${bubbles}
      <path d="M62 78 C72 86 78 88 82 82 C86 74 96 76 95 84 C94 89 88 88 85 90 C89 94 86 99 79 96 C68 97 54 92 48 84Z" fill="#e3eef8" ${line(c)}/>
      <path d="M18 52 C16 26 34 12 52 13 C72 14 84 30 82 52 C82 68 74 84 58 88 C38 92 20 76 18 52Z" fill="#f4f9ff" ${line(c)}/>
      <path d="M30 70 C38 84 62 84 72 68 C68 82 58 88 48 88 C40 87 33 80 30 70Z" fill="#d6e6f4"/>
      <ellipse cx="44" cy="25" rx="13" ry="6" fill="#fff"/>
      <path d="M22 66 C10 68 5 78 8 84 C18 84 26 78 29 74Z M76 64 C88 66 94 74 92 80 C83 81 75 76 70 72Z" fill="#e3eef8" ${line(c)}/>
      ${face(50, 48, 17, '#3f79a8', c)}`; },

    lionfish: () => { const c = '#8a2f2a';
      const ribbon = (d, w = 6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w + 2.4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff0dc" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e2603f" stroke-width="${w}" stroke-dasharray="6 7"/>`;
      const veil = (d, fill) => `<path d="${d}" fill="${fill}" fill-opacity=".9" ${line(c)}/>`;
      return `${bubbles}
      ${['M30 44 C18 30 18 16 6 8', 'M37 39 C30 24 36 10 28 3', 'M46 37 C46 22 56 14 52 3', 'M55 39 C60 24 74 18 74 6', 'M63 44 C72 30 88 30 94 18', 'M68 52 C80 42 90 48 98 38'].map(d => ribbon(d, 4.5)).join('')}
      ${veil('M68 58 C80 52 86 38 98 48 C90 52 92 60 98 66 C90 66 90 74 97 82 C86 80 84 90 88 96 C76 90 70 80 66 70Z', '#f7a072')}
      <path d="M70 62 Q84 56 92 50 M72 66 Q84 66 92 66 M70 70 Q80 78 91 80" fill="none" stroke="#fff0dc" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="47" cy="59" rx="27" ry="23" fill="#f7a072" ${line(c)}/>
      <path d="M33 39 Q27 60 35 78 M62 41 Q72 58 64 77" fill="none" stroke="#b9432f" stroke-width="4" stroke-linecap="round"/>
      ${veil('M27 63 C12 54 2 60 3 70 C8 68 10 72 6 78 C13 76 16 80 13 88 C21 83 25 86 26 94 C30 86 36 86 40 91 C41 82 38 70 27 63Z', '#fff0dc')}
      ${veil('M63 72 C70 66 82 72 80 82 C76 80 74 84 76 90 C70 87 66 90 66 96 C61 90 55 92 50 95 C52 86 55 78 63 72Z', '#fff0dc')}
      <path d="M28 68 L9 69 M29 71 L14 82 M31 74 L26 89 M63 76 L75 81 M61 78 L66 91" fill="none" stroke="#e2603f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 3"/>
      ${face(45, 54, 12, '#d9822b', c)}`; },

    pudgy_octopus: () => { const c = '#9c3d55'; const arm = d => `<path d="${d}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f08ca0" stroke-width="8" stroke-linecap="round"/>`; return `${bubbles}
      ${['M28 60 C14 62 8 70 12 76', 'M33 66 C20 74 18 86 27 88', 'M41 70 C34 82 34 92 43 92', 'M47 70 C46 82 48 90 54 88', 'M53 70 C56 82 60 94 68 90', 'M59 70 C66 78 66 88 74 88', 'M67 66 C78 72 82 84 89 80', 'M72 60 C86 60 92 66 89 72'].map(arm).join('')}
      <path d="M20 48 C19 22 34 10 50 10 C68 10 82 24 80 48 C79 66 68 74 50 74 C32 74 21 66 20 48Z" fill="#f59bac" ${line(c)}/>
      <ellipse cx="39" cy="21" rx="10" ry="5" fill="#ffd0d8"/><circle cx="66" cy="23" r="3" fill="#ffd0d8"/>
      ${face(50, 46, 15, '#8a4fb0', c)}`; },

    derp_axolotl: () => { const c = '#a8486a'; const gill = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 C-5 -8 -4 -17 0 -21 C4 -17 5 -8 0 0Z" fill="#f2658c" ${line(c)}/></g>`; return `
      <path d="M62 78 C78 82 92 74 90 60 C98 72 94 92 74 94 C66 94 58 90 54 86Z" fill="#f8b9cb" ${line(c)}/>
      <ellipse cx="50" cy="80" rx="20" ry="15" fill="#fbcad8" ${line(c)}/>
      <ellipse cx="34" cy="92" rx="8" ry="5" fill="#fbcad8" ${line(c)}/><ellipse cx="64" cy="92" rx="8" ry="5" fill="#fbcad8" ${line(c)}/>
      ${gill(24, 34, -60)}${gill(21, 46, -90)}${gill(24, 58, -118)}${gill(76, 34, 60)}${gill(79, 46, 90)}${gill(76, 58, 118)}
      <path d="M18 48 C18 28 32 22 50 22 C68 22 82 28 82 48 C82 66 68 72 50 72 C32 72 18 66 18 48Z" fill="#fbcad8" ${line(c)}/>
      ${face(50, 46, 17, '#8a4a6c', c)}`; },

    noodle_jelly: () => { const c = '#3a86a8'; return `${bubbles}
      ${['M30 54 C22 66 38 74 28 92', 'M41 56 C36 70 48 78 40 96', 'M59 56 C64 70 52 78 60 96', 'M70 54 C78 66 62 74 72 92'].map(d => `<path d="${d}" fill="none" stroke="#7fd3ea" stroke-width="5" stroke-linecap="round"/>`).join('')}
      <path d="M16 50 C14 22 32 10 50 10 C68 10 86 22 84 50 Q78 62 70 54 Q62 64 55 55 Q50 63 45 55 Q38 64 30 54 Q22 62 16 50Z" fill="#c4f0fb" ${line(c)}/>
      <ellipse cx="38" cy="22" rx="11" ry="5" fill="#fff" opacity=".85"/>
      ${face(50, 35, 15, '#2f86c4', c)}`; },

    tiny_puffer: () => { const c = '#9a6a1e'; const spikes = Array.from({ length: 14 }, (_, i) => `<path d="M44.5 21 L50 10 L55.5 21Z" transform="rotate(${i * 360 / 14} 50 52)" fill="#f2b84b" ${line(c)}/>`).join(''); return `${bubbles}${spikes}
      <circle cx="50" cy="52" r="33" fill="#ffd766" ${line(c)}/>
      <path d="M22 66 C34 80 66 80 78 66 C72 80 62 85 50 85 C38 85 28 80 22 66Z" fill="#fff6d8"/>
      <path d="M18 56 C6 52 4 66 10 70 C16 70 20 66 22 62Z M82 56 C94 52 96 66 90 70 C84 70 80 66 78 62Z" fill="#ffbf5e" ${line(c)}/>
      ${face(50, 47, 15, '#c9731f', c)}`; },

    hermit_mug: () => { const c = '#8a3b2a'; const cup = '#4f76a8';
      const leg = d => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ef7f5f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `${bubbles}
      <path d="M4 94 Q50 88 96 94" fill="none" stroke="#e8cf98" stroke-width="5" stroke-linecap="round"/>
      <g transform="translate(-7 15) rotate(24 66 40)">
        <path d="M86 24 C100 22 102 48 84 48" fill="none" stroke="${cup}" stroke-width="7" stroke-linecap="round"/>
        <path d="M44 14 H88 C90 44 82 62 66 62 C50 62 42 44 44 14Z" fill="#bcd8f5" ${line(cup)}/>
        <ellipse cx="66" cy="14" rx="22" ry="5.5" fill="#e4f1ff" ${line(cup)}/>
        ${blossom(68, 36, '#ffd5e3', '#b0597c')}
      </g>
      ${leg('M28 74 L12 78 L8 90')}${leg('M34 82 L24 86 L22 93')}${leg('M64 78 L80 80 L86 91')}${leg('M58 84 L68 88 L70 93')}
      <path d="M38 48 C34 38 32 34 28 30 M54 48 C56 38 60 34 64 31" fill="none" ${line(c)}/>
      <circle cx="28" cy="29" r="3" fill="#f4937a" ${line(c)}/><circle cx="64" cy="30" r="3" fill="#f4937a" ${line(c)}/>
      <ellipse cx="46" cy="66" rx="24" ry="20" fill="#ef7f5f" ${line(c)}/>
      <path d="M26 70 C10 76 2 66 4 56 L13 62 L14 50 C25 50 30 60 28 68Z M65 74 C76 82 88 76 88 66 L81 70 L78 61 C68 62 64 68 65 74Z" fill="#f4937a" ${line(c)}/>
      ${face(46, 62, 10, '#a4502c', c)}`; },

    sprout_buddy: () => { const c = '#3f6b2f'; return `
      <path d="M50 78 C47 70 53 66 50 58" fill="none" ${line(c)} stroke-width="5"/>
      ${leaf(50, 74, -78, '#6fbf57', c, 1.15)}${leaf(50, 74, 78, '#6fbf57', c, 1.15)}
      ${leaf(46, 62, -52, '#8fd06a', c, .9)}${leaf(54, 62, 52, '#8fd06a', c, .9)}
      <path d="M50 8 C58 18 78 24 76 44 C74 58 63 64 50 64 C37 64 26 58 24 44 C22 24 42 18 50 8Z" fill="#b6e583" ${line(c)}/>
      <path d="M50 12 V28 M50 20 L43 26 M50 20 L57 26" fill="none" ${line(c)} opacity=".5"/>
      <path d="M50 9 C50 2 58 0 61 4 C63 8 57 10 56 6" fill="none" ${line(c)}/>
      <path d="M31 80 H69 L64 95 Q50 98 36 95Z" fill="#d97b4f" ${line('#8a4527')}/><rect x="27" y="74" width="46" height="8" rx="4" fill="#e8915f" ${line('#8a4527')}/>
      ${face(50, 40, 12, '#5f8a2e', c)}`; },

    shy_shroom: () => { const c = '#7a3030'; return `
      <path d="M30 52 C28 70 24 92 50 93 C76 92 72 70 70 52Z" fill="#fff1d6" ${line('#8a6a48')}/>
      <path d="M8 52 C8 26 28 10 50 10 C72 10 92 26 92 52 C92 60 74 60 50 58 C26 60 8 60 8 52Z" fill="#e4574f" ${line(c)}/>
      <g fill="#fff6ea"><ellipse cx="30" cy="30" rx="8" ry="6"/><ellipse cx="59" cy="21" rx="6" ry="4.5"/><ellipse cx="75" cy="40" rx="7" ry="5.5"/><circle cx="48" cy="44" r="4"/><circle cx="17" cy="48" r="3.5"/></g>
      ${face(50, 69, 10, '#8a5a34', '#8a6a48', .85)}`; },

    prickle_puff: () => { const c = '#2f6a45'; return `
      <path d="M28 62 C10 62 8 46 14 40 C22 36 25 44 24 50 L32 50Z M72 56 C90 56 92 38 86 32 C78 28 75 36 76 44 L68 44Z" fill="#78c483" ${line(c)}/>
      <path d="M26 42 C26 24 36 18 50 18 C64 18 74 24 74 42 V70 C74 84 64 88 50 88 C36 88 26 84 26 70Z" fill="#8bd392" ${line(c)}/>
      <path d="M36 27 V33 M64 27 V33 M31 66 l4 3 M69 66 l-4 3 M50 74 V80 M17 47 l3 3 M83 39 l-3 3" fill="none" stroke="#eafbe4" stroke-width="2" stroke-linecap="round"/>
      ${blossom(50, 17, '#ff9fc0', '#a8466a')}
      <path d="M32 84 H68 L64 96 H36Z" fill="#d97b4f" ${line('#8a4527')}/>
      ${face(50, 50, 12, '#3d7d55', c)}`; },

    bonsai_spirit: () => { const c = '#5b3a24'; return `
      <path d="M38 92 C42 80 40 70 34 60 C30 52 20 52 18 46 M38 92 H66 C60 80 60 68 68 58 C72 52 80 52 84 46" fill="none" ${line(c)}/>
      <path d="M36 93 C42 80 40 68 32 56 L20 46 L36 50 L40 34 H60 L66 50 L84 44 L70 58 C62 68 60 82 66 93 C56 89 46 89 36 93Z" fill="#a87248" ${line(c)}/>
      <g fill="#f7b6cd" ${line('#b0597c')}><circle cx="24" cy="36" r="14"/><circle cx="76" cy="34" r="14"/><circle cx="38" cy="22" r="15"/><circle cx="63" cy="21" r="15"/><circle cx="50" cy="32" r="14"/></g>
      ${blossom(27, 31, '#ffd5e3', '#b0597c')}${blossom(52, 17, '#ffd5e3', '#b0597c')}${blossom(74, 33, '#ffd5e3', '#b0597c')}
      <path d="M83 45 V57" fill="none" ${line(c)}/><rect x="77" y="57" width="12" height="14" rx="5" fill="#ffd86b" ${line('#a34a2a')}/>
      ${face(50, 60, 8, '#7a8a2e', c, .75)}`; },

    flytrap_bitey: () => { const c = '#2f5f2a'; return `
      ${leaf(40, 78, -68, '#6fbf57', c, 1.1)}${leaf(60, 78, 68, '#6fbf57', c, 1.1)}
      <path d="M50 78 C46 68 52 62 50 56" fill="none" ${line(c)} stroke-width="5"/>
      <path d="M16 38 C20 64 80 64 84 38Z" fill="#8fd06a" ${line(c)}/>
      <path d="M20 39 C28 54 72 54 80 39Z" fill="#e4577a"/>
      <path d="M21 39 l5 7 4 -6 5 8 5 -7 5 8 5 -8 5 8 5 -8 5 7 4 -8 5 6 5 -7" fill="#fff6ea" stroke="${c}" stroke-width="1" stroke-linejoin="round"/>
      <path d="M16 36 C16 12 34 8 50 8 C66 8 84 12 84 36Z" fill="#a5dd78" ${line(c)}/>
      <path d="M19 35 l2 7 5 -6 M81 35 l-2 7 -5 -6" fill="#fff6ea" stroke="${c}" stroke-width="1"/>
      ${eye(37, 23, '#b0457a')}${eye(63, 23, '#b0457a')}${blush(27, 73, 31)}
      <path d="M32 76 H68 L63 95 Q50 98 37 95Z" fill="#d97b4f" ${line('#8a4527')}/>`; }
  };
})();
