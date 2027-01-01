# DonLogan’s Film Room

[Visit the Film Room](https://dinkdonkcity.thenext.chatgpt.site/)

Explore a 3D collection of 129 films, walk through Cinema Row with friends, and catch a screening at Dink Donk Cinemas.

## Find the code

Most of the game runs in your browser. The links below open the JavaScript files on GitHub.

| Part of the game | Where to start |
| --- | --- |
| Film room | [Shelves, Blu-rays and room controls](dist/client/room.js) |
| City | [Walking between locations](dist/client/explore.js) |
| Cinema | [Screening rooms and seating](dist/client/auditorium.js) |
| Chess club | [Boards and player controls](dist/client/chess.js) |
| Dink Donk FC | [Controls](dist/client/soccer-controls.js) and [ball physics](dist/client/soccer-engine.js) |
| Multiplayer | [Server for shared rooms and matches](worker/index.js) |

## Take a tour

- Start on the sidewalk outside the apartments, facing the cinema and chess club. Select **Walk to cinema** to cross the street, pick up free popcorn and a drink, and choose a screen.
- Choose **Apartments** to walk upstairs, or press **H** or tap **Home** to go straight to the film room. Pick up a Blu-ray to inspect the cover, back and discs. If the film has a clip, it keeps playing on the TV after you return the case.
- Use **Join friends** on the live site to share the space. Local movie playback stays on the device that opened the file.

## Dink Donk FC

[Go straight to the pitch](https://dinkdonkcity.thenext.chatgpt.site/?soccer=1) or follow **3v3 Soccer** to the lit entrance between the tunnels at the left end of Cinema Row.

Watch from the sideline or choose a role and join red or blue. **Invite** copies the shared pitch link. Up to six visitors can play together. Bots cover open positions. The score resets when the field empties. A connection failure on entry starts a separate offline practice session.

Select **Controls** on the sideline or during play. **Esc** opens the same menu during a match. Rebind a key, mouse button or controller button by selecting its cell, then pressing the new input. Changes are saved in this browser. **Classic** restores the earlier Dink Donk FC keyboard and mouse layout.

| Standard match controls | Action |
| --- | --- |
| WASD, Shift, Space | Move, sprint or rush past the ball |
| C, V/B, Y | Toggle mouse look, turn left/right or face the ball |
| Hold left click or J, then release | Pass or shoot. Aim low to roll the ball, high to lift it |
| Hold Alt while charging | Freeze the camera and move the mouse to set curl and height |
| Z / X | Bend left or right. Half power gives the strongest spin |
| Right click | Touch in the direction of movement. Hold Shift for a longer touch. During a charge, cancel the kick |
| Middle click or K, L, T | Assisted pass, manual ground pass or chip |
| E | Call for a pass or celebrate a goal |
| Ctrl, Ctrl + F | Jockey or dash. In the keeper's box the dash becomes a close save |
| F | Jump. Kick near a high ball to head it |
| Q, R | Poke or slide tackle |
| 1, hold and release 2, 3, G | Lane change, rainbow flick, roulette or fake shot |
| Space, Q as keeper in your box | Dive or pick up and drop a loose ball. Pass or kick to distribute within six seconds |
| Leave pitch, H | Return to the sideline or go home |

**Controller** uses the left stick to move and the right stick to aim. Press the right stick to face the ball. Hold the right trigger to charge, then release to kick. The left trigger takes a touch or cancels a kick. Both Xbox and PlayStation labels appear in Controls.

**Touch** lets you drag the pitch to aim. Push the stick all the way to sprint. Hold **Kick** and slide sideways for curl or up for height. Tap **More** to reveal the skill moves. The gold ring marks your player. The smaller amber ring shows when the ball is in reach for a touch.

## Dink Donk Chess Club

[Walk into the club](https://dinkdonkcity.thenext.chatgpt.site/?chess=club) or take the green door just to the right of the cinema. Select a table or aim at a board and press **E**. Each of the four public tables has its own game.

- Pick a clock and a side, then use **Invite a friend** to copy the table link. Visitors can take an open seat or watch a game in progress. A link does not reserve a seat.
- Tap a piece and its destination, or drag it. Legal destinations, the last move, checks, promotions and move history are shown on the board. Rematches swap sides.
- Use **Pieces** (the knight button on small screens) to preview and switch between **Classic**, **Slate** and **Regal**. The setting stays in your browser and applies to the board, captured pieces and promotion choices.
- Captured pieces appear beside each player. The leader’s **+1** means a one-pawn advantage. Knights and bishops are worth 3, rooks 5 and queens 9.
- Choose **Computer** for three practice levels or **Puzzles** for 96 shuffled checkmates in one or two moves. Each position appears once per round. After checkmate, the next puzzle starts automatically. Practice is local and unrated.
- Solve a puzzle on the first try to extend your streak. Hints are fine. A wrong move or skipping an unsolved puzzle breaks the streak. **Restart** lets you practice the same position without earning a second point. Your browser saves the current streak, personal best and unfinished puzzle.
- The **Ratings** tab shows the ten highest casual ratings. Guest identity is stored in the browser. A fresh profile starts at 1200. Each player must make at least two moves for a result to count. An active player who disconnects for two minutes can lose the game.

See [poster credits](dist/client/chess-art/credits.txt) and the [chess.js rules library license](dist/client/chess-LICENSE.txt).

| Control | Action |
| --- | --- |
| WASD | Walk |
| Shift | Sprint |
| Space | Jump |
| Q | Toggle mouse look |
| E | Interact |
| H | Return home |

## Run locally

The browser client is ready to serve from `dist/client`. From the repository root, run this command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist/client
```

Open [the local room](http://127.0.0.1:8000/) in a WebGL-capable browser. Add `?muted=1` to start with sound muted.

The static preview supports solo exploration, computer chess, puzzles and soccer practice. Multiplayer uses the same-origin `/api/room`, `/api/soccer` and `/api/chess` endpoints in `worker/index.js`. The deployed worker in `dist/server` expects a D1 database bound as `DB` and static files bound as `ASSETS`. The schema and migrations are in `db` and `drizzle`.

## Assets

The 3D models, textures, emotes and media used by the client are included alongside its JavaScript modules. Keep their relative paths intact. The Three.js license is in [the vendor directory](dist/client/vendor/THREE-LICENSE.txt). Artwork, films and third-party assets belong to their respective rights holders.
