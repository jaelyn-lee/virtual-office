# Common Ground — virtual office

A local multiplayer office spike for people working from home. Enter a name, choose a colour and share a little company. Based on [gykim80/online-temple-starter](https://github.com/gykim80/online-temple-starter); its MIT licence and Git history are retained. Common Ground is a working name.

## Run

Requires Node.js 20 or newer.

```sh
npm ci
npm start
```

Open http://localhost:3001 in two browser windows to try multiplayer. Use separate browser profiles for separate remembered identities. People on other machines need access to the same running server; localhost is only your machine.

```sh
npm test
```

## Included in this spike

- Original Three.js scene, WebSocket presence, reconnection, rate limits and collision engine.
- One shared office: room URL parameters are removed and the server always assigns office visitors to room 1. At capacity, entry is refused instead of creating another room.
- Invented public office with entrance, desk benches, meeting area, kitchen, green lounge and event area.
- Remembered display name and colour; live participants with zone and Available / Focus / Away status.
- Click or WASD / arrow keys to walk, drag to orbit, wheel to zoom.
- Keys 1–4: wave, coffee cheers, high-five and clap, visible to other people. Coffee/high-five totals are cumulative, not daily.
- Walk near a chair and press 5 to sit; press again or walk to stand. Seats are not reserved, so visitors can overlap.
- Auckland day/night lighting; ambient sound off until explicitly enabled. `?time=day` or `?time=night` overrides lighting.
- Shared indoor lights: click the switch on the left entrance wall, use the Lights button, or press L. Outdoor day/night lighting stays unchanged. Lights start off and reset when the room empties or the server restarts.
- Music corner: click the lounge speaker or Music corner button. Add YouTube or YouTube Music links. Play for room selects a shared track; listeners follow its video, position and play/pause state. Listen to room opts into audio and Stop listening opts out locally. Volume remains personal. The person starting/controlling playback conducts it; their YouTube controls also sync approximately every two seconds. If they leave, playback pauses until someone resumes it. YouTube can require a Play click, and ads, buffering and unavailable videos can prevent exact synchronization. Collapsing keeps a visible mini player. The 50-link queue and playback state reset when the room empties or the server restarts.
- Ambience is synthesized bird twittering, off by default. It is automatically silenced while you listen to music and restored when music pauses/stops only if you previously enabled ambience.
- No fabricated occupants: only connected visitors appear in the people list.

This is a public demo prototype, **not yet a private Harmoney space**. There is no room picker or private access key. Names are unverified. Presence is held in memory while connected; no position history or time-at-desk reporting. This is not a monitoring tool. Only aggregate gesture counts are persisted in `data/stats.json`.

## Private references

The supplied research document and office render are kept locally in ignored `private/references/`, outside the HTTP static root. They are not part of Git. The public scene uses an invented layout, not the employer floor plan.

## Next implementation phases

1. Private space configs outside `public/`, strong random invitation keys, server-side authorization for HTTP and WebSocket paths, no directory of private spaces, and host link rotation.
2. Private Harmoney greybox once layout ownership, measurements and the wood-floored room's purpose are confirmed.
3. TypeScript/Vite conversion with a shared typed message protocol; daily counters and seat occupancy.
4. Personal hosting on a WebSocket-capable Node service, with persistent storage for aggregate counts. The current JSON store supports one server process only.

Voice, chat, sign-in, calendar integrations and meeting links remain later features, as in the research plan. No cloud deployment or GitHub repository has been created by this local setup.

## Repository setup

`upstream` points to the original starter. GitHub authentication is required before creating a fork on your account. After signing in with `gh auth login`, run from this directory:

```sh
gh repo fork gykim80/online-temple-starter --fork-name virtual-office --clone=false --remote=false
git remote add origin https://github.com/jaelyn-lee/virtual-office.git
git add .
git commit -m "Add virtual office spike"
git push -u origin main
```

Review staged files before committing; never force-add `private/`. See `docs/UPSTREAM-README.md` for the original project documentation. Retain `LICENSE` in any fork or redistribution.

## Validation

Server/protocol tests cover connections, room separation, movement, static file boundaries, rate limits, status propagation and Auckland lighting. The new office has not yet been visually checked in a browser; desktop/mobile interaction and visual QA are still required before sharing it with colleagues.

## Gesture editing and languages

The entry card includes an English / 한국어 selector below the avatar colour. Language is saved locally; changing it reloads the entry screen while preserving the entered name and colour. Interface text, actions and zone signs follow the selected language; names and user-supplied music titles are preserved.

Wave, cheers, high-five, clap and Hit use sampled keyframes exported from `assets/blender/avatar-actions.blend`. See `assets/blender/README.md` for Blender editing and export instructions. Hit (key 6) is a playful overhead tap on the closest other avatar within 1 metre, with a 1.5-second server cooldown and a brief head-duck reaction. It does not affect health or disconnect anyone. Walking and sit/stand remain procedural.
