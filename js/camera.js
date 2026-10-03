import { projects } from "./projects-data.js";
import { state, viewport, canvas, track, projectWindow, previousButton, nextButton, overviewButton, reducedMotion, verticalLayout } from "./context.js";

export function paintCamera() {
  canvas.style.transform =
    `translate(${state.camera.x}px, ${state.camera.y}px) scale(${state.camera.scale})`;
}

export function animateCamera(target, immediate = false) {
  cancelAnimationFrame(state.cameraAnimation);

  if (immediate || reducedMotion.matches) {
    state.camera = { ...target };
    paintCamera();
    return;
  }

  const start = { ...state.camera };
  const startTime = performance.now();

  function frame(now) {
    const progress = Math.min((now - startTime) / 850, 1);
    const eased = 1 - Math.pow(1 - progress, 4);

    for (const key of ["x", "y", "scale"]) {
      state.camera[key] = start[key] + (target[key] - start[key]) * eased;
    }

    paintCamera();

    if (progress < 1) {
      state.cameraAnimation = requestAnimationFrame(frame);
    }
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

export function goToView(id, immediate = false) {
  if (id !== "overview" && !document.getElementById(id)) return;

  // Release focus before making the old section inert.
  if (canvas.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  setViewState(id);
  animateCamera(
    id === "overview" ? overviewCamera() : viewCamera(id),
    immediate
  );
}
