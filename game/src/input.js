// Keyboard and mouse, folded into one intent object per frame: aim with the mouse or
// A/D and the arrows, hold Space or the mouse button to charge a cast and to reel,
// Enter confirms, L opens the catch log, B the shop, 1/2/3 buy, Esc closes, M mutes.
export const ACTION_NONE = 0;

export function createInput(canvas, viewW, viewH) {
  const keys = new Set();
  const pressed = new Set();
  let mouseDown = false;
  let mousePressed = false;
  let mouseReleased = false;
  let mouseX = viewW * 0.6;
  let buyPressed = null;

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * viewW,
      y: ((event.clientY - rect.top) / rect.height) * viewH,
    };
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) event.preventDefault();
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
    if (code === 'Digit1') buyPressed = 0;
    if (code === 'Digit2') buyPressed = 1;
    if (code === 'Digit3') buyPressed = 2;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  canvas.addEventListener('pointermove', (event) => {
    mouseX = toView(event).x;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseX = toView(event).x;
    mouseDown = true;
    mousePressed = true;
  });
  window.addEventListener('pointerup', () => {
    if (mouseDown) mouseReleased = true;
    mouseDown = false;
  });

  function take(code) {
    if (pressed.has(code)) {
      pressed.delete(code);
      return true;
    }
    return false;
  }

  /** Read (and clear) this frame's intent. */
  function read() {
    const spacePressed = take('Space');
    const intent = {
      moveAim: (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0),
      aimAt: mouseX,
      pressCast: spacePressed || mousePressed,
      releaseCast: mouseReleased || (!keys.has('Space') && spaceWasHeld),
      reelHeld: keys.has('Space') || mouseDown,
      confirm: take('Enter') || take('NumpadEnter'),
      toggleShop: take('KeyB'),
      toggleLog: take('KeyL'),
      closePanels: take('Escape'),
      toggleMute: take('KeyM'),
      buy: buyPressed,
      clickAt: mousePressed ? mouseX : null,
    };
    spaceWasHeld = keys.has('Space');
    pressed.clear();
    mousePressed = false;
    mouseReleased = false;
    buyPressed = null;
    return intent;
  }

  let spaceWasHeld = false;
  return { read };
}
