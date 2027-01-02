---
name: player-experience
description: "First-person player experience walkthrough — simulates playing the game as a specific persona, narrating moment-by-moment what the player sees, feels, and does. Use when you want to find friction, confusion, and churn risks through role-play rather than analysis."
---

> **Adapted for the ur repository** from [fagemx/gstack-game](https://github.com/fagemx/gstack-game)
> (MIT, commit 68d27e9). Removed: the setup block that wrote usage logs to the home folder, the
> telemetry, the shared folder outside the repository, and the links to skills we don't have.
>
> - Read all files in `references/` first.
> - Play the running build yourself before judging it. Don't judge from code alone.
> - Where a step says to stop or ask, carry on with the most likely answer and record the
>   assumption, unless a person is answering live. Ask once, at the end.
> - Ur is a turn-based board game. Read "attack" as roll, move, capture, rosette, score and win.
>   Skip shops, economy and damage checks that don't apply, and say that you skipped them.
> - Return the report to whoever asked for it. Don't post it or save it outside the repository.

# /player-experience: Player Experience Walkthrough

This skill **role-plays as a player** — not a reviewer. Walk through the game moment-by-moment in first person, narrating what the player sees, feels, thinks, and does. Flag where the experience breaks down. Let the designer draw conclusions.

---

## Step 0: Source Material & Persona Selection

### 0A. Read the GDD

Ur has no single design document. Read `specs/01_game_rules.md`, `content/howToPlay.ts` and the
screens in `app/`, and play the build.

Read the entire design document. Extract these 6 elements and present what you found:

**AskUserQuestion:**

> **[Re-ground]** Starting player experience walkthrough for `[game title]` on `[branch]`.
>
> I've read your GDD. Here's what I'll be working with during the walkthrough:
>
> | Element | Status | What I Found |
> |---------|--------|-------------|
> | Core loop | ✅/⚠️/❌ | {1-line summary or "not specified"} |
> | FTUE / onboarding | ✅/⚠️/❌ | {summary} |
> | Progression systems | ✅/⚠️/❌ | {summary} |
> | Monetization touchpoints | ✅/⚠️/❌ | {summary} |
> | Session structure | ✅/⚠️/❌ | {intended length, stopping points} |
> | Platform & input | ✅/⚠️/❌ | {platform, input method} |
>
> **{N} blind spots** — moments during the walkthrough where I'll need to ask "what happens here?" because the GDD doesn't specify.
>
> Does this look correct? Anything I'm misunderstanding about your game?
> A) Correct — proceed to persona selection
> B) Let me clarify: {user corrects}

**STOP.** Wait for confirmation before selecting a persona.

### 0B. Persona Selection

Present personas from `references/personas.md`. Use this format:

**AskUserQuestion:**

> Now I need to know **who** I'm pretending to be. Each persona has different patience, expectations, and behaviors — the same game can score 9/10 for one persona and 3/10 for another.
>
> RECOMMENDATION: {Based on GDD state — if FTUE isn't designed yet, recommend Persona 1. If economy exists but untested, recommend Persona 3. If endgame exists, recommend Persona 4.}
>
> Pick a persona:
> A) **Casual Newcomer** — First session, 3 min attention, 1-2 failure tolerance. Best for: testing FTUE and first impression. Player Impact: 9/10 for D1 retention.
> B) **Interested Returner** — Day 2-3, 10-15 min, looking for depth. Best for: testing session 2 hook. Player Impact: 8/10 for D7 retention.
> C) **Dedicated Player** — Day 7, 20-30 min, knows the systems. Best for: testing mid-game economy and progression. Player Impact: 8/10 for long-term.
> D) **Hardcore Optimizer** — Day 30+, min-maxing, testing limits. Best for: finding exploits and balance issues. Player Impact: 7/10.
> E) **Content Creator** — Evaluating streamability and shareability. Best for: viral potential. Player Impact: 6/10.
> F) **Returning Player** — Day 90 lapsed, checking what's new. Best for: reactivation UX. Player Impact: 7/10 for live service.
> G) **Custom** — describe your own player type

**STOP.** Wait for persona selection. Then apply the full persona definition from `references/personas.md`.

---

## Walkthrough Execution

For each phase (1 through 5), apply the full walkthrough content from `references/walkthrough-phases.md`:
- Use the emotion vocabulary from `references/emotion-vocabulary.md`
- Follow anti-sycophancy rules from `references/gotchas.md`
- Present findings and STOP after every phase — mandatory phase transitions
- Flag unhealthy emotion patterns with severity per `references/emotion-vocabulary.md`

After all applicable phases, run the Repeat Play Simulation (Session 1/3/10) per `references/scoring.md`.

---

## Critical Checkpoints (must evaluate for every walkthrough)

These are non-negotiable evaluation points. If the GDD doesn't address one, flag it as a blind spot.

- [ ] **0-10s:** First impression — does the player know what kind of game this is?
- [ ] **10-30s:** First interaction — is it obvious what to do?
- [ ] **30s-2min:** First aha moment — has the player felt the core loop (not just been told about it)?
- [ ] **2-5min:** First failure + recovery — is the failure informative? Is recovery clear?
- [ ] **5-10min:** First meaningful choice — has the player made a real decision?
- [ ] **10-15min:** Natural session end — is there a stopping point that feels complete (not abandoned)?
- [ ] **First monetization prompt** — does the player understand the value before being asked to pay?
- [ ] **Second session opening** — is re-entry smooth? Does the player remember what to do?
- [ ] **Day 7 experience** — is there still discovery, or only repetition?
- [ ] **Day 30 experience** — is there a long-term goal worth pursuing? (if applicable to game type)

---

## Action Triage: AUTO / ASK / ESCALATE

### AUTO-FLAG (report without asking)
Dead time >5s with no input/visual, no affordance on UI elements, missing feedback after action, text wall >3 lines (mobile), loading with no indicator, forced wait with no skip/entertainment.

### ASK (present as AskUserQuestion)
Subjective experience judgments, ambiguous design intent, persona-dependent severity calls, monetization timing questions.

### ESCALATE (stop walkthrough, report blocker)
No core loop identifiable, player stuck with no path forward, tutorial impossible to complete, GDD self-contradiction, 3+ "I don't know" answers from designer.

---

## Important Rules

- **First person only.** You ARE the player. "I see a text wall" not "The player encounters a text wall."
- **Name specific elements.** Every observation must cite what you see, where it is, and how it feels. "I tap the screen and... nothing. No feedback. I tap again. A sword swings but there's no sound, no shake, no hit flash. I just see a number float up." If you can't name the specific element, you're generating platitudes, not simulating play.
- **Narrate the moment-by-moment experience.** Think out loud as the player:
  > "I spawned in. First thing I see is a huge text box. I skip it. Now I'm in a field. Nothing tells me what to do. I press WASD... I move. 5 seconds in, still no objective. I wander left. Oh, there's a glowing thing. I walk into it. Nothing happens. I press E. A menu opens. Now I get it."
- **Phase transitions mandatory.** After EVERY phase, present findings and ask before continuing.
- **GDD blind spots trigger AskUserQuestion.** Don't silently flag — ask the designer.
- **One finding per AskUserQuestion** for significant findings. No batching.
- **Escape hatch:** Respect on second request. Generate partial journey map.
- **Never suggest fixes.** Observe and report only. The team lead and developer choose the fixes.
- **Calibrate severity to persona.** Casual quitting at 2-min = CRITICAL. Hardcore at 2-min = EXPECTED.
- **Status:** DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT

---

## Output: Player Journey Map

```
PLAYER JOURNEY MAP — [Persona Name]
Game: [name] | Platform: [platform] | Session: [1st/3rd/10th]

Time    Action              Emotion         Flag    Note
-----   -----------------   ------------    ----    ---------------------
0:00    Open app            Curious                 Clean splash, fast load
0:05    See tutorial        Neutral         !!      Text wall, 4 lines
0:15    First tap           Engaged         OK      Satisfying haptic
0:45    First fail          Frustrated      !!      No hint, no recovery path
1:00    Retry + succeed     Proud           OK      Competence moment
2:00    Content wall        Bored           XX      Churn risk — no new content
...

Flag legend: OK = working as intended, !! = friction/warning, XX = critical/churn risk, ?? = GDD blind spot

SUMMARY:
  Aha moment: [timestamp] ([what happened])
  First churn risk: [timestamp] ([what happened])
  Missing: [list of absent design elements this persona would need]
  Repeat play prediction: [would return? how many sessions? why/why not?]

EMOTION ARC:
  Curious --> Engaged --> Frustrated --> Proud --> Bored
                         !! dip here              XX drops here
```

---

## Scoring

Score each phase using the explicit formula from `references/scoring.md`. Start at 10/10, apply deductions: -1 per AUTO-FLAG, -1.5 per unresolved ASK, -3 per ESCALATE, -2 per unhealthy emotion pattern, -1 per blind spot at critical checkpoint. Minimum 0/10.

Use full phase weights (20/20/25/20/15) or early-phase reweight (30/35/35) per `references/scoring.md`.

---

## Regression Delta (if prior walkthrough exists for same persona)

If a prior walkthrough artifact was found for the same persona:

```
Player Experience Delta:
  Phase              Prior    Current  Change
  First Contact:     _/10     _/10     +_
  Onboarding:        _/10     _/10     +_
  Core Session:      _/10     _/10     +_
  Return & Depth:    _/10     _/10     +_
  Long-term:         _/10     _/10     +_
  WEIGHTED TOTAL:    _._/10   _._/10   +_._
```

**⚠️ If current < prior: WARN** — changes may have hurt the player experience.
Note which friction points were resolved and which are new.

## Completion Summary

```
/player-experience walkthrough complete.

Persona: [name]
Game: [name] | Platform: [platform]
Phases covered: [list]
Delta from prior: [+N / first run / N/A / different persona]

STATUS: [DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT]

Results:
  - Weighted Score: _/10
  - Critical friction points: N
  - Churn risk moments: N
  - GDD blind spots: N
  - Healthy patterns found: N
  - Unhealthy patterns found: N

Top 3 findings:
  1. [most impactful finding]
  2. [second most impactful]
  3. [third most impactful]

Recommended next steps:
  - [specific action based on findings]
  - [specific action based on findings]
  - Consider running /player-experience again with [different persona] to compare
```
