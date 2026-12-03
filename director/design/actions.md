# Actions on things and people: the frame (B3)

*2026-11-02. **The frame and the order of slices are agreed** (Q33); the details get settled as each slice is built. Written from the director's notes of [the same day](../vision/2026-11-02-director-notes-2.md). The point: build a frame that every later action plugs into as data, so the first version can do 10–20 % of what's wanted and the rest is added one file at a time.*

## Built (B3a, 2026-11-02)
- **Where:** the pipeline is `core/world3d/actions.ts` (`offers`, `perform`, `libraryProblems`); the data is `content/actions/`: `verbs/` and `gates/` (one file each, found by themselves) and `facts.ts`. The world runs it (`SpikeWorld.act`, `offersFor`, `tapped`); the page shows it (`src/spike3d/actsheet.ts`). Tests: `tests/actions.test.ts`, `e2e/spike3d-act.e2e.ts`.
- **Verbs:** *light* (any `fire`: an easy Survival roll, +4 in the rain out of doors, 10 minutes), *put out* (no roll, a minute), *sit* (anything whose kind has a `seat` height: stool, bench, inn bench, bed), *make a fire here* (on the spot you stand on: not indoors, not among the houses).
- **Skill hooks** from the library are offered next to the verbs, on the kind's chain (search a footlocker, climb a tree…), rolled with your best fitting skill. Their sayings and flags happen; moods and kept advantages wait for people (B3d). Social tries and hidden reads aren't offered on things yet.
- **Gates:** `state` (hides the offer: no "light" on a lit fire), `place` (facts that must or must not hold: `indoors`, `raining`, `inSettlement`, `dark`), `owner` (**a stub: always allowed until B3c**).
- **Outcomes:** set a state, a flag (saved), a line said, minutes passing (only the hero's actions move the clock), make a thing (a campfire), sit.
- **People act through it too:** the `tendfire` behaviour lights a house's fire at dawn with `verb:light`, rolling with their own sheet (B4: `SpikeWorld.doerOf`). A roll can name a fitting attribute (`attr`) that anyone without the skills uses at −2D6, as the rules allow. `world.recentActs` keeps the last things done, by anyone.
- **"Among the houses"** is worked out, not drawn: three or more houses within 20 m. A map with a palisade can make it sharper later.
- **On the page:** tap a thing (or near it) → a sheet with its look and what can be tried; choosing walks you up to it and does it, with the dice. Tap the hero → *where you stand* (make a fire). Walking gets you up off a seat. A seat is sat on facing its own front (a stool by a table may face away from it: to tune).
- **The hero who acts** is the character open in the creator, if it has skills yet; otherwise the default shepherd.

## Built (B3d, first slice, 2026-11-03)
- **Talking is the frame's social resolve:** `core/world3d/talk.ts` (`talkOffers`, `talk`, `moodOf`, `patienceLeft`) gives the 2D skill map's rules (`core/scene.ts` `attempt`/`apply`, `core/skillweb.ts` `expandObject`, `situation`, `readPerson`) a person of the map and a memory (`TalkMemory`, saved). No new social rules: the hooks, moods, patience, relations and leanings are the ones we had. No fitting skill: Presence at −2D6.
- **The world:** `tapped` returns `{ person }`; `talkingWith` holds them still, facing the hero; `talkPerson`, `talkTo`, `portrait(renderer, id, px)` (their body rendered close up from the world as it is, at 88 px: Q39). What is offered is only what has an opening (`HookDef.opens`, [openings](talk-openings.md)). The page: `src/spike3d/talksheet.ts`. Tests: `tests/talk.test.ts`, `e2e/spike3d-talk.e2e.ts`.
- **Not yet:** people talking first. (Leave and lending came with B3c and B3b; social conflicts and opposed rolls on 2026-12-03, below.)

## Built (B3d, social conflicts, 2026-12-03)
- **Arguing a thing is yours, and threatening for it, are now social conflicts:** three rounds of opposed rolls against the person's **own sheet** (B4), in Control, with the 2D rules of `core/social.ts` unchanged. Round 1 you lead (pick a skill, they answer with one that fits and that they have), round 2 they lead (shown before you answer), round 3 you again. A skill used again costs −2D6; the locked roll (Presence for an argument, Physique for a threat) must be made once, so the last round forces it.
- **The footing:** an argument counts their liking (mood, how their people see yours, what they lean to, kept advantages, which are spent); a threat counts nerve (afraid +2 Control, bold −2). Something dear to them costs more Control to win (2, +1 a step of worth).
- **The end:** they spend their Control lowering yours; 2 left (or the dear price) and it's yours to keep. Lost: an argument costs a step of their liking; a threat two, and it is answered as the culture says. A threat that works still costs a step. **Let it drop** (or walk off) and it's lost, unanswered.
- **Where:** rules `core/world3d/argue.ts`; data `content/arguments/` (`claim.ts`, `demand.ts`: one file each, keyed by the talk offer); started and settled in `talk.ts` (`settleArgument`); the world holds the one under way (`world.talking.argument`, `argumentChoices`, `argumentTheirs`, `argumentRound`, `dropArgument`; not saved); the page shows the round, your skills with their pools, both rolls (theirs written, not thrown), who won it and their retort. Tests: `tests/argue.test.ts`, `e2e/spike3d-argue.e2e.ts`.
- **Not yet:** other talks as conflicts (pressing about a lead, asking leave, bargaining); what extra Control buys (secrets, a hold over them); their sheet against the single rolls (those still go against a difficulty).

## Built (B3c, 2026-11-03)
- **Where:** rules `core/world3d/standing.ts` (owners, the scale, fading, consequences, who you are, word spreading); the owner gate `content/actions/gates/owner.ts`; cultures `content/cultures/` (one file each; a map names its own with `"culture"`, else `country`); tempers and fearsome marks `content/people/temper.ts`; answers are behaviours `does/confront.ts`, `does/fetch.ts` under the condition `when/answering.ts`. The world runs it (`SpikeWorld.witness`, `checkTrespass`, `gossip`, `whoseAt`, `standing`). Tests: `tests/standing.test.ts`, `e2e/spike3d-owners.e2e.ts`.
- **Owners:** what stands in a house is its household's (whoever has it as `home`); outdoors among the houses, the town's; the wild, no one's. **Not a wrong:** the household; **leave** (asked in talk: *Ask {name} if you may make yourself at home*; yes if they like you, no if they're cross, else a persuading roll; lasts until midnight); at the inn **a room for the night** (the house's `welcome.ask`; yes unless the keeper is wary of you; no money changes hands yet); what **the room** welcomes (a room kind's `welcome`: the taproom lets anyone in and sit 6–24, shops 8–19; guest rooms, landing, homes nothing); what the **town lets anyone do** (walk its streets, sit on its benches, light its torches).
- **A wrong is never blocked.** Each verb's owner gate says what kind of act it is (`act`: sit, use, meddle; move, take, steal, harm wait for B3b). **Being in a room that isn't open to you** is a wrong too (`enter`), for whoever sees you there, once a visit. Whoever **sees** the hero at that moment (B5) moves their view by its weight: the culture's number for the act, in full for the owner, half for a bystander, 0.6 for the town's things.
- **The scale** (Q38): one number per person, −100..+100, saved with the map (save v5). The talk rules' mood is a band of it (a step every 20). A talk that moves their mood moves the scale by a step, **scaled by the roll's advantages** (each a third more: nine is four times). **It fades** toward nothing by the culture's points a day (Q44: country folk, one; being fetched for is forgotten in about six weeks).
- **Consequences** (the country culture, a first guess): grumble at −5 (watch you), scold at −20 (walk up to you), fetch the guard at −40 (walk to the nearest guard, else a neighbour, and tell them: they come to you, taking the fetcher's word nearly in full), fight at −65 and hunt at −90 (both walk up and square up until there's combat). Each says a line, shown with what you did.
- **Who you are** (each witness sizes you up, `sizeUp`): how their people see yours moves the points (5 a step: a tirak meets a scolding sooner among country folk); **rank** later (nobility: 20 points); **fear** later (15) and changes what they do. **How dangerous you look:** your physique, +4 a fearsome mark (scars, a frightening or grotesque look), +3 a weapon shown (none until items), against their **nerve**: their physique +3 a point of **temper** (tirak 3, dwarf 1, a guard +2). Six past their nerve and they're afraid (a trukh frightens a farmer, not a tirak). **Fight or fetch:** each step can say what the bold and the afraid do instead. The bold (temper 2 up) square up where others fetch the guard; the afraid fetch help where others square up, and keep their distance (stare) rather than walk up to scold.
- **Word spreads:** two people standing within 2.5 m talk of you, once an hour a pair; each takes in half of the other's view where it is stronger than their own.
- **Whose is this:** stepping into a house or another room of it says whose it is, the room, and whether it's open to you; a tapped thing says it too. On easy with the household's names, else "someone's house".
- **On easy:** after a wrong, who saw it and by how much ("Seen by the guard −13"); in talk, their number.
- **Not yet:** value against the owner's wealth, importance, weapons shown (with items, B3b/B6); witnesses who only hear; the people's own wrongs; paying for a room (money).

## Built (B3b, first slice, 2026-11-03)
- **Where:** rules `core/world3d/carry.ts` (sizes, loose things, how far a thing has gone, worth); gates `content/actions/gates/hands.ts` (`hands-free`, `holding`, `size`, `small`); verbs `pick-up`, `slip-away`, `put-down`; facts `bulky`, `watched`; sizes and values on the kinds (`size`, `value`, `importance` on `ThingDef`; furniture's in `content/things/kinds/furniture.ts`). The world: `SpikeWorld.carry` (saved, v6), `holding`, `checkCarry`; loose things are drawn where they lie, the held one in the hero's arms. Tests: `tests/carry.test.ts`, `e2e/spike3d-carry.e2e.ts`.
- **Sizes:** pocket (herbs), bag (a basket), in the hands (stool, broom, keg, sacks, kindling, pallet, footlocker, nets, a hay bale), heavy (tables, benches, beds, the anvil, the loom, the counter…: offered, and too heavy alone). No size: part of the room (hearths, shelves, pegs). Until B6 everything is held, one thing at a time; held openly, you walk at 70 % and can't sit, light a fire or pick up another.
- **Outcomes:** `{ carry: 'open' | 'hidden' }` (pick it up), `{ putDown: true }` (half a metre in front of you, turned your way). A verb can be `unseen`: done well, its wrong goes unanswered.
- **The wrong is where it goes**, not the picking up: about its room, nothing; into another room of the house, *move*; out of it, *take*, for whoever sees it cross. Once out, its **household recognise it** whenever they see you with it (once each). Held out of sight, never.
- **Steal unseen** (*Slip the {name} away unseen*): pocket or bag size; sleight of hand (Agility at −2D6 without), easy, +4 bag-sized, +4 with anyone watching. Done well: no one answers, never recognised. Fumbled: you have it, and whoever was looking saw a theft.
- **Worth:** the act's weight × √(value ÷ what the owner's wealth calls a real loss) (country: poor 3, common 10, rich 60 coins), kept within 0.5–3, then +50 % a step of importance. Only for move, take, steal, harm. Wealth is read from the household's facets (`rich`, `poor`).
- **Leave** ("make yourself at home") now covers entering, sitting, using, meddling and moving, not taking (the culture's `leaveCovers`).
- **Not yet** (then): see the next section; outdoor things that can be taken (a hay bale in a yard) still wait.

## Built (B3b, the rest, 2026-11-04)
- **Through talk** (`core/world3d/talk.ts`, `aboutThing`): while the hero holds a thing of a household's, anyone of that household offers *Give the {thing} back* (no roll), *Ask if you may borrow it* (a friend says yes, someone cross no, else a coaxing roll against 10, two harder a step of their wariness and a step of the thing's worth), *Argue it is yours to keep* (persuading skills, against 14 the same way; fails, their mood drops a step) and *Threaten them into letting you keep it* (threatening skills against 12, +4 if they're bold, −4 if they're afraid of you; works, a step down; fails, two, and they answer as the culture says from where their view stands). Outcomes: `borrow` (a loan until 24 world hours on), `giveBack` (home, out of your hands), `given` (yours: no wrong to carry, never recognised).
- **Loans fall due** (`SpikeWorld.checkLoans`): not home by then, its household think of it as taken, seen or not ("The stool you borrowed was due back").
- **Giving back** (`returnedRegard`): a loan returned, +3; something taken and brought back, half of what they lost for it, up to 10; nothing more, so it can't be farmed.
- **Found things go home** (`SpikeWorld.findStrays`, condition `tidying`, behaviour `tidy`): a thing lying out of its home room, within 10 m of someone of its household, or of anyone who likes order (`content/people/order.ts`: dwarves, guards, officials, the devout), is walked to, picked up (in their arms), carried back and put where it stood. Saved mid-way, it is home on load.
- **Arms that carry** (`carrying` in `content/people/poses.ts`): anyone holding something has their arms forward over it, walking or standing; the thing is held at their chest, sized from their body.
- **Feet:** furniture is asked each time the walking grid needs it (`SpikeWorld.furnitureRects`, `looseOutdoors`): a moved piece no longer blocks where it stood and blocks where it lies; the grids there are worked out again (`NavGrid.invalidate`, `Walking.forgetHouse`).
- **Not yet:** buying (money, B6), weapons shown (B6/B8), outdoor things that can be taken, these as social conflicts over several rounds (B3d).

## Adding to it
- **A verb**: a file in `content/actions/verbs/` (`VerbDef`): what it is `on` (a kind, a property the kind has, or `here`), its `gates`, an optional `roll` (skills, difficulty, `harder` where a fact holds), `takes` minutes, `success` and `failure` outcomes.
- **A gate**: a file in `content/actions/gates/` (`GateDef`): a requirement (blocks with a reason, or `hides` the offer) or a permission (never blocks: a transgression, B3c).
- **A fact**: an entry in `content/actions/facts.ts`.
- **A new kind of outcome or roll**: a branch in `core/world3d/actions.ts`, agreed first (the pattern check).
- `tests/actions.test.ts` checks the library (`libraryProblems`): unknown gates, facts, states or kinds fail it.

## What is already there (from the 2D days)
More than it looks. The **skill hooks** (`core/skillweb.ts`, `content/skillweb/hooks/`, one file per kind of effort) already say, per kind of thing: what can be tried, with which skills, at what difficulty, and what success, failure and a strong success do (something said, a flag set, time passing, mood moved, a clue). Social conflicts and challenges (`core/social.ts`, `core/challenge.ts`) exist as rules. What's missing is the **3D world asking them**, and three things the hooks never had: **permission, requirements (tools, items, place), and changing the world** (a state, an item, the clock).

## The frame: every action goes through five steps
Whatever is tried, a hearth, a stair, the smith's furnace, a guard, runs the same pipeline. Each step is a registry of small files, like behaviours and kinds.

| Step | Question | What answers it | First version |
|---|---|---|---|
| **1. Offer** | What can be tried on this? | The kind chain: skill hooks plus plain **verbs** that need no skill (sit, take, carry, open). Inherited: every `seat` can be sat on, every `fire` lit or put out | Tap a thing → its look and a short list |
| **2. Gates** | Can it be done, here, now, by you? | Small **condition files** (`gates/`), each one question: *is it yours or allowed* (owner), *have you the tool or item*, *is it the right place* (outside town bounds), *is it in the right state* (already lit), *is it small enough to pocket* | State and place gates; owner as a stub that says "allowed" |
| **3. Breaking a gate** | What if you do it anyway? | A failed **permission** gate does not block: it marks the act as a **transgression** (theft, trespass, using without leave). Whether anyone notices is perception (B5); what they do is a behaviour (B5/B8). Failed **requirement** gates (no flint) do block, with a reason | Not yet: needs owners and witnesses |
| **4. Resolve** | How is it rolled? | One of the modes we have: **no roll**, **one roll**, **a hidden read**, **a challenge** (three rolls), **a social conflict**; later **crafting** | No roll and one roll |
| **5. Outcome** | What changes? | The hook's effects, plus new ones: **set a state** (lit), **time passes** (10 minutes), **give / take an item**, **start carrying**, **a flag** (for quests), **someone's view of you moves** | State, time, a line said |

**Why this survives growth:** the smith example is the same pipeline, deeper. *Offer:* the furnace offers "work iron". *Gates:* owner (the smith's) → ask leave (a social roll, step 4 on *him*, outcome: a permission flag for today); tools (hammer, tongs: yours, or borrowed: an outcome of the talk); skill (you need the craft). *Resolve:* a craft challenge. *Outcome:* an item. Nothing in that needs an `if` on "smith" or "furnace".

## Things too big to pocket
Every item kind gets a **size class**: *pocket*, *bag*, *strapped* (a weapon on a strap, a shield), *in the hands* (a stool, a ladder, a sack of grain: both hands taken, slower, no fighting, dropped if you run or are hit), *too heavy* (a cart, a millstone: needs two or a beast). A built-in stair is part of the house and can't be taken; a loose ladder or stool can. "Steal the stair" is then *take* on a thing that is *in the hands* size and *owned*: a transgression, carried, not pocketed. Using it as a weapon waits for combat (B8), which reads an improvised-weapon property off the kind.

## Growing it with the director's notes
The director's proposal, building 10–20 % and then sending in notes to grow it, **is the right shape**, because every new action is data in the frame, not new code. To make each round quick, a short **action note** template:

> **Thing:** the smith's furnace · **Try:** work iron · **Allowed if:** the smith says so · **If not:** theft of use; he's angry if he sees · **Needs:** hammer, tongs, iron · **Skills:** smithing crafts · **Roll:** a challenge · **Result:** an item, time passes 2 h

When a note asks for a gate, a resolve mode or an outcome that doesn't exist yet, that is when the frame grows by one file, and it is agreed first (the pattern check).

## Taking things, and what follows (the director's notes, [2026-11-03](../vision/2026-11-03-director-notes.md))
*A sketch to grow B3b–B3d from. Not agreed in its details (Q37 and Q38 are answered: portraits by trying; the scale per person, spreading). Nothing here is built yet.*

**Taking is several offers on one thing, not one verb.** It holds for most objects, not just the stair, and each way uses a resolve mode the rules already have:

| Way | How it resolves | What follows |
|---|---|---|
| **Argue** it's yours to take, or **threaten** | A social conflict with the owner (B3d) | Won: it's yours (or you have leave). Lost: it stays, and they think less of you |
| **Borrow** | A social try for leave; the leave says *until when* | Not back in time: it counts as theft. Giving it back is an offer on the owner. Found lying about: people who like order (a leaning in the people library) bring it home themselves (a behaviour) |
| **Move** it | No roll inside the room; a try to take it further | The owner minds more the further it goes (out of the house: a lot) |
| **Buy** | A trade: the price from its value, haggling as a social try | It's yours |
| **Just take** it ("a weapon, now") | No roll | A plain transgression, for whoever sees it (B5) |
| **Steal** it unseen | A hide roll: harder the bigger it is, easier with a cloak or a sack to pack it in; easy when no one is near | Something carried openly can be **recognised** later by its owner and their household (their chair, down the street). Something in a pocket can't |

**What it does to people: one scale per person** (Q38: held by each person alone; **it spreads when people meet**, good or bad, so word travels and the other side of town doesn't know at once; **advantages won in a challenge scale the effect**, nine of them dramatically). Each person's view of the hero runs from about −100 to +100. The mood we have today (−3 to +3, from the 2D skill map) becomes bands on it. A transgression moves the scale by a **weight**:
- **the kind of act** (use, move, take, steal, harm);
- the thing's **value** against **the owner's wealth** (a lord won't miss a hen; the `rich` and `poor` tags already exist);
- its **importance** (a guard's sword, an heirloom): a property of the thing, or of the owner's calling.

The value also makes the action itself harder.

**What they do about it: consequences on the same scale.** Each consequence starts at a point on the scale: grumble → demand it back → a slap → fetch the guards or willing neighbours → fight → everyone wants you dead. **The place's culture** (setting and people facets, as the people library already leans) says how much each kind of act weighs and where each consequence starts. **Who you are** shifts it: rank (a noble gets off lightly), how your people are seen (the relations table exists: a tirak starts worse), and fear (a trukh everyone is afraid of).

**Fetch help, fight, or let it go?** Their own leaning (a tirak likely fights, a human less so) against how dangerous you look. That comes from your physique, the weapons you show and traits such as scars, read passively the way a threat is read actively today.

**What already exists to build on:** mood and patience, the relations between peoples, the people library's leanings and facets (calling, setting, state), social conflicts and challenges (`core/social.ts`, `core/challenge.ts`), the `rich`/`poor` tags, and the owner gate as a stub in the frame (a permission that marks a transgression and never blocks).

**The order this asks for:** people need sheets (B4) before you can talk to them (B3d: the portrait, the log, choices laid over it). Witnesses need perception (B5). Then the scale and owners (B3c), and only then the ways to take (B3b). Carrying in the hands doesn't need the inventory grid; pockets wait for B6.

## Slices (in [the plan](../todo.md), in the order they're built)
- **B3a The frame** ✅: tap, look, offer, state and place gates, no-roll and one-roll resolve, state/time/say outcomes; light, put out, sit, make a fire; an NPC lights the hearth at dawn.
- **B3d Talking in 3D** (after B4): tap a person → their **portrait**, the conversation **log**, the choices **laid over it** (Q37). The social tries and conflicts we have, against their sheet. Leave ("you may use the forge, today") is an outcome.
- **B3c Owners, the scale and consequences** (after B5): whose a thing is, the per-person scale (Q38), the weight of acts, consequences by culture and by who you are, recognising your things.
- **B3b The ways to take** ✅ (move, just take, steal unseen, carrying in the hands, worth; borrow and give back, argue, threaten; found things brought home). Buying and pocketing join with B6.
- **Later:** crafting (a challenge plus tools plus materials → an item), improvised weapons (B8).
