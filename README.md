# A Starry Night in Pune

[A painted walk through Dhananjay’s portfolio](https://dhananjay-dhawale.github.io/starry-night-in-pune/) with an optional piano score, a bicycle and an interactive chess pavilion. [Read the portfolio without WebGL](https://dhananjay-dhawale.github.io/starry-night-in-pune/portfolio/).

## Visit

Enable Piano to hear the score. Enter the village to visit the study. Select the monitor, brass knight or coffee cup, or let the camera take you outside. Skip intro goes straight to the lane. The menu returns to the study.

- Walk or cycle with W and S. Steer with A and D. Arrow keys also work. Drag to turn the view. On touchscreens use the thumb control.
- Press B near the bicycle to mount or dismount. When the bike is far away, press B to call it first.
- Cross the bridge and press E at the Chess Pavilion to see Chess Analytics. Use Places for direct travel and direct links. Escape closes the panel.
- The sun and moon switch time of day. The menu includes volume and a link to the static portfolio.

## Develop

Use Node 24. Run `npm ci`, then `npm run dev`. The site lives under `/starry-night-in-pune/`. Use `npm run build` and `npm run preview -- --port 4328` to check a production build. Install Chromium with `npx playwright install chromium`, then run `npm test`. Set SITE_URL with a trailing slash to test a deployed copy. Tests intercept Formspree calls.

Astro renders both the main page and the static route using the same content. The Three.js village loads when entering the study. The tour at /board/ has its own renderer. The Pages workflow publishes dist from main. Revert a release commit and push to restore the previous version.

## Materials

The village, its generated oil painting textures, original synthesized nocturne and visitor controls were created for this project. The score source lives in scripts/nocturne.mjs. The three-dimensional scene uses instanced geometry, painted surfaces and procedurally animated joints. The cover and desk are illustrated stills.

Dhananjay’s public content, résumé, photographs, terminal, audio effects and Knight’s Tour were adapted from [his original portfolio](https://github.com/dhananjay-dhawale/astro-portfolio/tree/1716e043bdedf3a0264c98b2c37b0c25c92271f9). See public/tour/LICENSE for the included typeface. The contact form uses the original Formspree endpoint.

## Village rendering

The scene uses its own painted masonry, hillside panorama and architectural atlas. The water shader mixes a reflected skyline with rippled lantern highlights. The paving shader reads a baked light map, and the final rendering pass uses local image gradients to draw pigment along silhouettes. The camera, bicycle and walker share collision geometry for solid obstacles, with separate travel limits at the river.

Use H or double-tap the scene to hide and restore the controls. Drag vertically to change camera pitch. Move to return to the normal view. On touch devices the thumb control still works while hidden.
