export const viewport = document.querySelector("#viewport");
export const canvas = document.querySelector("#canvas");
export const track = document.querySelector("#project-track");
export const projectWindow = document.querySelector("#project-window");
export const previousButton = document.querySelector("#previous-project");
export const nextButton = document.querySelector("#next-project");
export const overviewButton = document.querySelector("#overview-button");
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export const verticalLayout = matchMedia("(max-width: 700px)");

export const state = {
  currentView: "home",
  selectedProject: 0,
  camera: { x: 0, y: 0, scale: 1 },
  cameraAnimation: undefined,
  sliderAnimation: undefined,
  sliderPosition: 0,
  sliderTarget: 0,
  wheelLocked: false,
  wheelTimer: undefined,
  suppressClickUntil: 0,
};
