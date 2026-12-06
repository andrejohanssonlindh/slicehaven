# Battles: two sides fighting, with or without you (B8c, then B8d ranged, then B9 magic)

*2026-12-06. The director: "a scene where two competing teams are attacking each other, without the player character necessarily having to be part of it. 6 secs per round. There are so many things that need to work for this to work well: multiple players, versus each other, AI on what to do. After that, ranged combat and then magic." This page is what was built and why. The rules in our words are [combat rules](combat-rules.md) (section 4, "Several fighters"); the duel is [combat](combat.md).*

## Try it
`/spike3d/?map=field`. Two bands camp 80 m apart (the Reeve's men in the west, brigands in the east). Tap the **war horn** by you → *Blow the war horn*. Both bands march out; when one sees the other, the battle starts. A strip at the bottom shows who is still standing (struck through when down), the round, and a short log. **Pause**, **Speed** (1×, 2×, 4×) and **Watch** (the view follows the battle; *Follow me* gives it back). When one side is left, **OK**. To see it again: Game → New game.

## The pattern check
- **Several fighters in the rules** fits the combat pattern: B8c was always in the plan, and `Fight` was plain data meant to grow. Built as sub-fights in `core/combat.ts`.
- **How those nobody steers choose** fits the fighting styles: two new conditions files and two new styles, and two keys on existing choices. No new engine.
- **Who is at odds with whom** is new, but small: *bands* in the map file, the way a culture or places are. A person says `"band": "brigands"`; the map says `"bands": { "reeve": { "foes": ["brigands"] } }`.
- **A battle starting by itself** fits perception: band members look for their foes the way they look for the hero, and a world part (`engine3d/world/battles.ts`) starts the battle on a sighting.
- **The battle on the page** is a new page part (`src/spike3d/battle/`), beside the duel's, using the same rules and fighters.
- **The horn** is a kind of thing and a verb with a noise; the bands' schedules listen for it (`"heard": "horn"`). All existing patterns.

## The rules (sub-fights)
- A fight now holds **sub-fights** (`Fight.melees`): each is one fighter against one to four of another side, with the side attacking in it. Someone is in one at most.
- **Coming into reach** (after everyone's moves): of a foe already in a sub-fight, you **join** it on your side's role, no roll, if your side is the many there (or it's one on one) and fewer than four. If your side is the lone one there, you **draw that foe off** into a new sub-fight of your own (Reaktion). In reach only of free foes, you open a new one with the nearest (Reaktion).
- **Outnumbering**: two or more against one get **+1D6 on every roll** in that sub-fight (attack and defence).
- **Several attack one**: each strikes; the lone one makes **one defence roll** that holds against every blow; the highest attack decides whether the roles turn.
- **One attacks several**: strike one of them (the others don't roll; *the many strike back next round*), or **all of them** (the group attack: one roll against each one's defence, −1D6, +1 fatigue; an *Outmanoeuvring* weapon has no −1D6). Any defence that holds turns the roles.
- **Yielding in a battle** takes only that one out (weapons laid down); the others fight on. The fight is over when one side is left.
- Retreating takes you out of your sub-fight.
- **Latecomers join** (2026-12-06): each round, anyone of the battling bands who has come within 45 m of someone in it (still marching up when it began, or slow to answer the horn) joins on their side, before any plea is answered. Before this, a battle could start with two brigands who gave up at once while their friends were still on the way.

## Who does what (the fight minds)
- New conditions: `outnumbered` (alone against two or more), `outnumbering`, `alone` (the last of your side standing), `fewer` (your side has fewer standing).
- `closeIn` takes `"pick"`: `nearest`, `help` (a foe a friend is already fighting, to make it two against one) or `free` (a foe nobody is on).
- `strike` may weigh `group` (only offered against two or more); alone against several, the plain blow goes to the most beaten of them.
- A style says whether it lets a foe yield (`spares`; the gladiator doesn't). In a battle the foe's style answers an offer to yield.
- New styles: **soldier** (`job-soldier`: helps friends, swings at all when outnumbered, gives up only when alone and hurt), **guard** (`job-guard`, a soldier who is easier to talk down), **brigand** (`job-brigand`: brave in numbers, quick to break when the numbers turn).

## Time
- **A round is 6 seconds** (the director, 2026-12-06; `ROUND_SECONDS` in `core/combat.ts`). A battle plays a round over 6 real seconds at 1×: everyone walks at once, then the blows fall sub-fight by sub-fight. The duel still steps round by round on your choice. The effects' tick (fire spreading) still runs every 4 s: see Q55.
- While a battle lasts the world waits, as in a duel (the clock, everyone else), but the hero walks on and can watch.

## Known gaps (next)
- ~~The hero can't join a battle yet.~~ Built 2026-12-06, see *Joining a battle* below.
- Those knocked out in a battle wake later and, still in their band, may start it again on sight. Those who yielded are out of the quarrel for good (saved).
- With vision on, a battle far off is in the dark until you walk nearer (Watch moves the view, not your eyes).

## Joining a battle (B8e, 2026-12-06)
- **The battle panel has a button per side: *Join the Reeve's men*, *Join the brigands*.** You must be within 50 m of someone in it. At the next round's start the battle moves to the fight panel, and you fight on that side.
- **One foe in focus**: the cards, the bubble and your moves are about them. It's the one you're crossing blades with; free, the one you tapped (tap a foe to face them), else the nearest. When they fall you face the next.
- Everyone else chooses by their own style, as when you watch. What they do among themselves plays quickly without dice, and their walking isn't told; what touches you is rolled out as in a duel.
- **Offers to yield:** one who faces you asks *you* (*Let Djeri yield* under Other); the others answer each other by their styles.
- Latecomers still join, round by round.
- **Get away** (Other, when free and the focus is more than 12 m off) leaves the battle. It goes on in its panel without you, and you can join again.
- **Under the hood:** your side is numbered 0 while you're in it, as in a duel (`swapSides` in `core/combat.ts`). Getting away takes you out of your sub-fight (`withoutFighter`) and gives the old numbering back.
- **Not yet:**
  - You can't be the one who starts a battle by attacking a band member: talk's *Fight* is still a duel.
  - If you die, the battle stops with you (the end of the game).

## Leading your side (B8f, 2026-12-06)
The director: "both semi-independent allies and the ability to steer everyone on your side, and in between". In a battle you joined, the **Allies** tab (*Your side* on a wide screen) sets how each one on your side is led. You can set everyone at once or each person alone, and it holds from the next round.

| Way | What they do |
|---|---|
| **Own lead** (the default) | Their own fighting style, as when you watch. |
| **Orders** | A standing order on top of their style. What the order doesn't say (how to strike, when to give up) is still theirs. |
| **Steer** | You pick their moves. After your own move, the panel acts for each steered ally in turn: their card, their foe, their moves, their name in the header. Then the round is played. When blades cross mid-round, those whose blades crossed pick their tactic again. |

The orders (`content/combat/orders/`, one file each, lines put in front of the style by `withOrder`):
- **Attack!** Shoot or cast if you can, else run in where a friend is outnumbered.
- **At my foe.** Shoot, cast, run and strike at the foe *you* are facing.
- **With me.** Go for a foe who comes within 6 m of you, keep within 4 m of you, shoot from there.
- **Hold here.** Don't move: fight who comes, nock and shoot from where you stand.
- **Fall back.** Break off if you can and come back to you, else step away from the nearest foe.

The new choices for minds are in `does/orders.ts`: `guard`, `stayNear`, `fallBack`. A line with `"at": "target"` on `shoot`, `cast`, `closeIn` or `strike` goes for the foe the order names.

**Not yet:** orders for a band you watch; giving an order to the other side (making demands is still one foe at a time).

## Ranged and magic
Next, in this order (the director): [ranged](ranged.md) (first slice built the same day: archers on both sides) and then magic ([the proposal](magic.md), Q53 taken as agreed: fire first). Each will be tried on this same field: archers on both sides, then a hedge witch.
