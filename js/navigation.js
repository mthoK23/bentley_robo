import { projects } from "./projects-data.js";
import { state, viewport, canvas, track, projectWindow, previousButton, nextButton, overviewButton, reducedMotion, verticalLayout } from "./context.js";
import { goToView } from "./camera.js";
import { populateDetail, selectProject } from "./projects.js";

export function initNavigation() {
document.querySelectorAll("[data-view]").forEach(control => {
  control.addEventListener("click", event => {
    event.preventDefault();
    goToView(control.dataset.view);
  });
});

overviewButton.addEventListener("click", () => {
  goToView(state.currentView === "overview" ? "home" : "overview");
});

// Overview hit testing works even though the sections are inert.
viewport.addEventListener("click", event => {
  if (performance.now() < state.suppressClickUntil) return;
  if (state.currentView !== "overview") return;

  const x = (event.clientX - state.camera.x) / state.camera.scale;
  const y = (event.clientY - state.camera.y) / state.camera.scale;

  const section = [...document.querySelectorAll(".panel")].find(panel =>
    x >= panel.offsetLeft &&
    x <= panel.offsetLeft + panel.offsetWidth &&
    y >= panel.offsetTop &&
    y <= panel.offsetTop + panel.offsetHeight
  );

  if (section) {
    if (section.id === "project-detail") populateDetail(state.selectedProject);
    goToView(section.id);
  }
});
document.addEventListener("keydown", event => {
  if (
    event.target.closest("input, textarea, select, [contenteditable]") ||
    event.ctrlKey || event.metaKey || event.altKey
  ) return;

  if (event.key.toLowerCase() === "o") {
    event.preventDefault();
    goToView(state.currentView === "overview" ? "home" : "overview");
  }

  if (event.key === "Escape") {
    goToView(state.currentView === "project-detail" ? "projects" : "overview");
  }

  if (state.currentView === "projects") {
    const previous = verticalLayout.matches ? "ArrowUp" : "ArrowLeft";
    const next = verticalLayout.matches ? "ArrowDown" : "ArrowRight";

    if (event.key === previous || event.key === next) {
      event.preventDefault();
      selectProject(state.selectedProject + (event.key === next ? 1 : -1));
    }
  }
});

// Small pointer response for the home navigation.
viewport.addEventListener("pointermove", event => {
  if (state.currentView !== "home" || reducedMotion.matches) return;
  if (event.pointerType !== "mouse") return;

  const x = (event.clientX / viewport.clientWidth - 0.5) * 14;
  const y = (event.clientY / viewport.clientHeight - 0.5) * 10;

  canvas.style.setProperty("--nav-x", `${x}px`);
  canvas.style.setProperty("--nav-y", `${y}px`);
});

viewport.addEventListener("pointerleave", () => {
  canvas.style.setProperty("--nav-x", "0px");
  canvas.style.setProperty("--nav-y", "0px");
});
}
