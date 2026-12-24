# Cultivation Secrets

A cozy garden game for the browser, built for phones (iPhone home-screen web app too). You inherit a villa from an unknown uncle, clear its overgrown garden, and place flowers, bushes and trees on a grid. His wife was a legend of garden-design contests, you still get the invitations, and you take part.

**Play:** https://stewie-steward.github.io/cultivation-secrets/

**Art style:** Settings > Video: Painted (default, a cottage garden in the afternoon sun), Samurai (a garden in Sengoku Japan: moss, raked gravel and stepping stones, a koi pond, a tea pavilion and a samurai manor), Future samurai (the same garden in the plasma-katana age at twilight: glowing beds, light-strip fences, a robot shiba and a garden drone) or Classic (drawn in code). The plants are the same species with the same colours in every style, so judging is the same.

## How it works
- **Time**: one garden minute is one real minute (pace "real time"). A week is a week. You check in two to six times a day for a few minutes; the garden keeps growing while you are away (up to 3 days at a time). A month of real time unlocks everything. Pace "quick" runs one garden hour per second while the page is open, to try the game out.
- **Check-in**: one tap does the obvious thing. Tap weeds or leaves to pull them (drag to sweep a row), a thirsty plant to water it, a ripe plant to harvest it, jungle to clear it. The two round buttons on the board water or harvest everything at once. Pick a plant in the tray under the board and tap or drag over free soil to plant (tap a free tile first and then a plant works too). Drag a plant to move it (free), or tap it for Move and Remove. The Build tab lays paths (drag for a long one) and builds the pond, pavilion, greenhouse and the dog. The score chip top right is the live judging preview. A garden that is already running opens straight away, the menu is behind the button top left.
- **Plants**: flowers grow in 2 to 4 hours, bushes in 8 to 12 hours, trees in 2 to 3 days. A growing plant needs water; the can gains one pour every 20 minutes and holds 12 hours of refills (36 pours). Grown plants pay coins and hold up to three harvests.
- **Weeks and contests**: every week has a season, a theme and a contest, judged on Sunday night by three judges.

| Week | Season | Opens | Setbacks | Contest |
|---|---|---|---|---|
| 1 | Spring | front garden, flowers, paths | weeds, snails | Village show |
| 2 | Summer | middle garden, bushes, pond | drought, storm | County show |
| 3 | Autumn | back garden, trees, pavilion, dog | leaf fall, moles, a night visitor | Regional cup |
| 4 | Winter | greenhouse, rare plants | frost, the rival's big move, the visitor again | The aunt's contest |

After week 4 the garden goes on with rotating contests; the score is set by the four main contests.
- **Judging** (open the Judge tab for a live preview at any time): theme, colour harmony, height layers, plant neighbours and tidiness. Dame Hortensia weighs theme and neighbours, Monsieur Vert colour, Lord Pruner height layers and tidiness. Rare plants, the pond and the pavilion add bonus points.
  - **Colour**: neighbours on the wheel (red, orange, yellow; blue, purple, pink) or exact opposites (yellow and purple, orange and blue).
  - **Height**: tall at the back (north), low in front, use all three heights.
  - **Neighbours**: some plants are friends (rose and lavender), some are not (rose and marigold).
  - **Tidiness**: weeds, leaves, holes and wilted plants cost points.
- **Setbacks** are announced 12 hours ahead in the banner. Plants wilt but nothing is ever lost: water a wilted plant to revive it. Countermeasures: marigolds keep snails away, a boxwood hedge shelters its neighbours from the storm, a pond ends drought, evergreens and the greenhouse are safe from frost, a dog keeps moles away.
- **Notebook**: pages of the aunt's torn garden notebook turn up while you weed. They unlock plants, tell design tricks and tell her story. Repair the trampled soil after a night visit to find clues about who was in the garden.
- **Leaderboard and replays**: finishing the aunt's contest puts your score (tagged with difficulty and pace) on the leaderboard on this device, with a replay code that plays the whole month back.

## Tests
`node test/rules.js` (rule checks, replay round trip, determinism) and `node test/balance.js` (bot players). No build step, no dependencies.

## Files
`sim.js` rules (no DOM, no clock), `art.js` drawing (Classic style, cached ground layer, plant sprites, ambient animation, tap effects), `painted.js` the three painted styles (one renderer, picture sets in `assets/<style>/`: blended ground, cast shadows, depth sorting, light and weather), `paint.js` picture loading and glows, `index.html` page, panel and input, `ui.js` the shared game-kit shell (do not edit).
