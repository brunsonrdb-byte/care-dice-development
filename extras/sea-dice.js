// The two underwater custom dice, kept with the other retired habitat dice.
const dieSvg = body => () => `<svg class="die-art" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const SEA_DICE = {
  sea_coral_cove: {
    name: 'Pearl Shell', color: '#d95f86', motion: 'bubble', shape: 'shell',
    art: dieSvg('<path d="M34 94L28 80Q-2 62 6 32Q18 30 24 18Q38 22 50 6Q62 22 76 18Q82 30 94 32Q102 62 72 80L66 94Z" fill="#ffc0d0" stroke="#5a3d4a" stroke-width="3"/><path d="M38 86L12 38M46 86L28 24M50 84V12M54 86L72 24M62 86L88 38" fill="none" stroke="#e0809a" stroke-width="2"/>')
  },
  sea_kelp_deep: {
    name: 'Sea Urchin', color: '#6a4fa8', motion: 'bubble', shape: 'bubble',
    art: dieSvg(`${Array.from({ length: 16 }, (_, i) => `<path d="M50 50L50 2" stroke="#4a3578" stroke-width="5" stroke-linecap="round" transform="rotate(${i * 22.5} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="34" fill="#8a6ac0" stroke="#3b2a5a" stroke-width="3"/><circle cx="36" cy="34" r="5" fill="#fff" opacity=".6"/>`)
  }
};
