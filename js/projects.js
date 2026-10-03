import { projects } from "./projects-data.js";
import { state, viewport, canvas, track, projectWindow, previousButton, nextButton, overviewButton, reducedMotion, verticalLayout } from "./context.js";
import { goToView } from "./camera.js";

export function sliderMetrics() {
  const card = track.firstElementChild;
  const vertical = verticalLayout.matches;
  const style = getComputedStyle(track);
  const gap = parseFloat(vertical ? style.rowGap : style.columnGap);
  const size = vertical ? card.offsetHeight : card.offsetWidth;
  const windowSize = vertical
    ? projectWindow.clientHeight
    : projectWindow.clientWidth;

  return { vertical, step: size + gap, center: (windowSize - size) / 2 };
}

export function paintSlider() {
  const { vertical, step } = sliderMetrics();

  track.style.transform = vertical
    ? `translateY(${state.sliderPosition}px)`
    : `translateX(${state.sliderPosition}px)`;

  [...track.children].forEach((item, index) => {
    const distance = (index - state.selectedProject) * step +
                     state.sliderPosition - state.sliderTarget;

    item.style.setProperty(
      "--parallax",
      `${reducedMotion.matches ? 0 : Math.max(-24, Math.min(24, distance * 0.04))}px`
    );
  });
}

export function settleSlider(immediate = false) {
  cancelAnimationFrame(state.sliderAnimation);

  if (immediate || reducedMotion.matches) {
    state.sliderPosition = state.sliderTarget;
    paintSlider();
    return;
  }

  const start = state.sliderPosition;
  const started = performance.now();

  function frame(now) {
    const progress = Math.min((now - started) / 550, 1);
    const eased = 1 - Math.pow(1 - progress, 3);

    state.sliderPosition = start + (state.sliderTarget - start) * eased;
    paintSlider();

    if (progress < 1) {
      state.sliderAnimation = requestAnimationFrame(frame);
    }
  }

  state.sliderAnimation = requestAnimationFrame(frame);
}

export function selectProject(index, immediate = false) {
  state.selectedProject = Math.max(0, Math.min(projects.length - 1, index));
  const { center, step } = sliderMetrics();
  state.sliderTarget = center - state.selectedProject * step;

  document.querySelector("#project-count").textContent =
    `${state.selectedProject + 1} / ${projects.length}`;

  previousButton.disabled = state.selectedProject === 0;
  nextButton.disabled = state.selectedProject === projects.length - 1;

  [...track.children].forEach((item, index) => {
    item.querySelector("button").tabIndex =
      index === state.selectedProject ? 0 : -1;
  });

  settleSlider(immediate);
}

export function populateDetail(index) {
  const project = projects[index];

  document.querySelector("#detail-category").textContent = project.category;
  document.querySelector("#detail-heading").textContent = project.title;
  document.querySelector("#detail-description").textContent = project.description;
  document.querySelector("#detail-body").textContent = project.body;

  const technologies = document.querySelector("#detail-technologies");
  technologies.replaceChildren();

  project.technologies.forEach(technology => {
    const item = document.createElement("li");
    item.textContent = technology;
    technologies.append(item);
  });

  const links = document.querySelector("#detail-links");
  links.replaceChildren();

  project.links.forEach(link => {
    const url = new URL(link.url, location.href);
    if (!["https:", "http:"].includes(url.protocol)) return;

    const anchor = document.createElement("a");
    anchor.textContent = link.label;
    anchor.href = url.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    links.append(anchor);
  });

  document.querySelector(".detail-scroll").scrollTop = 0;
}

export function initProjects() {
// Build cards using textContent, so project content is treated as text.
projects.forEach((project, index) => {
  const item = document.createElement("li");
  item.className = "project-item";
  item.setAttribute("aria-roledescription", "slide");
  item.setAttribute("aria-label", `${index + 1} of ${projects.length}`);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "project-card";
  button.setAttribute("aria-label", `View ${project.title}`);

  const art = document.createElement("span");
  art.className = "card-art";
  art.setAttribute("aria-hidden", "true");
  art.textContent = String(index + 1).padStart(2, "0");

  const content = document.createElement("span");
  const title = document.createElement("span");
  title.className = "card-title";
  title.textContent = project.title;

  const description = document.createElement("span");
  description.className = "card-description";
  description.textContent = project.description;

  content.append(title, description);
  button.append(art, content);
  item.append(button);
  track.append(item);

  button.addEventListener("click", () => {
    if (performance.now() < state.suppressClickUntil) return;

    if (index !== state.selectedProject) {
      selectProject(index);
      return;
    }

    populateDetail(index);
    goToView("project-detail");
  });
});

previousButton.addEventListener("click", () => {
  selectProject(state.selectedProject - 1);
});

nextButton.addEventListener("click", () => {
  selectProject(state.selectedProject + 1);
});

// A wheel burst, including its momentum tail, advances only one index.
projectWindow.addEventListener("wheel", event => {
  if (event.ctrlKey || state.currentView !== "projects") return;
  event.preventDefault();

  clearTimeout(state.wheelTimer);
  state.wheelTimer = setTimeout(() => { state.wheelLocked = false; }, 220);

  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
    ? event.deltaX
    : event.deltaY;

  if (state.wheelLocked || Math.abs(delta) < 2) return;

  state.wheelLocked = true;
  selectProject(state.selectedProject + Math.sign(delta));
}, { passive: false });

}
