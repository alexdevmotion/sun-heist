![Sun Heist title screen, showing Kora and Pip above Helios Harbor](docs/stills/title.webp)

# Sun Heist

Olympus has put daylight on a subscription. If you cancel, you keep the moon. With ads.

Play as Kora, a courier returning one very unpopular invoice. Pip, a clockwork owl with a head for contract law, has your back.

**[Play in your browser](https://alexdevmotion.github.io/sun-heist/)** · **[Download the offline game](https://github.com/alexdevmotion/sun-heist/releases/latest/download/Sun-Heist.html)** · **[Watch the 38-second trailer](https://github.com/alexdevmotion/sun-heist/releases/latest/download/Sun-Heist.mp4)**

Select **Play in your browser** to start immediately, or open the downloaded HTML file in Chrome. The art, fonts, game and score are all inside. Sound starts on your first key press or tap. For phones, play in landscape.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move, fly or navigate | WASD or arrows | Left stick or D-pad |
| Confirm or advance dialogue | Enter or Space | A |
| Jump, then jump again in midair | Space or K | A |
| Drop through a floating ledge | Down + jump | Down + A |
| Chain strikes or fire in flight | Hold J or X | Hold X |
| Dash through danger | Shift or L | B or right bumper |
| Pause | Esc or P | Menu |
| Back or skip dialogue | Esc | B |
| Mute or toggle fullscreen | M or F | On-screen buttons |

On a touchscreen, use the stick on the left and the action buttons on the right. Tap the pause icon for options. **Extra help** gives you eight hearts and slows the chase and flight when you start a chapter. **Extra motion** controls camera shake and decorative effects.

## The route

| Chapter | Assignment |
| --- | --- |
| I · The Paywall | Cross Helios Harbor, jump on clerks and take the rooftops for extra letters. |
| II · A Running Cost | Stay ahead of a fifteen-ton brass collection agent. |
| III · Fine Print | Find and strike three red wax seals. Follow the red marker if you miss one. |
| IV · Air Fare | Fly through the blockade and aim for the jewel on the Flying Bank. |
| V · Hostile Takeover | Read the attack warnings, break the liability shield and take daylight back. |

![Kora clearing a harbor gap](docs/stills/port.webp)
| ![Collection boar on the aqueduct](docs/stills/gorge.webp) | ![A wax seal in the archives](docs/stills/library.webp) |
| --- | --- |
| ![The Flying Bank](docs/stills/sky.webp) | ![Battle in the Solar Reserve](docs/stills/vault.webp) |

Collect **F R E E** in one run to refill your hearts. Every 30 coins, Pip can absorb one hit. Shields don't stack. Falling into the sea and getting caught by the collection boar still cost you the run back to your checkpoint.

Completed chapters, best times, coin counts, letters and options save in the browser when local storage is available. Checkpoints last for the current attempt. Moving the standalone file, using private browsing or clearing browser data can affect saved progress. The game has no account, ads, analytics or online services.

## Development

Use Node.js 24 and npm. From a checkout, run the following.

```sh
npm ci
npm run dev
```

The Vite server binds to loopback. To build both the offline game and the static site, type-check the source, run the campaign tests and exercise the packed file, run the following.

```sh
npm run verify
```

The single-file game is written to `dist/Sun-Heist.html`. The web build is in `dist/web/`. Run `npm run screens` to regenerate the stills. With FFmpeg and libx264 installed, `npm run trailer` renders gameplay and the score into `dist/Sun-Heist.mp4`.

### How it works

The game uses a small TypeScript engine with a fixed 120 Hz physics step. The renderer uses Canvas 2D and the soundtrack runs on Web Audio. No game runtime packages or external asset hosts are needed to play.

- [Routes](src/routes.ts) and [world simulation](src/world.ts) define platform layouts, enemy patterns, collectibles, the chase and both bosses.
- [Session](src/session.ts) handles progression, menu navigation and retries. [Input](src/input.ts) maps keyboards, gamepads and multitouch to the same actions.
- [Scene](src/scene.ts), [sprites](src/paint.ts) and [UI](src/ui.ts) draw the game. [Audio](src/audio.ts) schedules the seven original musical cues and effects.
- The [playtester](tools/driver.ts) reads the running simulation and submits movement and action inputs. [Tests](test/campaign.test.ts) exercise the route from the menu through the credits and all 20 letters. The [offline smoke test](tools/smoke.mjs) loads the built script in a local Canvas harness.

See the [art notes and generation prompts](docs/art.md) for all 17 illustrations and sprite sheets. The included [font licenses](public/type) cover Cinzel, Barlow Condensed and Alegreya.
