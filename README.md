# Hatchling

![A glowing, cracked egg in a nest on a tree stump, next to the name Hatchling](icons/tile.png)

Hatch and raise your own little owl in mixed reality. Hatchling is a short, cozy WebXR game for people who are new to headsets. It runs in the browser, with nothing to install.

**[Play Hatchling](https://pierrejgb.github.io/hatchling/)**

## How to play

1. Open the link in your headset's browser and press the Start button.
2. Allow access to your room and hands if the browser asks.
3. Follow the captions to warm the egg, feed the owlet and teach it to land on your hand.

The first playthrough takes 3 to 4 minutes. After that, a menu on the tree offers dress up, fetch, a night hunt, hide and seek, stars, Copycat and Cozy Nest, where you build a nest together.

- Play with bare hands or controllers, seated or standing. One hand is enough.
- There are no accounts, and nothing is saved on the headset.
- Every owl has its own link. Bookmark or share it to hatch the same owl again.

## Supported devices

| Device | Status |
|---|---|
| Meta Quest 3 | Tested |
| Samsung Galaxy XR | Should work in Chrome, not tested yet |
| Android phone with AR | Works in Chrome, but designed for headsets |
| Computer | Play on the page with a mouse, or with a keyboard and a screen reader |

## Development

You need [Node.js](https://nodejs.org/).

```sh
npm install
npm run build
```

The game starts in `main.js`, and its parts are in `src`. The build bundles them into `index.html`, which GitHub Pages serves. Don't edit `index.html` by hand, and commit it together with your changes. To try your own copy in a headset, serve it over HTTPS, which WebXR requires.

## Credits

Hatchling was designed and directed by [pierrejgb](https://github.com/pierrejgb), who made the design decisions and playtested it on a headset with others. [Claude Code](https://claude.com/claude-code) wrote the code and helped develop some ideas.

It uses [three.js](https://threejs.org/) and is bundled with [esbuild](https://esbuild.github.io/), both under the MIT license.
