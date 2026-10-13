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

// Position is continuous; the index is derived from progress, never a snap target.
export function stopSlider() {
  cancelAnimationFrame(state.sliderAnimation);
  state.sliderAnimation = undefined;
  state.sliderVelocity = 0;
  state.sliderTarget = null;
}

export function paintSlider() {
  const { vertical, step, center } = sliderMetrics();
  state.sliderPosition = Math.max(center - (projects.length - 1) * step,
    Math.min(center, state.sliderPosition));
  state.sliderProgress = (center - state.sliderPosition) / step;
  const index = Math.round(state.sliderProgress);
  state.selectedProject = index;
  track.style.transform = vertical
    ? `translateY(${state.sliderPosition}px)` : `translateX(${state.sliderPosition}px)`;
  const count = document.querySelector("#project-count");
  const label = `${index + 1} / ${projects.length}`;
  if (count.textContent !== label) count.textContent = label;
  previousButton.disabled = state.sliderProgress < 0.001;
  nextButton.disabled = state.sliderProgress > projects.length - 1.001;
  [...track.children].forEach((item, i) => {
    const emphasis = Math.max(0, 1 - Math.abs(i - state.sliderProgress));
    item.style.setProperty("--emphasis", emphasis);
    const button = item.querySelector("button");
    button.tabIndex = i === index ? 0 : -1;
    button.setAttribute("aria-current", String(i === index));
  });
}

export function glideSlider(velocity = state.sliderVelocity) {
  cancelAnimationFrame(state.sliderAnimation);
  state.sliderVelocity = reducedMotion.matches ? 0 : velocity;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(32, now - last) / 1000;
    last = now;
    if (state.sliderTarget !== null) {
      // A damped spring is only used for explicit arrow/card navigation.
      state.sliderVelocity += (state.sliderTarget - state.sliderPosition) * 90 * dt;
      state.sliderVelocity *= Math.exp(-18 * dt);
    } else {
      state.sliderVelocity *= Math.exp(-5 * dt);
    }
    const next = state.sliderPosition + state.sliderVelocity * dt;
    state.sliderPosition = next;
    paintSlider();
    if (Math.abs(next - state.sliderPosition) > 0.01) state.sliderVelocity = 0;
    const pending = state.sliderTarget !== null &&
      Math.abs(state.sliderTarget - state.sliderPosition) > 0.2;
    if (Math.abs(state.sliderVelocity) > 1 || pending) {
      state.sliderAnimation = requestAnimationFrame(frame);
    } else {
      state.sliderTarget = null;
      state.sliderVelocity = 0;
      state.sliderAnimation = undefined;
    }
  }
  state.sliderAnimation = requestAnimationFrame(frame);
}

export function selectProject(index, immediate = false) {
  const { center, step } = sliderMetrics();
  state.sliderTarget = center - Math.max(0, Math.min(projects.length - 1, index)) * step;
  if (immediate || reducedMotion.matches) {
    state.sliderPosition = state.sliderTarget;
    stopSlider();
    paintSlider();
  } else glideSlider();
}

export function resizeSlider() {
  const progress = state.sliderProgress || 0;
  stopSlider();
  const { center, step } = sliderMetrics();
  state.sliderPosition = center - progress * step;
  paintSlider();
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
  // Set image in projects-data.js to use a real project screenshot.
  const fallback = ["linear-gradient(135deg, #143d38, #b97b40)",
    "linear-gradient(135deg, #252d54, #af626d)",
    "linear-gradient(135deg, #183d57, #619d9b)"][index % 3];
  const artwork = project.image ? `url(${JSON.stringify(project.image)}), ${fallback}` : fallback;
  art.style.backgroundImage = artwork;
  item.dataset.artwork = artwork;

  const content = document.createElement("span");
  content.className = "card-content";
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

    stopSlider();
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

// Trackpad momentum is supplied by the browser; do not quantize wheel events.
projectWindow.addEventListener("wheel", event => {
  if (event.ctrlKey || state.currentView !== "projects") return;
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? projectWindow.clientHeight : 1;
  state.sliderTarget = null;
  if (reducedMotion.matches) {
    stopSlider();
    state.sliderPosition -= delta * unit / state.camera.scale;
    paintSlider();
  } else {
    const impulse = -delta * unit / state.camera.scale * 14;
    glideSlider(Math.max(-4500, Math.min(4500, state.sliderVelocity + impulse)));
  }
}, { passive: false });
}
