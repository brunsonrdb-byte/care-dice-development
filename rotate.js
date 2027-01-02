// Landscape layout and the screen rotation lock.
// Phones do not let a web page lock rotation, so a locked game is counter-turned with CSS instead.
const screenRotation = (() => {
  const KEY = 'care-dice-rotation';
  const MODES = ['auto', 'portrait', 'landscape'];
  const touch = matchMedia('(pointer:coarse)').matches;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  let mode = MODES.includes(saved) ? saved : 'auto';
  let turn = 0;

  function apply() {
    const type = touch && screen.orientation?.type;
    const held = type ? type.split('-')[0] : innerWidth > innerHeight ? 'landscape' : 'portrait';
    const shown = mode === 'auto' ? held : mode;
    const angle = window.orientation ?? screen.orientation?.angle;
    // A mouse-driven screen only changes layout; turning it sideways would be useless.
    turn = !touch || shown === held ? 0 : shown === 'landscape' || angle === -90 || angle === 270 ? 90 : -90;
    const body = document.body;
    body.classList.toggle('wide', shown === 'landscape');
    body.classList.toggle('turned', turn !== 0);
    body.classList.toggle('turn-cw', turn === 90);
    body.classList.toggle('turn-ccw', turn === -90);
    body.style.setProperty('--app-w', turn ? `${innerHeight}px` : '100%');
    if (turn) body.style.setProperty('--app-h', `${innerWidth}px`);
    else body.style.removeProperty('--app-h');
  }

  function set(next) {
    if (!MODES.includes(next)) return;
    mode = next;
    try { localStorage.setItem(KEY, mode); } catch {}
    apply();
    // Lets screens that measure themselves (baby mode) settle into the new shape.
    window.dispatchEvent(new Event('resize'));
  }

  // Converts a touch position on the glass into coordinates inside the (possibly turned) game.
  function local(x, y) {
    if (turn === 90) return { x: y, y: innerWidth - x };
    if (turn === -90) return { x: innerHeight - y, y: x };
    return { x, y };
  }

  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
  screen.orientation?.addEventListener?.('change', apply);
  apply();

  return { set, local, get mode() { return mode; } };
})();
