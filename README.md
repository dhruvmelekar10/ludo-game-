# Board Party

Play Ludo or Snakes & Ladders against bots or with two to four people on one device. Both games have an animated 3D die, moving pawns, sound effects, two camera angles and automatic saves in the current browser.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). The game uses local assets and browser modules. No build step or package install is needed. For static hosting, use `dist` as the publish directory.

## Play

- Choose players using the pencil icon on the home screen. Start a game with **Play**. The **Home** icon lets you switch games. Each game has its own **Resume** option in this browser.
- In **Ludo**, roll a six to enter a piece, then tap a highlighted pawn to move. Bring all four pieces home to win.
- In **Snakes & Ladders**, start on square 1. Land on the foot of a ladder to climb or on a snake’s head to slide down. Reach 100 with an exact roll to win.
- In either game, select **Roll Dice** or press **Space**.
- Choose **New Game** to change names, add local players or turn seats off.
- Open **Settings** to change the camera, sound, animation speed or bot strategy. The **?** button explains the rules.

## Tests

With Node.js 18 or newer, run the game logic and die rendering checks.

```sh
node rules.test.mjs
node race.test.mjs
```

The tests include 750 simulated matches per game for two, three and four players. The font licenses for Nunito and Lilita One are included in `dist`.
