# Bentley Robo portfolio

A single-page portfolio with About, Projects, and Contact views. The project carousel follows pointer and touch movement continuously; previous and next controls, plus arrow keys, move one project at a time.

Serve this folder over HTTP (the scripts use ES modules):

```sh
python -m http.server 8765
```

Open http://localhost:8765.

## Project content

Project descriptions, statuses, screenshots, technologies, and repository links are in `js/projects-data.js`. Screenshot artwork lives in `Assets/`.
