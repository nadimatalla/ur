# The Ur team

Five roles for Claude Code, each with its own skills. Ask for one by name, for example
"use the playtester on this build".

| Role | File | Skills |
|---|---|---|
| Playtester | `agents/playtester.md` | web-game-playtest |
| Game critic | `agents/game-critic.md` | feel-pass, player-experience, build-playability-review |
| Designer | `agents/designer.md` | design-critique, accessibility-review, ux-copy |
| Developer | `agents/developer.md` | expo-animation, expo-upgrade |
| Player researcher | `agents/player-researcher.md` | playtest-plan, user-research, research-synthesis |

## How a round works

1. **Find problems.** The playtester, game critic and designer each review the same build, without
   reading each other's reports. Nobody changes the game.
2. **Choose.** Their findings become one ranked list, and a person picks what to fix.
3. **Fix.** The developer makes those fixes and the playtester checks them.
4. **Test with people.** The player researcher plans a session, a person runs it, and the results
   start the next round.

## Where the skills come from

Each skill folder holds its licence. All were read in full before they were added, on 2 January 2027.

| Skills | Source | Licence | Changes |
|---|---|---|---|
| web-game-playtest | gamedev-skills/awesome-gamedev-agent-skills, 1963ef1 | Apache 2.0 | Left out the Codex settings file |
| feel-pass, player-experience, build-playability-review | fagemx/gstack-game, 68d27e9 | MIT | Removed usage logging and links to skills we don't have, added notes for Ur |
| design-critique, accessibility-review, ux-copy, user-research, research-synthesis | anthropics/knowledge-work-plugins, cda82fc | Apache 2.0 | None. They mention a connectors file that we didn't copy |
| playtest-plan | mohitagw15856/pm-claude-skills, fe82b2a | MIT | None |
| expo-animation, expo-upgrade | expo/skills, 759923e | MIT | Left out the Codex settings files |
