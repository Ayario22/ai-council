# AI Council: guide for any AI

A 3D boardroom web page. Five characters stand for ChatGPT, Gemini, Claude, Grok and Muse. Two more are guards.

## Files
- `index.html`, `style.css`, `main.js`: the page and its buttons.
- `source/scene.js` (room, lights, people), `source/human.js` (movement), `source/lips.js` (lip sync).
- `scene.js`: built from `source/` with esbuild and three.js 0.188. Don't edit it by hand.
- `people/`: the 3D people. `sound/`: recorded sample lines.

## How to change it
Give the owner the full new text of each file you changed, with its path, or open a pull request on this repository.

This online copy plays recorded sample lines. Real answers run only in the owner's own copy.
