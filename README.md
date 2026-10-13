# Bentley Robo portfolio

Serve this folder over HTTP (the scripts use ES modules):

```sh
python -m http.server 8765
```

Open http://localhost:8765.

## Project artwork

Set each `image` value in `js/projects-data.js` to a screenshot path, for example
`./assets/fittrack.webp`. The same artwork appears on the card and expands behind
its detail view. Empty or unavailable images use a temporary gradient. Project
copy, links, and technologies live in the same file; contact details live in
`index.html`.

## Motion

Wheel and drag input move the carousel continuously. Release velocity decays
without snapping to a card. The nearest card determines the current index;
card emphasis follows fractional progress. Arrow buttons and keys deliberately
navigate to a card. Opening a project preserves the carousel position, and
returning restores it. Reduced-motion preferences disable animated navigation
and release inertia.

Run the deterministic motion checks with:

```sh
node tests/carousel-motion.mjs
```
