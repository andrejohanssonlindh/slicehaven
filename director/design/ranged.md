# Ranged combat: bows, crossbows, throwing (B8d)

*2026-12-06. After battles ([battles](battles.md)), the director asked for ranged combat, then magic. The rules in our words are [combat rules](combat-rules.md) section 3; this page is what was built and why.*

## Try it
`/spike3d/?map=field`, blow the war horn. Each band now has two archers (the Reeve's men war bows, the brigands short bows). They shoot from the back while the others close in, and when someone comes at them they step back, then drop the bow and draw a dagger. Arrows fly across the field. A miss sticks in the ground for a while. The log says who shot whom, and whether the arrow went wide or was dodged or blocked.

## The pattern check
- **Shots in the rules** fit the combat pattern: a **ranged phase** in `resolveRound` before the melee, as in the book. A shot is the same kind of log line as a blow, and lands through the same code (where it hits, the damage, the wound, what falls).
- **Distance, bands and cover** are pure rules in `core/ranged.ts`, with no fight in them.
- **What stands in the way comes from the world.** A kind of thing that stops the eye (a trunk, a boulder, a house, a tall wall) stops an arrow. A kind with `cover` (new property: low wall 8, cart 8, hay 4, bush 4, fence 2) covers whoever stands just behind it (`core/world3d/cover.ts`). The fight gets this as a function (`FightRules.lineOf`), so the rules don't know the 3D world.
- **Archers' minds** are four new choices (`content/combat/does/ranged.ts`). Their lines (`content/combat/ranged-lines.ts`) are added at the top of every style. They do nothing without a ranged weapon in hand, so anyone who picks up a bow can use it.
- **Bows in the world** are kinds of weapon with models (short bow, war bow, longbow, light and heavy crossbow, throwing knife, throwing axe, javelin), and a new way of holding (`bow`: held out at arm's length, upright).
- **Arrows in flight** are looks only (`engine3d/world/missiles.ts`).

## The rules as built
- **Bands from metres** (Q45): adjacent up to 2 m (no shooting), short to 10 (difficulty 6), medium to 25 (10), long to 50 (14), very long to **100 m** (18; our number, the book says "across a battlefield"). A weapon reaches as far as its band in the table.
- **To hit:** the weapon skill against the **higher** of the difficulty and the target's defence. A tie hits. Every 5 over is an advantage, spent on more damage as in melee.
- **On the difficulty:**
  - the target is in a melee: +4;
  - the target ran this round: +4;
  - cover just before the target: the kind's `cover` (the highest on the line, not the sum);
  - the target's shield: its cover value, always;
  - wind, past short range: from the weather (a fresh breeze +2, a strong one +6, a gale +8, a storm makes it impossible);
  - size: a fighter may carry it, not filled in yet.
- **Defence:** a dodge, or a block with the shield's bonus against shots. Someone busy in a melee who defends against a shot pays **+1 fatigue** (defending outside their own phase).
- **Side actions:**
  - **Aim:** +2, or +1D6 with *Easy aim*.
  - **Nock:** a bow, no roll.
  - **Load:** a crossbow, a roll against its *Reload* X. Under 3 advantages it costs the main action too.
  - A bow with *Bågpil* can nock as part of the shot for 1 fatigue; with *Snabbskjuten* for nothing.
- **Order:** those who shoot take their side action and shoot first, quickest first (Reaktion when two or more shoot). A hit counts at once. **Then** everyone else moves, so someone charging an archer is shot at on the way in. Only the free shoot (nobody in a melee).
- **Thrown weapons** leave the hand and lie where they land: at the target's feet on a hit, a few metres past on a miss.
- **Drawing a blade with a bow in hand lets the bow fall** (it lies there and can be picked up). The map's people now carry their sheet's sidearm.

## You shooting (second slice, same day)
Take a bow, crossbow or throwing weapon from the arena's rack (or carry one) and start a fight. While you're free with it:
- **Offensive** is one button, **Shoot** (or **Throw**), with your dice. On easy it says what you must beat.
- The **side action** offers **Nock an arrow** (or **Load**, a crossbow's roll) or **Aim**, picked to go with the shot. **Only that** plays the side action alone.
- The log says the difficulty and why ("against 14 (long range, 32 m, behind cover +8)"), then the dodge or block. The rest reads like a blow.
- Once they reach you, it's a melee as before: draw a blade, or swing the bow.

## Not yet (noted)
- In a duel you shoot at your one foe. Picking a target among several waits until you can join a battle.
- No arrow counts (quivers never run out); no magazines (the dwarven Krell-spaz).
- A miss into a melee doesn't hit someone else.
- Brigands don't throw their knives and axes yet (throwing works in the rules; nobody's mind does it).
- Shooting while running, mounted shooting, the eye-lost penalty on shots.
- The motion for a shot borrows the thrust.
