export const projects = [
  {
    name: "CP Templates",
    color: "#d5f3e8",
    stack: "Competitive programming",
    repo: "CP-templates",
    summary: "My collection of reusable code for programming contests.",
  },
  {
    name: "Chess Analytics",
    art: "knight",
    color: "#dce7ff",
    stack: "Java · Spring Boot · React",
    repo: "chess-analytics",
    summary:
      "Import games from Chess.com, Lichess or a PGN file and explore years of play in activity heatmaps.",
    detail:
      "Imports run in the background. SHA-256 hashes keep duplicate games out, even across overlapping imports of 10,000 to 30,000 games.",
  },
  {
    name: "Wearfolio",
    art: "shirt",
    color: "#ffe6ce",
    stack: "Expo · SQLite · Cloudflare Workers",
    summary:
      "An offline wardrobe app that removes the background from clothing photos directly on your phone.",
    detail:
      "I compared four segmentation models on 30 photos, then built a native Expo module with ML Kit on Android and Apple Vision on iOS. SQLite keeps the wardrobe available offline.",
  },
  {
    name: "Twitter Voice Notes",
    art: "mic",
    color: "#e6dfff",
    stack: "Web Audio · Canvas · H.264",
    repo: "twitter-voice-note-extension",
    summary:
      "A Chrome extension that turns voice notes into shareable videos with a live waveform.",
    detail:
      "Recording audio and video in parallel cut finalization time to half a second. Canvas draws the waveform at 25 frames per second.",
  },
  {
    name: "Portfolio",
    color: "#ffe2e4",
    stack: "Astro · React",
    repo: "astro-portfolio",
    summary:
      "My original site, including an interactive terminal with a typing test.",
  },
];

export const photos = [
  ["shore", "Low tide", "Dhananjay standing in the shallows by the sea"],
  ["ride", "Lakeside pit stop", "Dhananjay on a motorcycle overlooking a lake"],
  ["hills", "Golden hour", "Dhananjay on a rocky trail above a green valley"],
  ["beach", "Beach day", "Dhananjay smiling on a palm-lined beach"],
];
