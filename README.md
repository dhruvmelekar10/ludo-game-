# Ludo Skies 3D

Play Ludo against bots or with two to four people on one device. The game has an animated 3D die, moving pawns, sound effects, two camera angles and automatic saves in the current browser.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). The game uses local assets and browser modules. No build step or package install is needed. For static hosting, use `dist` as the publish directory.

## Play

- Select **Roll Dice** or press **Space**. Roll a six to enter a piece, then tap a highlighted pawn to move.
- Choose **New Game** to change names, add local players or turn seats off.
- Open **Settings** to change the camera, sound, animation speed or bot strategy. The **?** button explains the rules.

## Tests

With Node.js 18 or newer, run the game logic and die rendering checks.

```sh
node rules.test.mjs
```

The tests include 750 simulated matches for two, three and four players. The font licenses for Nunito and Lilita One are included in `dist`.
