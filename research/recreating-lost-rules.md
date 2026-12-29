# Recreating the lost rules of ancient games

Dec 29, 2026

No one can recover these rules with certainty. What can be done is to rule out bad reconstructions and build playable rules that fit the surviving evidence. This document does that for five games.

| Game | How much is known | Rules offered here |
| --- | --- | --- |
| Later Twenty Squares | Most: an ancient text, over a hundred boards | A race for five pieces a side |
| Senet | A fair amount: boards, tomb scenes, religious texts | Five pieces, swapping captures, safe pairs |
| Fifty-eight Holes | The route and the linked holes, little else | A race with setbacks, plus an optional duel rule |
| Shahr-i Sokhta | The board, 27 pieces and four dice | The excavated set’s published proposal, partly tested |
| Mehen | Least: the board, lions and marbles | A guessing race to the snake’s head |

Each rule below is marked with its basis:

- **Evidence**: supported by ancient objects, images or texts.
- **Scholar**: a researcher’s published interpretation.
- **Choice**: made for this document so the game can be played.

## Techniques that have recovered ancient rules

| Technique | Where it worked | What it can and cannot show |
| --- | --- | --- |
| Reading ancient texts | Irving Finkel read a [Babylonian tablet of 177–176 BC](https://csclub.uwaterloo.ca/~pbarfuss/On_the_Rules_for_the_Royal_Game_of_Ur.pdf) as rules for Twenty Squares | The strongest evidence, but the tablet leaves out the route and captures |
| Checking translations | A 1732 record of the Nordic game tablut was mistranslated as “except the King” instead of “likewise the King”. [Correcting it](https://aagenielsen.dk/LinnaeusPaper-Longer.pdf) fixed a lopsided game | Shows how one wrong word can mislead reconstructions for generations |
| Comparing related games | Ludus latrunculorum, a Roman game, was [compared with documented games](https://cris.maastrichtuniversity.nl/ws/portalfiles/portal/221344302/Giannini-2024-Computational-Approaches-for-Recognising-and.pdf) such as seega and kharebga | Gives realistic candidates, but the comparison games may be centuries younger |
| Studying images and objects | [Hand positions in Egyptian tomb scenes](https://more.bham.ac.uk/birminghamegyptology/wp-content/uploads/sites/54/2024/09/masters_mehen_final.pdf) suggest guessing in Mehen | Good for equipment and gestures, weak on exact rules |
| Studying wear | Wear on a Roman stone from Heerlen was matched to [the lines pieces were pushed along](https://www.cambridge.org/core/product/E5644BD43F8A5DC86DD1183A3E645ED9) | Physical evidence of play, but needs a worn board |
| Computer self-play | The Heerlen team tried 130 rule sets, 1,000 rounds each, and nine fitted the wear | Rejects rules that do not work. It cannot prove the ones that do |

The Digital Ludeme Project set out the [tests a reconstruction should pass](https://arxiv.org/pdf/2101.10066): a sensible length, fairness to both sides, few draws and room for skill. It also asks that the rules fit the time and place.

The same project lists failures. One 1918 reconstruction of a Roman game was accepted for almost a century before someone noticed it could loop forever.

Wear studies could not be applied here, because they need the original boards. The other techniques were applied using published descriptions.

## Senet

### Attempts so far

- **Gustave Jéquier** made the first modern rules [in the 1930s](https://en.wikipedia.org/wiki/Senet), from boards and tomb pictures.
- **Timothy Kendall** and **R. C. Bell** published the versions most modern sets use. In Bell’s version captured pieces leave the game.
- **Peter Piccione** used religious texts to explain the special squares and [the exit throws](https://piccionep.people.charleston.edu/piccione_senet.pdf).
- **Walter Crist** traced how the [last squares changed over time](https://egittolizzando.altervista.org/wp-content/uploads/2022/05/Passing-from-the-Middle-to-the-New-Kingdom-A-Senet-Board-in-the-Rosicrucian-Egyptian-Museum.pdf). Square 28 always shows three of something and square 29 always shows two.

The main weakness is that these versions mix sources more than a thousand years apart.

### Rules to play today

These follow New Kingdom Egypt, about 1550–1070 BC.

| Rule | Basis |
| --- | --- |
| 30 squares in three rows of ten, walked in an S shape | Evidence |
| Five pieces each | Evidence |
| Pieces start alternating on squares 1 to 10 | Scholar |
| Throw four two-sided sticks. Count the marked sides, and none counts as 5 | Evidence for sticks, scholar for values |
| Throws of 1, 4 and 5 give another throw | Scholar |
| Landing on a lone enemy piece swaps places with it | Scholar |
| Two adjacent pieces of one side cannot be hit. Three in a row cannot be passed | Scholar |
| If no forward move is possible, move a piece backward to an empty square | Scholar |
| Every piece must stop on square 26. A 5 takes it off from there | Scholar |
| Square 27, the water, sends a piece back to square 15, or the nearest empty square before it | Scholar |
| Square 28 needs a 3 to leave, 29 needs a 2 and 30 needs a 1. Pieces there are safe | Evidence for the 3 and 2 marks, scholar for the rest |
| First to bring all five pieces off wins | Scholar |

### What testing showed

Safe pairs turned out to be essential. With them, a five-piece game takes about 180 throws. Without them it takes about 410, because pieces keep swapping back and forth.

The worst version tested used seven pieces, sent hit pieces back to the start and had no safe pairs. More than a quarter of those games were unfinished after 3,000 throws. That does not prove the Egyptians used safe pairs, but something had to stop the game stalling.

## Mehen

### Attempts so far

Early Egyptologists proposed racing the lions along the snake. Kendall and Bell borrowed from a Sudanese game called Hyena, which uses dice and a return journey.

James Masters [reviewed all of these](https://more.bham.ac.uk/birminghamegyptology/wp-content/uploads/sites/54/2024/09/masters_mehen_final.pdf) and found problems:

- The lions, typically 70 mm long, are too big for the spaces.
- The fullest ancient picture of the set shows no dice or sticks.
- Six players racing six marbles each would take many hours.

He argues that players hid marbles in a fist and the opponent guessed how many. Several tomb scenes show closed fists held out to an opponent. He does not give full rules, and says the lions’ role is unknown.

### Rules to play today

| Rule | Basis |
| --- | --- |
| Two players race along the snake from tail to head | Scholar |
| Each has six marbles: one runs on the track and five stay in hand | Evidence for sets of six, scholar for the split |
| On your turn, hide one to five marbles in a fist. Your opponent guesses the number | Scholar |
| Wrong guess: your runner moves that many spaces | Scholar |
| Right guess: your runner falls back that many spaces | Choice |
| Each player starts with three lions. Give one up to cancel a fall | Evidence for the count (three lions, three lionesses), choice for the use |
| Use a track of about 40 spaces | Choice: surviving boards vary |
| First to reach the head wins | Scholar |

### What testing showed

A game on 40 spaces takes about 34 turns, and good guessers beat careless ones about 62% of the time.

One result supports Masters’ idea. In the plainest version, where a right guess simply stops the move, ideal play gives right guesses about 31% of the time and favors hiding three to five marbles. Masters reports from real play that people leaned toward higher numbers and that about one in three felt entertaining.

A harsher lion rule, which sent the runner back to the tail after three right guesses, was dropped. On a 70-space board some games ran to nearly 1,000 turns.

## Fifty-eight Holes

### Attempts so far

- **Howard Carter** (1912) gave the route still [considered most likely](https://awdl.dlib.nyu.edu/isaw/isaw-papers/22-4/). Each player has five pegs on their own side of 29 holes, and both race to the large hole at the top. He read the lines joining holes as forced retreats.
- **Flinders Petrie and Guy Brunton** (1924) thought the pegs mixed across all the tracks.
- **Irving Finkel** and others compared it to Snakes and Ladders. He suggested that boards with lines crossing between the two sides made players interact more.
- **Walker** (2011) and **Gurevich** (2017) proposed blocking and other contact rules, because the basic race can feel dull.

On Egyptian boards, lines join [holes 6 and 20, and holes 8 and 10](https://gusandco.net/wp-content/uploads/2024/08/herding-with-the-hounds-the-game-of-fifty-eight-holes-in-the-abseron-peninsula.pdf). Holes 15 and 25 carry the sign for “good”. Boards from Anatolia and Azerbaijan have lines crossing between the two sides instead, so rules probably differed by region.

### Rules to play today

| Rule | Basis |
| --- | --- |
| Two players, five pegs each, 29 holes a side and a shared goal | Evidence for the board and pegs, scholar for the route |
| Start under the palm, go down the middle and around the edge to the top | Scholar |
| Throw four sticks for 1 to 5, as in Senet | Choice: the ancient dice are unknown |
| Holes 15 and 25 give another throw | Evidence for the “good” sign, scholar for the effect |
| Landing on hole 20 drops you to 6. Landing on 10 drops you to 8 | Evidence for the lines, scholar for retreats |
| One peg per hole, and an exact throw to finish | Choice |
| First to bring all five pegs home wins | Scholar |

**Optional duel rule (choice).** Drop the 10-to-8 retreat. Instead, landing on hole 8 or 10 while an enemy peg sits in the matching hole on the other side sends that peg back to the start. This is a modern addition inspired by the crossing lines, not an ancient rule.

### What testing showed

The lines matter for skill. With no linked holes, a player who plans beats a random one only 65% of the time. With Carter’s retreats that rises to 93%, because good players steer around the traps.

The duel rule keeps the skill level at 93% and adds about five hits a game. It lengthens the game from about 134 throws to 150.

## Twenty Squares, Ur and Shahr-i Sokhta

### Attempts so far

Finkel’s tablet names five bird pieces, each with [its own throw](https://csclub.uwaterloo.ca/~pbarfuss/On_the_Rules_for_the_Royal_Game_of_Ur.pdf): Swallow 2, Storm-bird 5, Raven 6, Rooster 7 and Eagle 10. Landing on a marked square is good and missing it is bad. The route and the capture rule are Finkel’s own additions, and he says so about the route.

For the older Ur board, scholars disagree on [the path](https://www.tradgames.org.uk/games/Royal-Game-Ur.htm):

- **Bell**, followed by Finkel: 14 squares. This is the path in your app.
- **Masters**: 16 squares, which puts a rosette on every fourth square, just like the later board.
- **H. J. R. Murray**: 27 squares, going out and back.

Testing counts against Murray’s path. With seven pieces it takes about 820 throws, against 174 for Bell’s and 233 for Masters’. Both shorter paths are fair and playable.

### Later Twenty Squares: rules to play today

| Rule | Basis |
| --- | --- |
| Five pieces each | Evidence |
| Enter along your own four squares, then join the shared lane of twelve | Evidence for the board, scholar for the route |
| Throw 0 to 4, as at Ur | Choice: the tablet uses knucklebones |
| Landing on an enemy piece in the shared lane sends it back to the start | Scholar |
| Marked squares, every fourth step, give another throw and are safe | Evidence for the marks, scholar for the effect |
| An exact throw takes a piece off, and first to clear all five wins | Choice for the exact throw, scholar for the goal |

A game takes about 142 throws, shorter than Ur. Making the marked squares safe or unsafe changes almost nothing, so that detail can be decided by feel.

**Tablet version for two enthusiasts.** Give each piece a bird’s name and let it enter only on its own throw. Each time a piece passes a marked square without landing, pay a token into a pot. Landing on one takes tokens out. This follows Finkel’s reading more closely but has not been tested here.

### Shahr-i Sokhta

Sam Jelveh and Hossein Moradi assigned roles to the 27 pieces using the Ur game and [probability models](https://www.sciencealert.com/lost-rules-to-one-of-the-oldest-board-games-may-at-last-be-known), then had 50 people try the result. Their proposal, [as reported](https://gigazine.net/gsc_news/en/20241226-shahr-i-sokhta-game-of-twenty-squares/):

1. Each player has ten runners and two blockers. Three star pieces mark safe squares.
2. Throw a four-sided die, 1 to 4, and move a runner. Landing on an enemy sends it back.
3. A 3 may move a blocker instead, to clear your start or knock out an enemy.
4. A 1 or 4 cannot bring in a runner while a blocker stands on your start.
5. Reaching a safe square gives another throw.
6. First to bring all ten runners through the snake’s head wins.

The piece roles are inferred, not proven. The basic race, without blockers, was tested here and works: about 250 throws, with no advantage to going first. Published summaries disagree on some details, so the authors’ full paper should be checked before building this one.

## How the rules were tested

A computer played 5,000 games of each version between two players who look one move ahead. Another 5,000 set that player against one choosing at random. A larger gap between them means decisions matter more.

| Version | Typical length (throws or turns) | First player wins | Planner beats random |
| --- | --- | --- | --- |
| Later Twenty Squares, chosen rules | 142 | 50% | 99% |
| Senet, chosen rules | 179 | 49% | 71% |
| Senet, no safe pairs | 407 | 49% | 77% |
| Fifty-eight Holes, chosen rules | 134 | 53% | 93% |
| Fifty-eight Holes, with duels | 150 | 52% | 93% |
| Shahr-i Sokhta, basic race | 247 | 51% | 100% (rounded) |
| Ur, Bell’s path | 174 | 51% | 99% |
| Ur, Murray’s path | 819 | 50% | 100% (rounded) |
| Mehen, chosen rules, 40 spaces | 34 | 54% | 62% (ideal mix against uniform guessing) |

Win rates carry a margin of about 1.4 points. Mehen’s small first-player edge can be removed by giving the second player a final turn.

The [test script](lost-rules-tests/simulate.js) and its [full results](lost-rules-tests/results.txt) are in this folder.

These tests show which rules make a working game. They do not show which rules were ancient, and the simple computer players are weaker than an expert.

## Sources and limits

Sources are linked where they are used. The most useful are Masters on Mehen, the Cambridge and NYU papers on Fifty-eight Holes, Finkel on the tablet, Piccione on Senet and the 2026 Heerlen study.

- Kendall’s 1978 Senet book and Finkel’s 2020 paper on Fifty-eight Holes were not available online. Their ideas come from later descriptions. Senet’s safe-pairs rule, extra throws and exit details need checking against Kendall.
- The Shahr-i Sokhta paper itself could not be opened, so its rules come from news reports and the makers’ website.
- The best next check is human playtesting, followed by asking a specialist to review the Senet and Fifty-eight Holes rules.
