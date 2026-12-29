# Cultivation Secrets

A cozy garden game for the browser, built for phones (iPhone home-screen web app too). You inherit a villa from an unknown uncle, clear its overgrown garden, and place flowers, bushes and trees on a grid. His wife was a legend of garden-design contests, you still get the invitations, and you take part.

**Play:** https://stewie-steward.github.io/cultivation-secrets/

**Theme:** Settings > Video: Future samurai (default: a garden of the plasma-katana age at twilight, with glowing beds, light-strip fences, a robot shiba and a garden drone), Cottage garden (afternoon sun), Samurai (a garden in Sengoku Japan: moss, raked gravel and stepping stones, a koi pond, a tea pavilion and a samurai manor) or Retro (drawn in code). The plants are the same species with the same colours in every style, so judging is the same.

## How it works
- **Time**: one garden minute is one real minute (pace "real time"). A week is a week. You check in two to six times a day for a few minutes; the garden keeps growing while you are away (up to 3 days at a time). A month of real time unlocks everything. Pace "quick" runs one garden hour per second while the page is open, to try the game out. Every new garden begins with this choice. A line on the board always says what happens next and when; in real time it names the time on your own clock, and the light in the garden follows your own day.
- **Check-in**: one tap does the obvious thing. Tap weeds or leaves to pull them (drag to sweep a row), a thirsty plant to water it, a ripe plant to harvest it, jungle to clear it. The two round buttons on the board water or harvest everything at once. Pick a plant in the tray under the board and tap or drag over free soil to plant (tap a free tile first and then a plant works too). Drag a plant to move it (free) or onto another to swap the two, or tap it for Move and Remove (with a plant chosen in the tray also Replace). The Build tab lays paths (drag for a long one) and builds the pond, pavilion, greenhouse and the dog. The score chip top right, or a tap on the theme of the week, opens the live judging preview. The loudspeaker button turns all sound off and on. A garden that is already running opens straight away, the menu is behind the button top left.
- **Plants**: flowers grow in 2 to 4 hours, bushes in 8 to 12 hours, trees in 2 to 3 days. A growing plant needs water; the can gains one pour every 20 minutes and holds 12 hours of refills (36 pours). Grown plants pay coins and hold up to three harvests.
- **Weeks and contests**: every week has a season, a theme and a contest, judged on Sunday night by three judges.

| Week | Season | Opens | Setbacks | Contest |
|---|---|---|---|---|
| 1 | Spring | front garden, flowers, paths | weeds, snails | Village show |
| 2 | Summer | middle garden, bushes, pond | drought, storm | County show |
| 3 | Autumn | back garden, trees, pavilion, dog | leaf fall, moles, a night visitor | Regional cup |
| 4 | Winter | greenhouse, rare plants | frost, the rival's big move, the visitor again | The aunt's contest |

- **Market**: on days 4 to 7 of every week a cart sells prize feed (Build tab). A fully grown plant that gets it wears a rosette until the contest and brings 2 points if it fits the theme, else 1; the best 5 count. Each one in the same week costs more (10 x week x number, week counted up to 4).
- **Offer of the day**: on the same four days the cart has one more thing each day (bark mulch, bunting, stone urns, judges' tea): 2 more points at this contest, 50 x week coins (week counted up to 4).
- **Wish of a judge**: from week 2 one judge wishes for a flower or bush that the garden has least of (4 grown flowers or 2 grown bushes more). Without them there is no first place.

After week 4 the garden goes on with rotating contests; the score is set by the four main contests.
- **Judging** (open the Judge tab for a live preview at any time): theme, colour harmony, height layers, plant neighbours and tidiness.
  - Dame Hortensia: theme 50 %, neighbours 30 %, tidiness 20 %. Monsieur Vert: colour 50 %, theme 30 %, height 20 %. Lord Pruner: height 35 %, tidiness 35 %, theme 20 %, neighbours 10 %.
  - **Theme**: it wants at least three kinds of plants (one kind alone counts 40 %, two kinds 70 %). With a theme under 30 there is no first place, however pretty the garden is. Week 1 only asks for what flowers can do.
  - **Bonus**: rare plants, the pond and the pavilion add bonus points.
  - **Colour**: neighbours on the wheel (red, orange, yellow; blue, purple, pink) or exact opposites (yellow and purple, orange and blue).
  - **Height**: tall at the back (north), low in front, use all three heights.
  - **Neighbours**: some plants are friends (rose and lavender), some are not (rose and marigold).
  - **Tidiness**: weeds, leaves, holes and wilted plants cost points.
- **Setbacks** are announced 12 hours ahead in the banner. Plants wilt but nothing is ever lost: water a wilted plant to revive it. Countermeasures: marigolds keep snails away, a boxwood hedge shelters its neighbours from the storm, a pond ends drought, evergreens and the greenhouse are safe from frost, a dog keeps moles away.
- **Notebook**: pages of the aunt's torn garden notebook turn up while you weed. They unlock plants, tell design tricks and tell her story. Repair the trampled soil after a night visit to find clues about who was in the garden.
- **Leaderboard and replays**: finishing the aunt's contest puts your score (tagged with difficulty and pace) on the leaderboard on this device, with a replay code that plays the whole month back.
- **Rules versions**: a garden keeps the rules it was started with, for as long as it lives. Gardens and replay codes of rules 1 (`CU1`) go on and play as before: without the market, with the older weights of the judges. Gardens of rules 2 (`CU2`) go on without the wishes and offers of the day. New gardens use rules 3 (`CU3`).

## Looking at the art
Add `?demo` to the address for every picture, plant, effect and light of the chosen theme, or `?demo=scene` for one composed garden (`&theme=future`, `samurai`, `painted` or `retro`). Neither touches your garden, leaderboard or settings.

## Tests
`node test/rules.js` (rule checks, replay round trip, determinism, gardens of rules 1 and 2 frozen in `test/gardens`) and `node test/balance.js` (bot gardeners of `test/bots.js`: careless, one kind only, tidy without the theme, following the theme). No build step, no dependencies.

## Files
`sim.js` rules (no DOM, no clock), `art.js` drawing (Retro theme, cached ground layer, plant sprites, ambient animation, tap effects), `painted.js` the three painted themes (one renderer, picture sets in `assets/<style>/`: blended ground, cast shadows, depth sorting, light and weather), `paint.js` picture loading and glows, `index.html` page, panel and input, `audio.js` and `sounds.js` the sounds, `ui.js` menu and settings, `demo.js` the asset sheet and demo scene.

## Development

This repository is a mirror: the game is developed elsewhere and published here as full source, so changes made directly here are not kept.

No build step: serve the folder and open it (`python3 -m http.server`). Tests run with Node:

```sh
node test/rules.js
```
