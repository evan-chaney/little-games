/**
 * Device-independent input. Touch, keyboard (and later gamepad) write here;
 * the Player reads only this. To add an action (e.g. "use item"), add a
 * field here and a binding in each device class.
 */
export interface InputState {
  /** -1..1 */
  moveX: number;
  /** -1..1 */
  moveY: number;
  /** True for one frame when a swing was requested. */
  swingPressed: boolean;
  shieldHeld: boolean;
  /** True for one frame when pause was requested. */
  pausePressed: boolean;
}

export function createInputState(): InputState {
  return { moveX: 0, moveY: 0, swingPressed: false, shieldHeld: false, pausePressed: false };
}

/** A device writes its own partial state; InputManager merges them. */
export interface InputDevice {
  /** Fill `out` for this frame (merge: OR buttons, max-magnitude axes). */
  poll(out: InputState): void;
  destroy(): void;
}

export class InputManager {
  readonly state: InputState = createInputState();

  constructor(private devices: InputDevice[]) {}

  update(): InputState {
    const s = this.state;
    s.moveX = 0;
    s.moveY = 0;
    s.swingPressed = false;
    s.shieldHeld = false;
    s.pausePressed = false;
    for (const d of this.devices) d.poll(s);
    const len = Math.hypot(s.moveX, s.moveY);
    if (len > 1) {
      s.moveX /= len;
      s.moveY /= len;
    }
    return s;
  }

  destroy(): void {
    for (const d of this.devices) d.destroy();
  }
}
