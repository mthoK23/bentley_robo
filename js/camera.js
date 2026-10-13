import { projects } from "./projects-data.js";
import { state, viewport, canvas, track, projectWindow, previousButton, nextButton, overviewButton, reducedMotion, verticalLayout } from "./context.js";

export function paintCamera() {
  canvas.style.transform =
    `translate(${state.camera.x}px, ${state.camera.y}px) scale(${state.camera.scale})`;
}

export function animateCamera(target, immediate = false) {
  cancelAnimationFrame(state.cameraAnimation);

  if (immediate || reducedMotion.matches) {
    state.cameraVelocity = { x: 0, y: 0, scale: 0 };
    state.camera = { ...target };
    paintCamera();
    return;
  }

  // Keep velocity across interrupted navigation rather than restarting an easing curve.
  const velocity = state.cameraVelocity ||= { x: 0, y: 0, scale: 0 };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(32, now - last) / 1000;
    last = now;
    let moving = false;
    for (const key of ["x", "y", "scale"]) {
      velocity[key] += (target[key] - state.camera[key]) * 85 * dt;
      velocity[key] *= Math.exp(-17 * dt);
      state.camera[key] += velocity[key] * dt;
      const tolerance = key === "scale" ? 0.0001 : 0.08;
      if (Math.abs(target[key] - state.camera[key]) > tolerance || Math.abs(velocity[key]) > tolerance) moving = true;
    }
    paintCamera();
    if (moving) state.cameraAnimation = requestAnimationFrame(frame);
    else { state.camera = { ...target }; paintCamera(); }
  }
  state.cameraAnimation = requestAnimationFrame(frame);
}

export function viewCamera(id) {
  const section = document.getElementById(id);
  const padding = 48;
  const scale = Math.min(
    (viewport.clientWidth - padding) / section.offsetWidth,
    (viewport.clientHeight - padding) / section.offsetHeight,
    1.25
  );

  return {
    scale,
    x: viewport.clientWidth / 2 -
       (section.offsetLeft + section.offsetWidth / 2) * scale,
    y: viewport.clientHeight / 2 -
       (section.offsetTop + section.offsetHeight / 2) * scale
  };
}

export function overviewCamera() {
  const scale = Math.min(
    (viewport.clientWidth - 48) / canvas.offsetWidth,
    (viewport.clientHeight - 48) / canvas.offsetHeight
  );

  return {
    scale,
    x: (viewport.clientWidth - canvas.offsetWidth * scale) / 2,
    y: (viewport.clientHeight - canvas.offsetHeight * scale) / 2
  };
}

export function setViewState(id) {
  state.currentView = id;
  const overview = id === "overview";

  document.body.classList.toggle("is-overview", overview);
  overviewButton.setAttribute("aria-pressed", String(overview));

  // Only the focused section participates in keyboard navigation.
  document.querySelectorAll(".panel").forEach(section => {
    section.inert = section.id !== id;
  });

  const labels = {
    home: "Home",
    about: "About",
    projects: "Projects",
    contact: "Contact",
    "project-detail": projects[state.selectedProject].title,
    overview: "Overview — select a section"
  };

  document.querySelector("#view-status").textContent = labels[id];
}

const detail = document.querySelector("#project-detail");
const detailAnchor = document.createComment("project detail position");
detail.before(detailAnchor);
const backdrop = document.createElement("div");
backdrop.className = "project-backdrop";
backdrop.setAttribute("aria-hidden", "true");
viewport.prepend(backdrop);
let artworkAnimation;
let transitionVersion = 0;

function cardTransform() {
  const card = track.children[state.selectedProject].querySelector(".project-card");
  const rect = card.getBoundingClientRect();
  const frame = viewport.getBoundingClientRect();
  return `translate(${rect.left - frame.left}px, ${rect.top - frame.top}px) scale(${rect.width / frame.width}, ${rect.height / frame.height})`;
}

export async function goToView(id, immediate = false) {
  if (id !== "overview" && !document.getElementById(id)) return;
  const previous = state.currentView;
  const version = ++transitionVersion;
  const currentArtworkTransform = getComputedStyle(backdrop).transform;
  artworkAnimation?.cancel();
  if (canvas.contains(document.activeElement) || detail.contains(document.activeElement)) document.activeElement.blur();
  const duration = immediate || reducedMotion.matches ? 0 : 720;

  if (id === "project-detail") {
    cancelAnimationFrame(state.sliderAnimation);
    cancelAnimationFrame(state.cameraAnimation);
    // Overview entry uses the same project origin as opening its card.
    if (previous !== "projects" && previous !== "project-detail") animateCamera(viewCamera("projects"), true);
    backdrop.style.backgroundImage = track.children[state.selectedProject].dataset.artwork;
    const origin = cardTransform();
    viewport.append(detail);
    document.body.classList.remove("is-project-closing");
    document.body.classList.add("is-project-open");
    document.body.classList.remove("detail-ready");
    setViewState(id);
    backdrop.style.visibility = "visible";
    artworkAnimation = backdrop.animate([
      { transform: previous === id ? "none" : origin }, { transform: "none" }
    ], { duration, easing: "cubic-bezier(.22,.75,.18,1)", fill: "forwards" });
    try { await artworkAnimation.finished; } catch { return; }
    if (version !== transitionVersion) return;
    document.body.classList.add("detail-ready");
    detail.querySelector("button").focus({ preventScroll: true });
    return;
  }

  if (previous === "project-detail" || document.body.classList.contains("is-project-open")) {
    document.body.classList.remove("detail-ready");
    document.body.classList.add("is-project-closing");
    detail.inert = true;
    // The carousel has not moved while reading; return to its exact fractional position.
    artworkAnimation = backdrop.animate([{ transform: currentArtworkTransform }, { transform: cardTransform() }],
      { duration, easing: "cubic-bezier(.22,.75,.18,1)", fill: "forwards" });
    setViewState(id);
    try { await artworkAnimation.finished; } catch { return; }
    if (version !== transitionVersion) return;
    backdrop.style.visibility = "hidden";
    document.body.classList.remove("is-project-open", "is-project-closing");
    detailAnchor.after(detail);
    setViewState(id);
    if (id === "projects") track.children[state.selectedProject].querySelector("button").focus({ preventScroll: true });
  }
  setViewState(id);
  animateCamera(id === "overview" ? overviewCamera() : viewCamera(id), immediate);
}
