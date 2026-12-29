# Research

Background research on ancient games of the Middle East, for the Royal Game of Ur app.

| Document | What it covers |
| --- | --- |
| [Ancient games of the Middle East](ancient-games-of-the-middle-east.md) | Eight game families, how well their rules are known, where to play them today and which could suit the app |
| [Recreating the lost rules of ancient games](recreating-lost-rules.md) | How scholars recover lost rules, and playable rules for five games, each marked as evidence, scholarship or choice |

`lost-rules-tests/` holds the self-play script behind the second document and the results it produced. To run it again with 5,000 games per version:

```sh
node research/lost-rules-tests/simulate.js 5000
```

These documents were researched and written with Claude in December 2026. Each one ends with its sources and limits; check those before building a game from it.
