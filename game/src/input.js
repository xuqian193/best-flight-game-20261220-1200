// Keyboard + mouse. Arrows/A-D bank, W-S pitch, Shift/Ctrl throttle,
// SPACE scoop, B drop, G gear, F flaps, C camera, P pause, H help.
export function makeInput(canvas) {
  const keys = new Set(); const taps = new Set();
  let mouseSteer = null;
  addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
    if (!e.repeat) taps.add(e.code);
    keys.add(e.code);
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.addEventListener("pointerdown", (e) => { mouseSteer = { x: e.clientX, y: e.clientY }; });
  addEventListener("pointermove", (e) => { if (mouseSteer) mouseSteer = { x: e.clientX, y: e.clientY, live: true }; });
  addEventListener("pointerup", () => { mouseSteer = null; });
  return {
    read(w, h) {
      const k = (c) => keys.has(c) ? 1 : 0;
      let roll = k("ArrowRight") + k("KeyD") - k("ArrowLeft") - k("KeyA");
      let pitch = k("ArrowUp") + k("KeyW") - k("ArrowDown") - k("KeyS");   // up arrow climbs (arcade)
      if (mouseSteer?.live) {
        roll = Math.max(-1, Math.min(1, (mouseSteer.x - w / 2) / (w / 3)));
        pitch = Math.max(-1, Math.min(1, (h / 2 - mouseSteer.y) / (h / 3)));
      }
      const out = {
        roll, pitch,
        throttle: k("ShiftLeft") + k("ShiftRight") - k("ControlLeft") - k("ControlRight"),
        scoop: keys.has("Space"), drop: taps.has("KeyB") || taps.has("Enter"),
        gear: taps.has("KeyG"), flaps: taps.has("KeyF"),
        camera: taps.has("KeyC"), pause: taps.has("KeyP") || taps.has("Escape"),
        help: taps.has("KeyH"), anyTap: taps.size > 0,
        digit: [...taps].find((c) => /^Digit[1-9]$/.test(c)),
      };
      taps.clear();
      return out;
    },
  };
}
