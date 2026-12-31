# Toybox

A free website of browser games and tools. Plain HTML, CSS and JavaScript: no build step, no server, no accounts.

- **Space navigator**: fly to real planets, moons and star systems
- **Python lab**: 14 lessons and a free runner, with real Python in the browser
- **PC builder**: pick parts, check they fit, preview in 3D
- **Typing test**, **Snake**, **2048**
- **Terminal**: on every page. Shows the site's variables; try `print(planet)` or `planet = "Saturn"`

## Put it online (free)

Settings > Pages > Source: *Deploy from a branch*, pick the branch, folder `/ (root)`, Save.

## Run it on your computer

`python3 -m http.server` in this folder, then open http://localhost:8000

## Add a tool

Add `js/yourtool.js` exporting `mount(root, path)` that returns `{ unmount() {} }`, then list it in `TOOLS` in `js/main.js`, draw it a picture in `js/art.js` and give it a colour in `css/style.css`.

## Credits

Bundled in `vendor/`: [Pyodide](https://pyodide.org) 314.0.8 (MPL-2.0), [three.js](https://threejs.org) 0.188.0 (MIT), Familjen Grotesk and JetBrains Mono (OFL).
