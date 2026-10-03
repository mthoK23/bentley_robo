import { viewport, state } from "./js/context.js";
import { goToView } from "./js/camera.js";
import { initProjects, populateDetail, selectProject } from "./js/projects.js";
import { initNavigation } from "./js/navigation.js";
import { initGestures } from "./js/gestures.js";
import { initContact } from "./js/contact.js";

// The canvas requires the matching viewport and section markup.
if (viewport) {
  initProjects();
  initNavigation();
  initGestures();
  initContact();

  window.addEventListener("resize", () => {
    selectProject(state.selectedProject, true);
    goToView(state.currentView, true);
  });

  populateDetail(0);
  selectProject(0, true);
  goToView("home", true);
} else {
  console.warn("Canvas navigation needs the canvas HTML: #viewport, #canvas, and the project/contact controls.");
}
