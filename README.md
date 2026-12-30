# DonLogan’s Film Room

[Visit the Film Room](https://donlogan.thenext.chatgpt.site/)

Explore a 3D collection of 129 films, walk through Cinema Row with friends, and catch a screening at Dink Donk Cinemas.

## Take a tour

- Pick up a Blu-ray to inspect the cover, back and discs. If the film has a clip, it keeps playing on the TV after you return the case.
- Walk past the bar and down the stairs, or select **Cinema ↗** for directions. Cross the street, pick up free popcorn and a drink, and choose a screen.
- Use **Join friends** on the live site to share the space. Local movie playback stays on the device that opened the file.

| Control | Action |
| --- | --- |
| WASD | Walk |
| Shift | Sprint |
| Space | Jump |
| Q | Toggle mouse look |
| E | Interact |
| H | Return to the Film Room facing the TV |

## Run locally

The browser client is ready to serve from `dist/client`. From the repository root, run this command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist/client
```

Open [the local room](http://127.0.0.1:8000/) in a WebGL-capable browser. Add `?muted=1` to start with sound muted.

The static preview supports solo exploration. Multiplayer uses the same-origin `/api/room` endpoint in `worker/index.js`. The deployed worker in `dist/server` expects a D1 database bound as `DB` and static files bound as `ASSETS`. The schema and migrations are in `db` and `drizzle`.

## Assets

The 3D models, textures, emotes and media used by the client are included alongside its JavaScript modules. Keep their relative paths intact. The Three.js license is in [the vendor directory](dist/client/vendor/THREE-LICENSE.txt). Artwork, films and third-party assets belong to their respective rights holders.
