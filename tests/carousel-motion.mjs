import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Exercise the real carousel motion against a deterministic frame clock.
let now = 0;
let nextId = 0;
const frames = new Map();
const style = () => ({ setProperty() {} });
const children = Array.from({ length: 3 }, () => ({
  offsetWidth: 660, offsetHeight: 320, style: style(),
  querySelector: () => ({ setAttribute() {} })
}));
const state = { sliderPosition: 0, sliderProgress: 0, sliderTarget: null, sliderVelocity: 0 };
const context = vm.createContext({
  state, projects: [1, 2, 3],
  track: { children, firstElementChild: children[0], style: style() },
  projectWindow: { clientWidth: 1024, clientHeight: 370 },
  previousButton: {}, nextButton: {},
  verticalLayout: { matches: false }, reducedMotion: { matches: false },
  document: { querySelector: () => ({ textContent: '' }) },
  getComputedStyle: () => ({ rowGap: '24', columnGap: '28' }),
  performance: { now: () => now },
  requestAnimationFrame: fn => { frames.set(++nextId, fn); return nextId; },
  cancelAnimationFrame: id => frames.delete(id)
});
const source = readFileSync(new URL('../js/projects.js', import.meta.url), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
vm.runInContext(source, context);
function settle() {
  for (let i = 0; frames.size && i < 1200; i++) {
    now += 1000 / 60;
    const pending = [...frames.values()]; frames.clear();
    pending.forEach(fn => fn(now));
  }
  assert.equal(frames.size, 0, 'motion must settle');
}
context.selectProject(0, true);
state.sliderPosition -= 240;
context.paintSlider();
const released = state.sliderPosition;
context.glideSlider(-700);
settle();
assert.ok(state.sliderPosition < released, 'release retains momentum');
assert.ok(Math.abs(state.sliderProgress - Math.round(state.sliderProgress)) > 0.05,
  'free motion must stop between indices without snapping');
assert.equal(state.selectedProject, Math.round(state.sliderProgress));
const progress = state.sliderProgress;
context.verticalLayout.matches = true;
context.resizeSlider();
assert.ok(Math.abs(state.sliderProgress - progress) < 1e-9, 'resize preserves fractional position');
context.selectProject(2); settle();
assert.ok(Math.abs(state.sliderProgress - 2) < 0.001, 'explicit navigation reaches requested card');
state.sliderPosition = -1e6; context.paintSlider();
assert.equal(state.sliderProgress, 2, 'position is bounded at last project');
context.reducedMotion.matches = true;
context.selectProject(0);
assert.equal(state.sliderProgress, 0, 'reduced-motion navigation is immediate');
assert.equal(frames.size, 0);
console.log('PASS: inertia, no snapping, derived index, responsive continuity, arrow navigation, bounds, reduced motion');
