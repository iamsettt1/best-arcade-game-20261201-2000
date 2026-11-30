// Ember Harvest — input.
// Reads keyboard and mouse the same frame they fire, so thrust and the
// pulse answer instantly. No key is ever buffered a frame late: the game
// loop reads this state directly.

export function createInput(canvas, toLogical) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false },
    // Edge-triggered actions, consumed by the world once per press.
    pulseQueued: false,
    restartQueued: false,
    startQueued: false,
    muteQueued: false,

    isDown(code) {
      return this.keys.has(code);
    },
    // True while any thrust key is held.
    thrusting() {
      return (
        this.isDown('KeyW') || this.isDown('KeyA') || this.isDown('KeyS') ||
        this.isDown('KeyD') || this.isDown('ArrowUp') || this.isDown('ArrowDown') ||
        this.isDown('ArrowLeft') || this.isDown('ArrowRight')
      );
    },
    // -1..1 thrust vector from WASD / arrow keys, normalised.
    thrustVector() {
      let x = 0;
      let y = 0;
      if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
      if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
      if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
      if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
  };

  const trackMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    const logical = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    input.mouse.x = logical.x;
    input.mouse.y = logical.y;
    input.mouse.inside = true;
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') {
      input.pulseQueued = true;
      event.preventDefault();
    }
    if (event.code === 'KeyR' || event.code === 'Enter') input.restartQueued = true;
    if (event.code === 'Enter') input.startQueued = true;
    if (event.code === 'KeyM') input.muteQueued = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (event) => {
    trackMouse(event);
    if (event.button === 0) input.pulseQueued = true;
  });
  canvas.addEventListener('click', () => {
    input.startQueued = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}
