import { projects } from "./projects-data.js";
import { state, viewport, canvas, track, projectWindow, previousButton, nextButton, overviewButton, reducedMotion, verticalLayout } from "./context.js";
import { overviewCamera, paintCamera, setViewState } from "./camera.js";
import { paintSlider, stopSlider, glideSlider } from "./projects.js";

export function initGestures() {
// Touch pinch and one-pointer project dragging.
const pointers = new Map();
let pinch = null;
let drag = null;

function pointerDistance() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointerMidpoint() {
  const [a, b] = [...pointers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

viewport.addEventListener("pointerdown", event => {
  if (state.currentView === "project-detail") return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 2) {
    cancelAnimationFrame(state.cameraAnimation);
    stopSlider();
    drag = null;

    const middle = pointerMidpoint();
    pinch = {
      distance: pointerDistance(),
      scale: state.camera.scale,
      worldX: (middle.x - state.camera.x) / state.camera.scale,
      worldY: (middle.y - state.camera.y) / state.camera.scale
    };

    setViewState("overview");
    state.suppressClickUntil = performance.now() + 500;
  } else if (
    state.currentView === "projects" &&
    event.target.closest("#project-window") &&
    event.button === 0
  ) {
    stopSlider();
    drag = {
      id: event.pointerId,
      start: verticalLayout.matches ? event.clientY : event.clientX,
      position: state.sliderPosition,
      last: performance.now(),
      velocity: 0,
      delta: 0
    };
  }
});

viewport.addEventListener("pointermove", event => {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pinch && pointers.size === 2) {
    const middle = pointerMidpoint();
    const minimum = overviewCamera().scale * 0.7;

    state.camera.scale = Math.max(
      minimum,
      Math.min(2, pinch.scale * pointerDistance() / pinch.distance)
    );
    state.camera.x = middle.x - pinch.worldX * state.camera.scale;
    state.camera.y = middle.y - pinch.worldY * state.camera.scale;
    paintCamera();
    return;
  }

  if (drag && drag.id === event.pointerId) {
    const position = verticalLayout.matches ? event.clientY : event.clientX;
    const now = performance.now();
    const before = state.sliderPosition;

    drag.delta = (position - drag.start) / state.camera.scale;
    state.sliderPosition = drag.position + drag.delta;
    paintSlider();
    const dt = Math.max(8, now - drag.last);
    drag.velocity = 0.65 * drag.velocity + 0.35 * (state.sliderPosition - before) / dt * 1000;
    drag.last = now;

    if (Math.abs(drag.delta) > 8) {
      viewport.setPointerCapture(event.pointerId);
      state.suppressClickUntil = performance.now() + 400;
    }

    paintSlider();
  }
});

function endPointer(event) {
  pointers.delete(event.pointerId);

  if (pinch) {
    if (pointers.size < 2) pinch = null;
    state.suppressClickUntil = performance.now() + 400;
  }

  if (drag && drag.id === event.pointerId) {
    const velocity = event.type === "pointercancel" || performance.now() - drag.last > 100
      ? 0 : Math.max(-4500, Math.min(4500, drag.velocity));
    state.sliderTarget = null;
    glideSlider(velocity);
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    drag = null;
  }
}

window.addEventListener("pointerup", endPointer);
viewport.addEventListener("pointercancel", endPointer);

// Trackpad pinch commonly arrives as Ctrl + wheel.
viewport.addEventListener("wheel", event => {
  if (!event.ctrlKey || state.currentView === "project-detail") return;
  event.preventDefault();
  cancelAnimationFrame(state.cameraAnimation);

  const worldX = (event.clientX - state.camera.x) / state.camera.scale;
  const worldY = (event.clientY - state.camera.y) / state.camera.scale;
  const minimum = overviewCamera().scale * 0.7;

  state.camera.scale = Math.max(
    minimum,
    Math.min(2, state.camera.scale * Math.exp(-event.deltaY * 0.01))
  );
  state.camera.x = event.clientX - worldX * state.camera.scale;
  state.camera.y = event.clientY - worldY * state.camera.scale;

  setViewState("overview");
  paintCamera();
}, { passive: false });
}
