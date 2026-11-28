// input.js — keyboard state for both players, with edge detection.
// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2: arrows move/jump/block, K jab, L kick, ; (semicolon) special.
// Enter starts the match, R restarts after a match ends, M mutes.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyK',
  kick: 'KeyL',
  special: 'Semicolon',
};

const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS),
  ...Object.values(P2_KEYS),
  'Enter',
  'KeyR',
  'KeyM',
  'Space',
]);

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onFirstInput = null;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      if (GAME_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.down.add(event.code);
        this.pressed.add(event.code);
        if (this.onFirstInput) this.onFirstInput();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  held(code) {
    return this.down.has(code);
  }

  // True once, on the frame the key went down; consumed by endFrame().
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }
}

// The per-frame intent of one player, read from the keyboard.
export function readPlayerInput(keyboard, keys) {
  return {
    left: keyboard.held(keys.left),
    right: keyboard.held(keys.right),
    jump: keyboard.wasPressed(keys.jump),
    block: keyboard.held(keys.block),
    jab: keyboard.wasPressed(keys.jab),
    kick: keyboard.wasPressed(keys.kick),
    special: keyboard.wasPressed(keys.special),
  };
}
