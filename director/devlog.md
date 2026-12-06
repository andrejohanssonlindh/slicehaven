# Devlog

*Newest first. Everything up to the start of 2026-11-02 is in the [archive](archive/devlog-to-2026-11-02.md).*

## 2026-12-06 — Tending the hurt

- **Someone bleeding out can be saved now.** Knocked out while bleeding, they are *dying*. Someone with **Healing** gets one try. Untended, they die after ten minutes.
- **Tend** on your panel (*Other*): a friend down within a walk. After a fight, anyone down, a beaten foe too. It stops a bleed, or wakes someone knocked out.
- **People with Healing tend their own,** the dying first. The field's healer also wakes the knocked out.
- **Out of a fight:** tap someone lying senseless: *Finish them, tend them, or leave them be*. Someone bleeding but awake: *Tend their wounds* on the talk sheet.
- If you are left dying after a fight and nobody tends you, you die.
- **Try it:** on the field, *Join the Reeve's men*. When someone falls bleeding, the healer runs over.

## 2026-12-06 — Every aspect, areas, healing people (B9, fourth slice)

- **Five more aspects:** darkness, heat, the sun, the stars, the void. That makes 14 aspects and 45 spells. [List](design/magic.md).
- **Spells on an area:** Blinding dark, Heat wave, Sunburst, Star-fall and Hollowness catch every foe round the one they're cast at. Each resists for themselves. Your friends are spared.
- **Healing people out of a fight:** tap someone bleeding or worn out, and the talk sheet offers *Cast Stanch blood on them*. They think a little better of you after.
- **Archers no longer trade misses for ever:** with everyone more than 30 m off, they walk up. A battle on the field could stall when only archers were left.
- *Second wind* is only cast on someone tired enough for it to matter.
- **Try it:** give yourself *The mending hand* in the creator, then find someone hurt after a fight on the field.

## 2026-12-06 — Spells beyond fire (B9, third slice)

- **Nine aspects can be cast now**, a mystery of three spells each: healing (stanch blood, ease the fever, second wind), sleep and calm, dazzle and flash, frost, stone skin and thrown stones, gusts and lightning, rot and dread, water. 30 spells in all. The list is in [magic](design/magic.md).
- **Lasting conditions:** asleep, afraid, numb, warded, stone skin. Each lasts its seconds, in a fight and out of it, and the *You* sheet shows how long is left.
- **Casting on friends:** helping spells have a button for you and for each friend in reach. Casters on the map go to whoever is bleeding and stanch them first.
- **The Reeve's men have a healer** on the field.
- Casters no longer keep trying spells they have little chance at.
- **Try it:** in the creator, take a mystic aspect and pick one of the new mysteries. Or in a fight, from the console: `spike.hero.mysteries = ['winters-bite']` and give `Kryotropi` dice, then fight the gladiator.

## 2026-12-06 — Leading your side (B8f)

- **A new Allies tab** in a battle you joined. Each one on your side is on **Own lead** (their own way), **Orders** (they follow yours) or **Steer** (you pick their moves).
- Set everyone at once or tap through each person.
- **The orders:** *Attack!*, *At my foe*, *With me*, *Hold here*, *Fall back*. How they strike and when they give up is still their own.
- **Steering:** after your move, the panel passes to each steered ally in turn. Their name heads the panel and the card is theirs. Then the round plays.
- **Try it:** on the field, blow the horn, *Join the Reeve's men*, open *Allies* and try *Everyone: Steer*, or *Order: With me*.

## 2026-12-06 — Joining a battle (B8e)

- **You can join a battle now.** The battle panel has a button per side (*Join the Reeve's men*). From the next round you fight on that side in the fight panel.
- **One foe at a time is in focus:** the one you're fighting, or the nearest. Tap a foe to face them; when one falls you face the next.
- **The others** fight on by their own styles. Their blows play quickly without dice and their walking isn't told, so the log stays about you and the blows that land.
- A foe facing you who asks to yield asks *you*.
- **Get away** leaves the battle: it goes on without you, and you can join again.
- **Try it:** `/spike3d/?map=field`, blow the horn, then *Join the Reeve's men*. Take a weapon first: bare hands against the brigands kill you quickly.

## 2026-12-06 — Spells in a fight (B9, second slice)

- **The mystic phase**, after the blows, as in the book. Casting is the main action: the aspect's skill plus the flow where you stand, −1D6 with anything in your hands. A failed cast dissipates on the caster right there.
- **Fire dart** (a new mystery, *The fire-lance*): at someone within 25 m in sight. They may dodge against the cast. A hit is 3D6 fire damage plus 1D6 an advantage, told like a blow (where it lands, the damage, the burn wound). A dart of flame flies.
- **Your panel:** *Cast Fire dart* under *Other*.
- **The field:** the brigands have a **fire-witch** who flings darts from afar and keeps her distance.
- **Battles:** those who arrive late now **join** (before, a battle could start with two brigands who gave up while the rest were still marching up).
- **Try it:**
  - In the arena: make a character with Sensing and Pyrotropy, pick *The fire-lance* in the creator, and fight the gladiator.
  - On the field: blow the horn and watch the witch.
- The hedge witch in the Hamlet knows Fire dart too.

## 2026-12-06 — Magic: the first slice (B9)

- **Casting is an action.** A spell is one data file, made into a verb. It is offered only to someone reshaped (Sensing) who learned its mystery. The roll is the aspect's skill plus the flow where they stand (from the filament field), with −1D6 when wet for fire. Where the flow is dead, nothing can be cast. A failed cast **dissipates** (strength from the flow, less a Harmonizing roll, then our own table): from a ringing head up to everything round you catching fire.
- **One mystery, *The hearth-fire*:**
  - *Kindle*: a touch lights a hearth or torch;
  - *Call a flame*: something in sight within 10 m catches;
  - *Quell a flame*: puts it out.
  **Feel the flow of fire** (Sensing) shows the fire map round you for a while.
- **A hedge witch** lives in the herbalist's house in the Hamlet and kindles her hearth by magic at dawn.
- **The creator:** the Mysticism step offers *The hearth-fire* to pick. The *You* sheet lists your spells.
- **Try it:** make a character with Sensing and Pyrotropy and pick *The hearth-fire*. In the Hamlet, put a hearth out and Kindle it, Call a flame to a stool, and feel the flow. Or watch the witch's house at dawn.
- New question **Q56**: how far a fire's flow should reach. Today two metres from a lit hearth it's already very weak.
- Tests: `tests/magic.test.ts` (10) and a browser test `e2e/spike3d-magic.e2e.ts`.

## 2026-12-06 — You can shoot (B8d, second slice)

- In a fight with a bow, crossbow or throwing weapon in hand, the **Offensive** group is **Shoot** (or **Throw**). The **side action** offers **Nock an arrow** (or **Load** for a crossbow) or **Aim**, picked to go with the shot. The log says what the shot had to beat and why (range, metres, cover).
- **Try it:** in the arena, take the **War bow** from the rack (Take something…), start a fight, nock and shoot as the gladiator comes. On easy the button says what you must beat.
- A new browser test: take the bow, nock, shoot, and the shot is told with its range. The rapier test gets more rounds to find its two blows (its dice are fresh each run).

## 2026-12-06 — Ranged combat: archers in battles (B8d, first slice)

- **Shots in the rules.** There is now a ranged phase before the melee, as in the book. Whoever is free with a bow, crossbow or thrown weapon ready shoots, quickest first. The difficulty comes from metres (short to 10 m, medium to 25, long to 50, very long to 100). It is harder if the target is in a melee, ran, has a shield, or stands just behind something low, and in wind. The target dodges or blocks, and the shot has to beat whichever is higher. Aim, nock and load (a crossbow, with a roll) are side actions. Thrown weapons lie where they land. Someone charging an archer is shot at on the way in.
- **Cover from the world.** Trunks, boulders, houses and tall walls stop arrows. Low walls, carts, hay, bushes and fences (a new `cover` on the kind) cover whoever stands just behind them.
- **Archers' minds:** nock, aim, shoot whoever is easiest to hit; step back from someone coming; drop the bow and draw the dagger when they get close. The map's people now carry their sidearm.
- **Bows in the world:** short bow, war bow, longbow, light and heavy crossbow, throwing knife and axe, javelin. They have models and a new way of holding (the bow out at arm's length). Arrows fly across the field, and a miss sticks in the ground for a while.
- **Try it:** `/spike3d/?map=field`, blow the war horn. Each band now has two archers. [What was built](design/ranged.md).
- Not yet: you can't shoot (next: Shoot, Aim and Nock on your panel), then magic.
- Tests: 15 new unit tests (bands, cover, aiming, nocking, loading, throwing, the order, the archer's mind, mixed battles to an end). The battle browser test now checks that the archers shot.

## 2026-12-06 — Battles: two bands fight, you watch (B8c)

- **Several fighters in the rules.** A fight now holds sub-fights: one against up to four. Two or more against one get +1D6 on every roll. Someone coming into reach joins a sub-fight on their side, or draws a foe off into one of their own. Several attackers face one defence roll; a lone attacker strikes one of the many (they strike back next round) or all of them at once (the group attack). One who yields is out; the rest fight on.
- **Minds for battles.** New fighting styles for soldiers, guards and brigands: soldiers go to help a friend so it's two against one; brigands are brave in numbers and break when outnumbered. New conditions (outnumbered, outnumbering, alone, fewer).
- **Bands on a map.** People can belong to a band, and a map says which bands are foes. Band members look for their foes as they look for you; when one sees one, a battle starts.
- **The battle plays itself**, a round every 6 seconds (your number; Q55 asks about fires): everyone walks at once, then the blows fall, what each did floating up. A strip at the bottom: who is still standing, the round, Pause, Speed (1×, 2×, 4×), Watch (the view follows the battle), a short log, OK at the end. You walk about freely meanwhile.
- **Try it:** `/spike3d/?map=field`. Tap the war horn next to you → *Blow the war horn*, then Watch. New game to see it again. [What was built and why](design/battles.md).
- Not yet: you can't join a battle (next, after ranged). Ranged is next, then magic (Q53 taken as agreed).
- Tests: 1,009 unit tests (9 new: sub-fights, the group attack, splitting, four at most, yielding, whole 4-against-4 battles by the minds); a new browser test (the horn, the battle to its end, kept through a reload). The duel's browser tests pass; the rapier test now calls a fresh gladiator if the fight ends before both blows (fresh dice each run made it fail now and then).

## 2026-12-05 — The creator's special rules, read by the game (B15, foundation)

- A rule the game can read now gets a shape in data, keyed by the creator's own text, so nothing in the creator changes. A test checks every key is a rule the creator really gives.
- The first rules read are dice on the body's rolls that the world already makes outside a fight: death and shock rolls in a fire, an infection's daily roll, and resisting bad water. That's seven rules, such as *+1D6 on all shock rolls* and *+2D6 on all rolls to resist infections and disease*. Fear and break-risk rules have their shape but no roll to use them yet.
- The **You** sheet lists your special rules and marks which ones the game uses.
- **Try it:** a character from the creator with one of these rules (a life event that gives one), then **You**.
- Also: a flaky fire browser test now reads the douse's result in the same step. A neighbouring fire could set the stool alight again between the two reads.

## 2026-12-05 — Farmsteads (C1)

- A new map rule, **farmstead**: a farmhouse at the back of a trodden yard, with a barn and a shed facing in from the sides and the open side toward the road. A well goes in the yard if the map asks for one. It's one line in a map, with no coordinates but its middle.
- Two new kinds of building, **barn** (tall, planked, a wide door, hay and sacks inside) and **shed** (wood, crates), and their rooms. Barns, sheds and the stable no longer have a chimney.
- Trees and shrubs scattered by a map now keep off trodden ground, so none grow in a farmyard. Barrels and pillars may still stand on an arena's floor.
- One farm stands at the Hamlet's east end, south of the road, and two of the Hamlet's crowd may make it their home.
- **Try it:** Hamlet, walk east along the road past home4 and turn south.
- Tests: the maps test (no problems), a browser test (the three buildings, hay in the barn, the roof lifted). The Hamlet's house count in the maps test is 15 now.

## 2026-12-05 — Water by where it came from (B14)

- Water now carries where it came from: the **well** (new, on the Hamlet green) is clean, the **lake** shore gives lake water, and a **puddle** after rain is worse.
- You can *Drink from the well*, *Fill your waterskin* at the well or on the shore, and *Drink the water here* on the shore or by a puddle.
- Everyone now carries a waterskin (made a little smaller, 2×2 cells, so it fits beside the biggest packages). The Pack sheet says what's in it and has a **Drink** button.
- *Boil your water* on a lit fire takes 20 minutes and needs a pan or the kettle in the wilderness gear. The water is clean after.
- Lake and puddle water may make you sick. It's a hidden Vitality roll; if it fails you get the rules' infection: base fatigue, and a death roll each day until two advantages heal it. Numbers in [effects](design/effects.md).
- **Fixed on the way:** in a fire the world was rolling the hero with no dice at all (it only knew the map's people's sheets). It now uses the hero's own sheet.
- **Try it:** Hamlet: walk to the lake south-west of the green, tap where you stand → *Fill your waterskin here*, then open the Pack and tap the skin.
- Tests: unit tests (the water rules, the infection day, the verbs and gates) and a browser test (well, shore, Pack sheet, boiling at the inn's hearth). The pack and fire browser tests pass whole.

## 2026-12-05 — Letters you read (B11, carried leads)

- Something written is now a kind of thing: a **letter**, with its script, its words and the lead it gives. *Read the letter* works on the ground, or from the Pack sheet (tap it, **Read**). There's no roll: you know the script or you don't. The scripts are the written languages from the character creator.
- A **pilgrim's letter** lies by the statue on the west road. It gives *Saint Hesma's well*.
- **Try it:** the default shepherd can't read (Asharian is written in the Jargian script), so you'll be told so. To read it, make a creator character who writes the Jargian script (*Jargisk skrift*).
- Next for letters, when wanted: asking someone who reads to read it for you.
- Tests: a unit test (refused without the script, read with it, a letter's own lead) and a browser test (packed, then read from the Pack sheet).

## 2026-12-05 — Moving off as a fire spreads (B7)

- Who keeps away from a fire now moves off again when it spreads to something near them. Who fights it goes up to the next thing that catches. The cry is raised once per fight, not for every thing the fire spreads to.
- **Try it:** in the inn, set a bench alight with guests near another bench a few metres away; let it spread.
- Tests: a new browser test (a guest moves off when the thing beside them catches; it fails without the change). The fire browser tests pass 8/8.

## 2026-12-03 — "Fire! Bring water!" (B7)

- Whoever goes to fight a fire cries out. Anyone who hears it and would fight it (it's their home, or they're bold, like the guard) comes running from the street or another floor.
- Once fighting a fire they stay at it while it burns, even out of sight of it.
- **Try it:** set a stool alight in a home with the guard nearby outside.
- Tests: a new browser test (the guard outside hears the cry and comes). The innkeeper test now waits a frame instead of racing it. The bucket test keeps the others out so it tests only the bucket.
- Also: **Q54** asks about locks on chests and better or poorer tools.

## 2026-12-03 — Chests you open (B6)

- Tap a footlocker, then **Open the footlocker**: the Pack sheet opens with the footlocker's grid under your pack.
- Tap a thing in it, then **Take**, or tap one of yours and **Put in the footlocker**.
- Each footlocker starts with a loaf and a tinderbox. What you leave in it stays (saved) and weighs nothing on you.
- In someone's house, opening it counts as meddling with their things for whoever sees it.
- **Try it:** Hamlet, any home's footlocker.
- Tests: 974 unit tests (1 new); a new browser test (open, take, put in, closed with the sheet, kept through a reload).

## 2026-12-03 — Heaving up what's too heavy (B6)

- A thing that keeps you within your capacity is picked up as before.
- A thing that would put you past it shows **Heave up the …** instead: a Physique roll (or toil and haul), harder when it's more than 20 kg past. Get it up and you stagger under it (fatigue, a slower walk); fail and it stays down.
- **Try it:** Hamlet as the shepherd, tap a sack of grain.
- Tests: 973 unit tests (1 new); the pack and carry browser tests pass (the sack is now heaved).

## 2026-12-03 — Slower under a load (B6)

- Carry more than 8 kg past your capacity and you walk slower. It gets a little worse with every kilogram, down to 60% of your pace at the most you can carry.
- This comes on top of the slower pace for something held in both hands.
- **Try it:** Hamlet as the shepherd, pick up a sack of grain and walk.
- Tests: 972 unit tests (1 new); the overloaded-pack browser test checks the pace.

## 2026-12-03 — Blamed for a fire (B7)

- Set someone's thing alight where no one sees, and the world remembers it for two hours.
- Anyone who finds that fire, or one that spread from it, and sees you within 6 m of it blames you, as if they had watched. Each person does this once, and anyone who saw you set it has already answered.
- Walk away before it's found and no one knows. A reload forgets it too.
- **Try it:** set a stool alight in an empty home, wait beside it, then try again walking away.
- Tests: a new browser test (lit unseen; the householder who finds it blames you, once).

## 2026-12-03 — A bucket against the fire (B7)

- Someone who goes to fight a fire first takes up a bucket standing free near them (within 12 m, same floor), if their hands are empty. The water gives +3D6 on their tries at the flames.
- Once it's out, they set the bucket down where they stand, and their household brings it home like any stray.
- The map's people can now hold a placed thing in their arms (until now they could only carry loose things home).
- **Try it:** set a stool alight in a home with people in it, then watch.
- Tests: a new browser test (a householder fetches the bucket, douses, and sets it down); the innkeeper test still passes.

## 2026-12-03 — Mending what was smashed (B7)

- **Mend the …** on anything broken: a craft roll (carpenter, joiner, builder, tailor, leatherworker, ropemaker, or the expertise *patch & mend*; without one, Agility at −2D6), tricky, harder for something sturdy, half an hour either way. Craft tools help (+2).
- Mended, it stands as it stood: in the way again, to be sat on. In someone's house it counts as using their things.
- **Try it:** in the inn, smash a stool, then tap the wreckage → *Mend the stool*.
- Tests: 971 unit tests (1 new); the smashing browser test now mends the stool too.

## 2026-12-03 — Wet clothes are saved (B7)

- How soaked you (and everyone of the map) are is kept in the save; a reload no longer dries you. Saves from before are dropped (version 14).

## 2026-12-03 — Notices stack

- The line at the bottom of the 3D page used to wipe the one before it, so "Lead added" could vanish a moment later under "Your sight is sharp". Now up to three lines stack, each staying its own five seconds; the same line again only stays longer.

## 2026-12-03 — Items (B6): carrying too much

*Waiting since the first B6 slice: "until fatigue comes, nothing over capacity can be carried." Fatigue came with the fights.*

- **You can now pick up more than you can carry**, up to 40 kg past it. Every kilogram over is a **load point**, on the same scale the rules use for armour.
- **Base fatigue** follows the load: 1 at 9 points, 2 at 17, 4 at 25, 6 at 33, then two more every 8. Rest can't bring your fatigue below it while you carry the load. The You sheet shows it as fatigue "from what you carry and wear", and a note says when it starts and stops.
- **In a fight**, load takes dice off dodging and running: −1D6 at 17 points, −2D6 at 25.
- **Try it:** Hamlet, find the sacks of grain (20 kg) and pick them up with the default shepherd; then tap **You**.
- **Not yet:** walking slower under load; load on climbing and the like outside fights (wounds don't count there yet either).
- Tests: 970 unit tests (1 new, 1 changed); a new browser test (the sack, then put down).

## 2026-12-03 — Items (B6): tools that help

- **Your equipment bundles now do something.** Carried anywhere on you, a bundle adds **+2** to the rolls it fits, as the rules give helpful equipment a bonus. Two different tools add up (+4 is +1D6); two of the same help once.
- A line says it: *"Helped by your wilderness gear: +2."*
- **What helps what** (a first pass, mine to tune): wilderness gear helps you make a fire; thief's tools help with locks and climbing; a medical kit with tending; a musical instrument and an entertainer's kit with performing (the kit also keeps someone busy and helps gambling); a beauty kit with impressing and sweet-talk; hunting gear with tracking and foraging; fishing gear with foraging; research gear with working things out and lore; craft tools with crafting.
- **Try it:** the default shepherd carries wilderness gear: in the Wilds, tap the hero → *Make a fire here*.
- **Not yet:** better or poorer tools; tools a job needs (surgery without instruments); tools in the rounds of an argument; tools for the map's people. Writing, mystic and weapon-care gear help nothing the world rolls yet.
- Tests: 969 unit tests (4 new); one new browser test (the shepherd's fire).

## 2026-12-03 — Leads (B11): overheard, and gone cold

- **Overheard:** a lead file can say what people say of it among themselves, and who says it. When two of the map's people stand together (the same pairs that pass word of you around, once an hour a pair) and you're within hearing, about 7 m for an ordinary ear and less through a wall, you hear the line and get the lead. What you know of it starts with what you overheard.
- **The statue lead** now has one: any of the Hamlet's humans may say *"Fresh wildflowers at the stone woman's feet again, out by the west road. Who keeps bringing them?"* It happens often on the green, so you may get the lead before you ever see the statue.
- **Gone cold:** a lead can say it ends so many world hours after you got it, unless it's solved. Then it is greyed in the journal ("gone cold") and no longer asked about. No lead uses this yet.
- **Try it:** Hamlet, stand near two villagers chatting on the green.
- Tests: 965 unit tests (2 new); the leads browser test has a second case (a pair overheard).

## 2026-12-03 — Talking (B3d): arguments over three rounds

*Finishing what B3d left open: social conflicts and opposed rolls against their sheet.*

- **Arguing a thing is yours** and **threatening for it** are no longer one roll against a number. They're a conflict of three rounds against what the person really has on their sheet: you lead, they lead (you see what they come back with, then answer), you lead. Each round both sides roll; the winner gets Control (1, +1 per 5 won by).
- The rules are the ones the 2D gate scene used, unchanged: a skill used twice rolls 2D6 less, and the locked roll (Presence for an argument, Physique for a threat) must be made once.
- **The footing:** in an argument, their liking for you counts (mood, how their people see yours, saved advantages). In a threat, their nerve counts (afraid +2, bold −2). Something dear to them costs more to win.
- **The end:** your Control, minus theirs, must reach 2. Won: the stool is yours. Lost: they like you less, and a failed threat is answered as before. **Let it drop** (or walk off) and it's lost.
- **On the panel:** which round it is, your skills with their dice, both rolls (yours thrown, theirs written), who won the round, their retort, and the tally at the end.
- **Try it:** Hamlet, pick up a stool in someone's house, then talk to one of the household → *Argue the stool is yours to keep*.
- **Not yet:** other talks as conflicts (pressing about a lead, bargaining); what extra Control buys.
- Tests: 963 unit tests (5 new); a new browser test (an argument played out on the panel).

## 2026-11-17 — Effects (B7), fifth slice: people meet a fire

- Anyone of the map within 10 m of something burning, on the same floor, drops what they're doing.
- **The household it belongs to, and the bold** (dwarves, tiraks, guards) go up to it and beat at the flames every round, rolling with their own sheet, until it's out. **The rest keep about 8 m off** and watch it. Then back to their day.
- It's a new line at the top of everyone's day (`fire` → `firefight`), like answering a wrong, so maps don't need to say it.
- **Try it:** in the inn, set a stool alight with the innkeeper downstairs.
- **Not yet:** fetching a bucket first, calling for help, blaming whoever set it unless they saw it.
- Tests: a new browser test (the innkeeper beats out a burning stool); acting, senses, owners and talking browser tests, since everyone's day has a new first line.

## 2026-11-17 — Effects (B7), fourth slice: things that break

*Your playtest note: stools stacked in a doorway make a wall; Divinity lets you break things.*

- **Smash the …** on standing furniture: a Physique roll, tricky. +6 for something sturdy, −4 for something flimsy. How tough something is comes from its material and weight: a straw pallet 5, a stool 11, a table 18, a bed 20. It's loud, and harm to the owner.
- **Broken, it lies as wreckage:** flattened and askew, out of everyone's way (the walking grid frees its spot), not to be sat on or picked up. It can still burn.
- **Not yet:** fences, carts and barrels outdoors; smashing with a weapon in a fight; mending.
- Tests: 959 unit tests (1 new: how tough things are); a new browser test (a stool smashed: out of the way, no longer a seat).

## 2026-11-17 — Effects (B7), third slice: getting wet

- **Rain soaks you:** out in it, your clothes are wet (−1D6 against fire) after about two and a half minutes of play and soaked through (−2D6) after five. A storm is twice as fast, and standing out in a downpour counts −4D6 while you're in it, as the rules give.
- **You dry** under a roof in about ten minutes, by any lit fire (a hearth too) in two.
- The *You* sheet says how wet you are; the fire rules use it for you and for everyone of the map.
- **Not yet:** saved (a reload dries you); shown on the body.
- Tests: a new browser test (out in a storm, then in the inn).

## 2026-11-17 — Effects (B7), second slice: people and fire

- **Standing in a fire burns you**, outside a fight, by the fight rules. Each round of 4 seconds you take a burn: the fire's dice, less any wet, **+1D6 for each round you've already stood in it**. It can set your clothes alight. This holds for you and for the map's people, indoors and out.
- **Alight, you try to put it out** each round: Speed against the fire's difficulty, **+3D6 with a bucket in your hands**. If it's not out, it burns at the end of the round: its fatigue, then a shock roll. Senseless and still burning, it's a death roll.
- A flame follows whoever is alight. You're told when it burns you, when your clothes catch and when you beat it out.
- **Not yet:** choosing to put yourself out (it happens by itself, as anyone would), others helping, people running from fire.
- Tests: 958 unit tests (2 new: burned more the longer you stand in it; water helps put yourself out); the effects browser test now walks into the burning stool.

## 2026-11-17 — Effects (B7), first slice: things burn

*B7 was agreed as next on 2026-11-10. [The design](design/effects.md) is new; say if its shape is wrong before more is built on it.*

- **The shape:** an effect on a thing is a state on its kind (saved, redrawn and gated like *lit*), given by what the kind is. Anything with a **material** can be burning (with so many dice) and burnt. The rules run in one pure file every round of 4 seconds, the rules' phase, in a fight and out.
- **Burning, from the rules:**
  - A fire near something rolls its dice against the material: straw 2, cloth and twigs 6, wood 10, wool 14, leather 18.
  - It grows a die a round up to what the material can give, and sets what stands near it alight.
  - Rain takes dice off it (a storm puts most fires out). When its fuel is spent it's burnt: black, still standing, worth nothing.
- **Hearths, ovens, forges and torches keep their fire to themselves;** only an open fire (a campfire) and what is already burning set things alight. Otherwise every straw pallet beside a hearth would go up.
- **New tries:** *Set fire to the …* (Survival, easy, a minute; harm to whoever owns it) and *Put out the flames on the …* (Speed, tricky; much harder once it blazes; **a bucket in your hands makes it much easier**, which is a use for the bucket from the last fix).
- **Shown:** the pixel fire and a light on what burns, bigger with its dice; burnt things go black.
- **Materials given:** furniture (pallets and straw, wood for most pieces, cloth for brooms, baskets, sacks and hangings, a wool rug), and outdoors woodpiles, carts, fences, hay, washing, benches, barrels, crates and stalls. Houses, trees and grass don't burn yet (next slices).
- **Not yet:** people catching fire outside a fight, getting wet, smoke from what burns.
- Tests: 956 unit tests (7 new on fire: catching, reach, spreading, rain, burning out, wood against straw, which kinds burn); a new browser test (a stool in the inn set alight, drawn, put out); acting, save, fire, owners and carrying browser tests.

## 2026-11-17 — Walking round people (B12), rooms that can't wall a hearth off

- **People are passed, not walked through.** A walk is still planned round walls and furniture. On the way, anyone within about 2 m ahead and close to the line makes the walker step aside, away from them; head on, both step to their own right, so they pass on the same hand. Stepping aside only happens where the floor allows, and the walker slows when it's tight. The step aside fades near the end of the walk, so you still arrive where you tapped. Whoever stands where you're going (to talk, to fight) isn't stepped round. With the keys you can't walk into anyone. This is for everyone, not only you.
- **Not yet:** two people in a narrow doorway don't wait for each other; they squeeze past slowly.
- **Rooms:** the room solver now places a piece only where the door still reaches a spot beside everything in the room, so a counter can't wall off a hearth again. Tested for every kind of room at every size.
- Tests: 949 unit tests (3 new: passing someone, meeting head on, keys); the reach check on every room; browser tests for walking, talking, fights and owners.

## 2026-11-17 — Your playtest notes outside combat: fixes, and the rest on the plan

*Your notes from the last week or two of play. Everything is sorted [on the plan](todo.md) (the list under "Next up"), with what was fixed and where the rest went.*

- **The well** is water you draw, not water you fish or swim in: those two tries are now on a new kind, *open water* (lakes and streams, which can't be tapped yet). Drinking and filling skins wait for B14.
- **The broom and the bucket** were one model, so picking up the broom took the bucket too. Now they're two things; the bucket stands by the broom in homes and in the stall's corner.
- **Standing still to act:** whatever you try, you stop walking first (the fire made while walking). Tapping yourself stops you; **Space** stops you.
- **Dice:** the result moves on with a tap anywhere, Enter or Space, not only OK. A tap in the first quarter second is ignored, so a double tap meant to skip the throw doesn't close the result unseen.
- **The fire roll** was Survival all along; without it the rules let you try with Speed at −2D6. The line now names both.
- **Your character's body** follows the creator: a dwarf, elf, tirak (in their size) or missla looks like one, and the gender field sets the sex when it reads as one. Same name, same look. The shepherd is unchanged.
- **Pixel fire, your rule:** a grid of 37 heats; every step each cell takes the heat below it less 0–2 and lands 0–2 cells toward the wind (in still air it jitters either way). The fuel row is hot in the middle and cool at the edges, so it burns as a tongue. It's drawn on a card that turns to the camera, with the wind taken across it. Torches, hearths and campfires all use it. The old cube flame is kept in the code (`makeCubeFlame`) until you've seen this one.
- **Creator:** event rolls are grouped by table with a count; each still says "from …". Each attribute has a line on what it does (our words). Each skill says what it's used for, from the skill library's tags. Many weapon and expertise skills have no tags yet, so they show nothing. A drive your past requires greys the drives that don't fit until one is taken, then gets a tick.
- **On "Combat units (2) · With one hand free…":** the first part is two skill units for the combat group; the rule after it is only text today, like about 130 such rules in the event tables. That's the new plan item B15.
- **A trap found:** with a narrower broom, the room solver laid out the inn's taproom so the hearth was walled off and the innkeeper couldn't reach it. The broom keeps the old 0.5 m footprint. The solver doesn't check that a room's pieces can still be reached; noted on [how we build things](design/architecture.md#debts).
- Tests: 946 unit tests (1 new: the hero's body from the creator; 2 changed: water hooks, the fallback line); browser tests for dice (now tap anywhere and Enter), acting, rooms, carrying, fire and the creator pages.

## 2026-11-17 — Two-handed hammers, shields with a back, the edge or the point, a killing blow per weapon

*From your second review.* [Details](design/animation.md#your-second-review-2026-11-17-done).

- **The Binderakk hammer is held in both hands**, and so is any weapon too heavy for one (no one-handed use in its row, or 5D6 Physique or more for it). It was a club by its skill, so it had been swung like a mace. It has its own long model now.
- **Shields no longer look see-through from behind:** round shields had no back face.
- **Cut or thrust:** with a rapier, a sword, anything worth striking with more than one way, you pick how above the tactics (*Thrust 4D6+3 · Cut 3D6+2*), and it stays picked. The damage and the armour it meets follow the way chosen; the log says *You thrust*; a thrust has its own motion (a lunge). This is a small rules addition: before, a weapon always dealt its best kind of damage. Others still do.
- **The killing stroke** is now one per kind of weapon, all aimed down at someone lying at your feet: a sword driven point down, an axe or mace brought down from behind, a great weapon in both hands from over the head, a spear or staff thrust down upright, a fist dropped.
- **Try it:** arena, take the rapier from the rack: the two buttons are above Standard / Quick / Powerful. `/models/` → Motions: *Right hand* binderakk hammer; *Act* thrust or finish with any weapon.
- Tests: 942 unit tests (7 new: ways to strike, the choice in a round, thrust and finish found per weapon, heavy weapons); a new browser test (cut, then thrust, with a rapier); fight, models, pages, carry and save browser tests.

## 2026-11-17 — Weapons held as they should be, feet on the ground, a gallery that works

*From your review: "everything is held one-handed", "spears are not pointed with but are just moved forward", the test page "has to be coaxed"; plus the list I had left undone.* [The design](design/animation.md#weapons-in-the-hands-your-review-of-2026-11-17).

- **Each kind of weapon is held its own way**, at ease and on guard: a sword up in front, an axe cocked by the shoulder, **a spear couched low in both hands with the point at the foe**, a staff slanted across the body, a greatsword in both hands, fists up with nothing. A shield comes up on the left arm.
- **A spear is thrust:** drawn back level, then driven out along its own line. The wrist joint is what lets a weapon point somewhere.
- **The second hand finds the weapon by itself.** A new reaching layer turns a limb so its end lands on a point, so the left hand follows the shaft through every strike and parry. Motions only say what the weapon arm does.
- **Every fight motion re-keyed** to start and end on "wherever this body stands with whatever it holds", so one parry works from any guard. Flinch, stagger and dodge are laid on top of stance and guard; the fall starts from the stance. That was the "starts from straight legs" item.
- **Feet stay on the ground.** The same reaching puts the feet back where the stance stands them, flat, whatever breath, weight shift or exhaustion do to the hips: the knees give instead of the feet sliding. Outdoors each foot follows the slope under it.
- **The model page is rebuilt.** Three tabs on top (People, Motions, Furniture), and it opens on the one you used last. In Motions you pick what is in the hands and an **act**, and it plays what the game would play for that weapon, naming the file (`strike → strike-spear`). In People, everyone can be given any weapon and shield.
- **A part cut off is gone from the body** (hand, forearm, arm, foot, leg; a stump where the rules cut mid-bone). **Blood stains are saved** and **rain washes them away** outdoors. Save version 13: saves from before are dropped.
- **The start-up browser test that timed out is fixed:** its pages were left open and starved the later ones.
- **Still rough:** the killing stroke is one overhead blow for every weapon; feet glide rather than step when the stance changes; someone who lost a leg still stands on it; all motions were judged from still pictures, so timing needs your eye at ¼ speed.
- Tests: 935 unit tests (21 new: the reach solver, holds per weapon, the spear's line, the second hand, feet, lost parts, motion keys); nine browser test files (start-up, models, pages, fight, walk, save, carry, talk, act).

## 2026-11-17 — Injuries you can see: exhaustion, hurt limbs, blood

- **Your three questions, all yes, and built** ([how](design/animation.md#injuries-you-can-see-your-follow-up-built-the-same-day)). The rules didn't change: they already kept fatigue, wounds per part and bleeding. Now it shows.
- **Exhaustion in bands:** fresh (0–10), winded (11–20), worn (21–30), spent (31+). The more tired, the more bent over, the lower the guard, the harder the breath, the more they rock on their feet. I added the 21–30 step between your 11–20 and 30+; the bands are four numbers in one file if you want them elsewhere.
- **A hurt arm** is held in across the belly and strikes weakly. **A hurt leg** limps (a stiff knee, a dip and a lurch on each step on it), and standing, the weight stays on the good leg.
- **Blood:** the wounded part reddens; whoever bleeds drips, and the drops stain the ground: a pool where they stand or lie, a trail where they walk. Stains dry away in four minutes.
- **See it:** `/models/` → new buttons *Fatigue*, *Hurt*, *Bleeding* (with Standing, Walking, On guard). In play: the arena.
- **Not yet:** stains aren't saved, rain doesn't wash them (effects, B7), a lost limb is still drawn.
- Tests: 4 new unit tests (the bands, reading the limbs, spent, hurt arm and leg); fight, save, walk and models browser tests pass.
- **A test problem that was there before:** in `e2e/spike3d.e2e.ts` the last two or three tests timed out waiting for the page to start (also on the commit from before that day). *Fixed in the entry above: the file's pages were left open.*

## 2026-11-17 — How bodies move: the animator

- **Your ask:** movement was robotic; a better framework with a skeleton, slight movement standing still and in combat, something to build on. **The framework held** (a skeleton, movement as data), so it's built on, not replaced. What was missing sat between the data and the screen. [The design, and how to add to it](design/animation.md).
- **A fuller skeleton:** 17 joints instead of 11. New: a chest over the waist, a head on the neck, wrists and ankles. The trunk bends and twists in the middle, a foot rolls from heel to toe, a weapon turns in the hand.
- **Nobody stands quite still.** Breath, weight shifting from foot to foot, arms that drift, a head that glances about. Everyone has their own tempo and posture, so a crowd no longer breathes in step.
- **Nothing snaps.** The legs ease into a walk and out of it; picking something up, sitting, a motion starting or ending all ease out of the last pose. Getting up off the ground takes a moment.
- **A run that is a run.** The hero's double speed was the walk played twice as fast (nearly five steps a second). Now gaits are blended by speed: short steps when slow, a walk, a run with its own poses.
- **In a fight:** a stance (one foot forward, knees bent, side-on, a slow bounce, the weapon wandering, harder breath). Blows speed up all the way into the hit and stop dead; the wrist snaps the blade through in the overhead strikes. The senseless breathe, the dead don't.
- **Heads turn** to the foe, to whoever you talk to, to you when you pass close in front; turning round, the head goes first.
- **See it:** `/models/` → People, the second button: *Standing, Walking, Running, On guard*. Or walk about the Hamlet and stand near someone; or the arena.
- **Left for later** (listed in the design): feet pinned to the ground, the fight motions re-keyed from the new stance and joints, fidgets, faces.
- Tests: 12 new unit tests for the animator and the motion curves; the walk, fight, carry, talk, act and models browser tests.

## 2026-11-11 — The map maker, first slice (C5)

- **`/mapmaker/`** (the hub → Map maker): a map seen from above, drawn from what the game builds: ground, lake, roads, houses with their doors, every tree and thing, where people start, named places, the hero's star.
- **On the phone:** drag to look about, pinch or +/− to zoom. Things placed by hand have a light ring: tap to pick, drag to move, ⟲ ⟳ to turn, Remove. **+ Thing** (search the kinds) then tap to place, as many as you like. A house along a road can be moved too (it is then pinned to that spot). Things made by rules say so when tapped (rules get their own editing later).
- **Notes:** **+ Note**, tap a spot, write; give it an area in metres if it's about more than the spot. Yours are yellow, mine blue, done ones grey. They live in the map file, so I read them where they stand and answer beside them.
- **Your changes are a draft** in that browser (✎ in the list), with Undo. **Look in 3D** walks the draft. **Copy for Claude** puts the map on the clipboard to paste to me; on the computer with the dev server, **Save to file** writes it straight to the repository. **New map** starts an empty one.
- **For me:** `npm run map:shot -- <name>` draws the same plan to a picture and lists the notes, so I can look at a layout and read your notes against it. The edits are plain tested functions.
- On a computer the panel sits at the side; on the phone it has a fixed height, so picking something doesn't shift the map under your finger.
- Tests: map edits (every map writes back unchanged), the hub, a phone run of place, drag, note, undo and Look in 3D. Q51 answered; **Q52** asks about sending from the phone without copying.

## 2026-11-10 — Ten more books as reference text; the plan after B6

- **Ten books extracted to text** (on the computer only, never in the repo): the combat book, the adventurer's handbook, the aspect compendium (spells), and seven place books (Cermira, the Mithera forest, the Shadowland, the Tarkas desert, the city of Zhirim Mian, the fortress Lashorakh, the elven valley Kinané'an oro). 292 pages, a text file per page.
- **A page index** says roughly what each book covers and where, so a later session can look up one page without reading a whole book.
- **What they hold for us:** the combat book adds fights in poor light, in water, in tight spaces, three-sided fights, full mounted rules and some fifty fighting schools (most other rules match the base book we built from); the handbook adds weapons and thirteen mounts; the compendium has the spells for magic; the place books are towns, forests and forts to borrow from.
- **The plan:** effects (B7), then magic (B9), then the start village (D3), with a map maker we both use first (C5, Q51). New items: more weapons (B8h) and the combat book's situations and schools (B8i), both later.

## 2026-11-10 — Your packages from the creator (B6)

- **Each equipment package you own is a bundle in your pack.** The book keeps packages loose ("a reasonable amount" of gear, with examples), so each is one thing with its own size and weight. *Thief's tools* are a small sack (2 × 1, 0.8 kg); *wilderness gear* a big bag with tent, blankets, lantern and kettle (3 × 4, 5 kg); the others in between. Thirteen packages, [described here](design/inventory.md#what-you-start-with-built-2026-11-10); the Animal package waits for creatures.
- **Everyone also gets** the backpack, a purse with their silver, a side pouch, a loaf and a tinderbox. The pan and waterskin are no longer free: buy them at the store. The default shepherd carries wilderness gear (9.3 kg of their 13).
- **If it doesn't all fit,** the side pouch is fitted at the start, and anything left over is put down at your feet.
- **Shops sell bundles too:** the store has wilderness, writing, fishing and hunting gear; the herbalist a medical kit; the smith a weapon care kit and craft tools.
- B6 can count as done for now. What's left (tools that help skills, base fatigue from load, lifting rolls, chests) waits until something needs it.
- Tests: kit and package tests added; the pack and trade browser tests updated; carry, act, fight and save pass. Saves from before are dropped (the kit changed).

## 2026-11-10 — Money and trade (B6)

- **Silver in a purse.** Your money is coins in a purse in your first pocket: what the creator gave you, less what you bought there (the shepherd has 8 s). The Pack sheet says "Silver: 8 s"; tap the purse and it says what it holds. Drop it and the silver lies with it. [The design](design/money.md).
- **Prices from the book's price list** where it has the thing (a backpack 15 s, an iron pan 20 s, flint and steel 3 s); our own where it doesn't (a loaf 0.2 s, a night at the inn 1 s).
- **Shops sell in their hours.** A shop's room says what it sells; its people sell it, and buy the same kinds back at half. Hamlet got a storekeeper (store), a miller who bakes (bakery) and a dwarf smith (smithy).
- **In a talk with a seller:** *See what … sells…* (with prices), *Sell something to …*, and *Haggle* (a Trade roll, once a day per seller: 10–30 % off that day, or 10 % on if it goes badly). How they feel about you moves prices too.
- **The inn's room now costs 1 s**; without it, the keeper tells you the price.
- Tests: 9 new unit tests (prices, haggling, paying, the talk), a new browser test (`spike3d-trade`: buy a tinderbox, fail to afford the pan, sell the pan, pay for a room). Talk, owners, pack, carry, act, save, leads and senses tests pass. Saves from before are dropped.

## 2026-11-10 — Pockets and the pack (B6)

- **A Pack button** (bottom left, above *You*) opens your pockets and your pack. There are two pockets of 2 × 2 cells and a backpack of 5 × 6, with a column on each side for an add-on, as you pictured it: rectangular, add-ons on the side. [The design](design/inventory.md).
- **Everyone starts with a kit:** the backpack on your back, and in it a side pouch, a waterskin, a pan, a loaf and a tinderbox (in a pocket). It's one kit for everyone until the creator's equipment packages give their own.
- **Tap a thing, then tap a cell** to move it there. *Turn*, *Take out* (into a hand), *Put down* (on the ground), *Fit on the side* (the side pouch: a 2 × 4 grid beside the pack; *Take off* when it's empty), and *Auto-pack*.
- **Shapes:** rectangles, and odd ones written as rows. The pan is the first odd one: its head and a handle along one side. Shapes turn a quarter at a time.
- **In the world:** small things offer *Put the … in your pack*. When you hold something small, the spot you stand on offers the same. A thing slipped away unseen goes into the pack if it fits. Something of someone else's packed in front of them is a *take*; your own things never are.
- **Weight:** everything on you now counts, the pack, its contents and your weapons included. *You* says "You carry 6.2 kg of the 13 kg…". The carried-weight rule wasn't found, so as you said we started without it: nothing over capacity can be picked up.
- New things to find lying about when dropped: the backpack, side pouch, waterskin, loaf, tinderbox and pan, each with a simple model. The basket (3 × 3) and the herb bundles (1 × 2) got shapes.
- **Saves from before are dropped** (the save's shape changed).
- Tests: 9 new unit tests for the pack's rules; a new browser test (`spike3d-pack`); carrying, actions, owners, save and fight tests pass.

## 2026-11-07 — The 3D world split into parts (a refactor; nothing to see)

- **Why:** `engine3d/world.ts` had grown to 4,224 lines (a tenth of the code), holding the drawing and every system (fights, carrying, talk, owners, leads, perception) in one class. Fights are paused, and B6 (inventory) and the first village would have added more, so this was the cheap moment.
- **Now:** `src/engine3d/world/` is a hub and 20 parts, one file per area. The hub (`index.ts`, about 800 lines) holds what everything shares: the scene and camera, the map, the hero and the map's people, the saved state, and the frame. Your idea, *drawing of objects as files*, is how the drawing side is cut: `houses.ts`, `trees.ts`, `props.ts`, `grass.ts`, `shells.ts` (thatch and leaf fur), plus `lights.ts`, `sky.ts` (sun, fog, mist, lightning, rain, smoke), `sight.ts`, `streaming.ts` (chunks), `filaments.ts` and `figures.ts` (bodies, motions). The doing side: `acting.ts`, `schedule.ts` (the people's day), `senses.ts`, `owners.ts`, `talking.ts`, `journal.ts` (leads), `carrying.ts`, `gear.ts` (what is held), `fights.ts`. The biggest part is about 365 lines.
- **How it fits the thing rewrite:** a kind of thing already says *what* it is in its own file (`content/things/kinds/`, models in `things/models/`); now *how a family of things is drawn* is one file too. A new family of drawn things (animals, carts) gets a file beside `trees.ts`. A new house type is still an entry in `buildings.ts`, drawn by `houses.ts`.
- **Nothing changed in play.** All 135 browser tests and 861 unit tests pass as before. One dead piece went: a list of "house fires" that nothing filled any more.
- The pattern is in [how we build things](design/architecture.md) ("World parts").

## 2026-11-07 — Stopping to choose, looking over bodies, freeing a hand

- **Tapping someone or something stops your walk.** Before, you walked on while choosing, and a fight then started from where you were heading (the jump you saw). A fight also stops everyone in it where they stand.
- **The dead show their wounds**: their details sheet lists what they took (no fatigue, they're past that).
- **Look a body over:** tap someone dead and you walk up and look them over. In the fight panel, tap the fallen foe's card once it's over. On easy you see everything at once. On normal and hard it's a **Medicine** roll against 8 (no Medicine: Alertness at −2D6), once per body: done well, their wounds exactly ("left leg: 2 of 3 wounds"); badly, only where ("Left leg: wounded"), and the title says "(roughly)". Your own sheet always shows your wounds exactly.
- **Hands full in a fight, with more on you:** the Draw list now offers *Put away the …* (a side action), so you can draw something else next round. Out of a fight it already worked: I put away a sword and a buckler and could then draw any of the three.

- **A quick strike with an unwieldy weapon** (the Binderakk hammer, the great axe…) was already refused by the rules, but the button looked like the others. It is now crossed out and greyed, and says "not with an unwieldy weapon".
- **No more "You bleed" every round.** The card says it instead: "bleeding 2 a round" (and "infection 2" once there is one).
- **The dice you saw while bleeding were a shock roll**, not healing: each round the bleeding adds fatigue, and that brings a shock roll to stay on your feet. Success meant you stayed up. It now says so: the dice are labelled "Shock roll (bleeding)", and the log reads "You stay on your feet, weakened by bleeding (Shock roll …)". Bleeding only stops when someone stops it with Healing (comes with B8f), or, knocked out, on a passed death roll. The details sheet says this.
- **A break is said on the wound's own line:** "Serious wound: breaks the left leg" or "the left leg nearly breaks", not "may break" and then "Bone breaks." on the next line.

- **The second gladiator now fights.** After the first one died, their sword lay on the sand; the new one answering the gong came without a weapon, and a check on their shield then crashed, so Attack zoomed in and nothing happened. Each called fighter now brings their own weapon and shield; what the last one dropped stays where it lies.
- **Finish them off later:** tap someone lying senseless (fight over or not): you walk up, and the fight panel offers *Finish them* or *OK* to leave them.
- **No eye over the senseless and the dead** (they kept what they last saw).
- **Put away anything you hold**: a weapon or shield from the rack, or one taken off a foe (it stays theirs).
- **All your weapons from the creator can be drawn.** Only 17 weapons had a model; the rest of the melee ones now borrow a look-alike's (a sabre-like sword draws as the arming sword, and so on), and stay off the rack. Bows, crossbows and thrown weapons wait for ranged fighting (B8d).
- **Draw** says "nothing else on you (the sword in hand)" instead of "nothing carried".
- **"You are the attacker: choose how to strike"** (or the defender: how to defend), instead of one line for both.
- **Knocked down means down.** They fall and lie there through their next round (−1D6 on everything, no moving), and the log says when they're back on their feet. *(First built as "stays down until a Get up side action"; you remembered the book right: they rise during their next round, so that's what it does now.)*
- **A blow that puts someone down plays the fall at once**, not a flinch, back to guard, then the fall.
- **Stepping back you keep facing the foe**, and anyone in a fight turns to face the other when they stop.
- **Why the attack changed hands is in the log**: "(a careful defence that held by 10 or more: 2 advantages)", "(a counter)", "(the defence held)"; and when a careful defence held by less than 10: "…it takes 10 (2 advantages) to win the attack back". *Careful* says it on its button too.
- **The foe's details open on every difficulty** (in words off easy), and say what "down" does.
- **Yielding:** asking to yield is easier the worse off the foe is than you (fatigue against their shock roll, wounds, breaks, down, empty-handed). New in Other: **Make them yield**, your best threatening skill against how hard they are to cow (harder than letting you go); it works, they lay down their weapons and you've won without killing.
- **Your question, when does the gladiator give up?** It offers to yield at "beaten 1.75" (about: fatigue near their shock roll's average plus a wound or two, or a broken bone), and needs a plea at 16 before your gains. The coward offers at 0.5, anyone else at 1. Now you can also make them.
- **For later** (in the plan): a reaction dodge against arrows (B8d); looting someone who yielded (B8f, B6); a foe who gets up thinking less of you, and one who wakes disarmed going for a weapon or fleeing (B8f).
- **Checked:** unit tests (new: making them yield, staying down until up), the fight browser tests, and the whole path in a browser: a fight, leave them, tap them again and finish them, pick up and put away their buckler, call a new gladiator, the fight starts.

## 2026-11-06 — The phone in a fight

- **The log is about four times as tall.** The sheet now takes the bottom 58% (it was 45%). Your moves take what they need, up to half of it, and the log gets the rest (at least five lines, usually ten or more).
- **Room taken from the top:** in a fight the page's top bar and the numbers overlay are hidden, and ⚔ Back to fight sits in the round line instead of floating over the fighters.
- **Four tabs, one per group: Attack, Defend, Side, Other.** "Move" used to hold both the side action and Other, and clashed with the Move ▸ list. Each tab now shows only its own group, so the headings went too. A new round opens on your role's tab (free: Side). A side action picked in a melee takes you back to Attack or Defend for the blow, and the tab reads "Side ✓". Tapping the ground opens Side. Once the fight is over the tabs go and only Other is left (OK, Finish them, New game).
- **Small inconsistencies fixed:** "Nothing to do now" no longer shows once the fight is over; the end-of-round lines read as sentences ("You are knocked out (Shock roll 2D6+3 = 8 < 11)", not "You: knocked out"); "You notice a quarterstaff", not "notice quarterstaff"; in a fight, a line like that shows over the view, not over the log.
- **Checked:** a whole fight played at iPhone size in pictures, and the three fight browser tests (they open the right tab before tapping now).

- **Noticed weapons are ringed out of a fight too** (within 20 m of you), and the rings breathe a little so they catch the eye.
- **The details sheet has the body outline** (yours, or the foe's on easy), with the marks of the blows you saw. Point at a part, or tap it, and the lines about it light up (wounds, armour torn, broken, hit with no lasting wound, the dice it costs you); point at a line and its part lights up.
- **Defences keep the −1D6 from dazed and the rest**, as you play it too (recorded).

## 2026-11-06 — Your second round of notes

- **Weapons are noticed as they come into view, not when a fight starts.** Walking about, each weapon or shield you see clearly gets an Alertness roll (a line says what you noticed; with the roll on easy). Missed, it is tried again once you are near enough for it to be easier. What you noticed is saved. In a fight the log says it, and *Look around* still rolls with 1D6 more.
- **The fight view keeps both fighters in view.** It centres between the two of you, in the gap between the columns, and zooms in as close as that allows: far apart it pulls back, in reach it is the close fight zoom.
- **"Side action (optional)"**, and in a melee "Side action (optional, with your blow or defence)".
- **Your rules question, checked in the book:** dazed and pain should **not** weigh on shock rolls. Dazed and the other short effects are −1D6 on *actions*, and a shock roll is no action (the book's own example rolls one at full dice right after a daze). Pain names what it hits, and Vitality isn't on the list. Changed: shock and death rolls now only feel head wounds (shock) and torso wounds (death). The "3D6+1 = 4 < 6" knock-out you saw was partly this.
- **Checked:** unit tests, the fight, save and senses browser tests, pictures at computer size (pulled back at 20 m, close in when in reach). The save version went up (old saves are dropped).

## 2026-11-06 — Your B8g review, the computer side

- **The fight page is split into parts** first (`src/spike3d/fight/`, eight files instead of one of 1,170 lines), so the rest could be changed safely.
- **No more being the "attacker" while running at each other.** Free, nobody has the upper hand: both choose blind, and Reaktion is rolled when you meet (who attacks), or when you both go for the same weapon (who gets it).
- **Moves happen at the same time.** Both running in now run, and meet in the middle; before, one ran the whole way and the other was logged as running but stood still. The log says how far: *"Arruns runs 9.4 m."*
- **Your decisions are on your side, the middle is the log.** Your column: **Side action** (Move ▸, Draw ▸, Pick up ▸, Look around: tap a ▸ to see its list, ‹ to fold it), Offensive, Defensive, **Other** (Ask to yield, Hold your ground, Get away, Accept their surrender, OK).
- **Side action plus main action.** In a melee you pick the side action first (it goes green), then the blow or defence. The blow shows the dice it will roll with it: draw your staff and *Standard* reads 2D6+2 (the staff, −1D6 for drawing). Free, the side action is the round.
- **Dice sums in the log** where the difficulty allows: *"Arruns: knocked out (Shock roll 3D6+1 = 4 < 6)."* Also runs, Reaktion, pleas, death rolls.
- **Weapons on the ground get a red ring once noticed.** At the start you roll Alertness against each weapon (a dagger is hard to see, a spear easy; further off is harder). *Look around* is a side action that rolls again with 1D6 more. A weapon you tap or see fall counts as noticed.
- **The view starts closer in a fight**, one step past the closest you can zoom while walking, and goes back after.
- **The coward no longer runs at you:** they arm themselves if they can, then wait for you.
- **Noted for later:** knocked out while bleeding, you bleed out unless someone gives aid (B8f).
- **Checked:** unit tests (new ones for meeting in the middle, Reaktion on meeting, the race for a sword), the three fight browser tests, pictures at computer size. **The phone is untouched** (the F5 layout with the new groups in its tabs); it's next after your try on the computer.

## 2026-11-05 — B8g stages F5 and F6: the phone layout and the pick timer (B8g built, ready for your review)

- **On the phone (portrait), the fight now leaves the top ~55% to the view.** The two fighters' small cards sit in its top corners: the body figure, the fatigue bar, the name, how they are. Tap one for the details, as before.
- **The foe's move is a bubble over their head**: *⚔ Quick*, *🛡 Parry · Careful*, *Runs*, or **?** when they were quicker. Tap it to unfold their whole column; tap the column to fold it.
- **Below the view: tabs Attack | Defend | Move.** Each round opens on the tab for your role, and the others are greyed (you can still look at them, and they say why).
- **Tap twice on a phone:** the first tap rings a move, the second takes it, so a mis-tap no longer costs a round. On a computer one tap still acts.
- **The timer, on hard: 8 seconds a pick.** A bar runs down under the round, red at the end. A move is ringed from the start: last round's if you can take it again, else a plain one (a standard blow, your best standard defence, holding your ground). When time runs out, that's what you do. It waits while dice roll. Easy and normal have none; normal is meant to get one after a few fights (later). The seconds are one value per difficulty in `content/combat/timer.ts`.
- **Sideways or on a computer:** the column layout, unchanged.
- **Checked:** three fight browser tests: fast mode on a phone (tabs opening on your role, the bubble unfolding the foe's column), dice mode with two taps, and the timer running out on hard. Pictures looked over; fixed overlapping corner cards on a narrow phone.
- **That's all of B8g built.** Ready for your review whenever you are.

## 2026-11-05 — B8g stage F4: dice mode in the new layout

- **Dice mode now goes one roll at a time** (panel → game row → *Fights: dice*). First **your attack**, with their defence written beside it. Then **the exchange plays out**: the swing, met by a parry, block or dodge, or a flinch. Then **where it lands** (the D10) on its own, and the mark lands on their body outline. Then **the damage** less armour, and it floats up over them. Then, if it was bad, **the serious wound** roll with the death roll and any broken bones.
- Before, where and damage came together in one show; now each has its own.
- **Fast mode is unchanged** and still the default; both modes run the same steps, fast just plays them at once and keeps the dice behind the log.
- **Checked:** a new browser test runs a fight in dice mode and checks each show has one step (the D10 for where alone, the damage alone), that a blow floats and lands on an outline, and that no dice are hidden behind the log. The fast-mode test still passes.
- **Next:** F5, the phone layout.

## 2026-11-05 — B8g stage F3: fast mode

- **Fights now play out instead of rolling dice at you** (the new default). Pick a move and the exchange happens at once: the strike swings (a staff sweeps, a spear thrusts, an axe chops), and the other side **parries, blocks or dodges** right as the blow arrives, or **flinches**, **staggers** on a bad hit, or **falls** when they go down (before, they just snapped flat).
- **What it did floats up** over whoever was hit, in red, rising slowly: the damage on easy (with *serious wound* under it), a word on normal and hard (*graze, cut, deep cut, stab, crushing blow, glancing* …). A miss floats *parried*, *blocked* or *dodged*.
- **Body outlines** in both cards: a small figure with the six hit locations. Wounds tint the part, and an icon lands where each blow hit (a slash for a cut, a dot for a stab, a star for a crushing blow), plus broken bones and bleeding. Fatigue is the bar beside it. On normal and hard, the foe's figure only shows what you saw land.
- **The dice are still rolled, just not shown.** A log line with 🎲 has dice behind it: tap it to see them thrown.
- **Prefer the dice?** Panel → game row → *Fights: fast* switches to *Fights: dice*, the old step-by-step way. F4 redoes that mode for the new layout.
- **Checked:** unit tests, the fight browser test (outlines in both cards, floats during the fight, a log line opening its dice), pictures of an exchange mid-swing and the end of a fight.
- **Next:** F4, dice mode in the new layout (one roll per step).

## 2026-11-05 — B8g stage F2: the fight view and the new layout

- **The view swings side-on** when a fight starts: you on the left, your foe on the right. You can still turn, zoom and pan; **⚔ Back to fight** (top of the view) swings it back.
- **Every move is shown, in groups.** *Offensive*: Standard, Quick, Powerful (each with its dice and what it costs), Retreat. *Defensive*: a grid of **parry, block (with a shield) and dodge** × **standard, careful, counter**, each with its dice. **You now choose how to defend**: before, the game picked the best for you. (Dodge can't counter, so that square is empty.) *Move*: walking, running, picking up, drawing, holding your ground, asking to yield.
- **Whichever group isn't yours this round is greyed, and says why**: *"You're defending: they won the last exchange"*, *"…they were quicker when blades crossed"*, *"Not in reach: close in first."* The role swaps that used to happen out of sight are now spelled out.
- **The foe's column mirrors yours.** When you're quicker, their move **lights up** and a line says what they mean to do; when they're quicker, it shows **?** and says they'll see what you do. Their dice show only on easy.
- **On the phone (portrait)** it's all in the bottom sheet for now: the foe's column is one line, and the group you can't use folds to its reason. The proper phone layout (view on top, tabs, tap twice) is F5. **Hold the phone sideways** to see the computer layout.
- **Rules:** one addition, the choice of parry, block or dodge. Everyone else still defends the best way.
- **Checked:** unit tests (a new one for the chosen defence), the fight browser test rewritten for the new layout (the side-on view, every defence offered, the reason shown, the foe's intent), pictures on a phone and a wide screen.
- **Next:** F3, fast mode: the exchange plays at once with the new motions (parry, block, dodge, flinch…), damage floats up, body outlines with wound icons.

## 2026-11-05 — B8g stage F1: the motion library (first pass)

- **Sixteen new motions**, three files in `content/motions/`. **Strikes** for each way of moving that needed one: two-hander (chopped down with both hands), staff (swept round, shoulders turning), spear (drawn back, driven straight), axe and mace (leaning back, then the whole weight dropped), bare hands (a punch). A blade keeps the plain strike. **Defences:** parry (the weapon arm sweeps across; their own for staff, spear and two-hander held in both hands, and for bare hands), block (the shield thrust up and forward), dodge (slips aside and back, leaning off the line). **Reactions:** flinch (a light hit), stagger (a hard one, rocked back), fall (knees go, tips onto its back and lands in `down`), and **finish**, the killing stroke (weapon high, a held breath, all the weight thrown down).
- Each has a contact mark where the blow lands or is met. The page doesn't ask for most of them yet: that is F3. In the fight today only strike (and finish, which is the strike until now) plays.
- **First passes, built from the angles, not drawn by eye.** Judge them on `/models/` → Motions (side and front, slow). Send what reads wrong and it gets tuned.
- **Trap found:** vitest caches the motions folder's index, so a *new* file wasn't seen until `node_modules/.vite/vitest` and `.vitest-cache` were deleted. If the library count looks stale, clear them.
- **Checked:** unit tests (no library problems), the models browser test for every motion at its contact, looked at the pictures.

## 2026-11-04 — B8g stage F0: motions as data

- **Fight animations are data now**, not code. Each one is a small file in `content/motions/`: how long it takes, a few key poses, which part of the body it moves, what follows it, and marks such as **contact** (the moment the blade meets, for timing the parry and the floating damage later). The swing, the guard and lying down were moved out of the code into four files, with the same angles.
- **Which one plays is looked up**, never written as an `if`: by what happens (strike, parry, fall…), by how the weapon moves (every weapon now says: blade, two-hander, staff, spear, axe and mace, shield; bare hands when nothing is held) and, if wanted, by fighting style. The most specific wins; a gladiator can get flashier strikes later with one file and no code. A killing stroke plays the strike until it has its own.
- **Lying down is a motion too**: the body is tipped over by the motion's data, so the renderer's own special case for lying is gone. A dodge can step back the same way.
- **New on `/models/`: Motions.** Tap the first button (*People*) until it says *Motions*. Pick a body, what they hold and a motion; play it at full, half or quarter speed, loop it, look from the side or the front. The time shows, and *CONTACT* lights up as it passes. This is where the motion library (F1, for Sonnet) gets made and where you can judge it.
- **Looks the same in a fight**, apart from one small thing: on guard, the knees no longer bend (the guard only moves the upper body now, so the legs walk normally under it).
- **Checked:** unit tests for the rules and the library (it must have no problems), the fight browser test, and a new browser test that pictures every motion at its contact from the side and the front.
- **Next:** F1, the motion library (Sonnet, brief in the [design](design/fight-feel.md)), and F2, the fight camera and layout, which can be built beside it.

## 2026-11-04 — Planned: how a fight looks and feels (B8g)

- **Talked through your redesign** and wrote it up: [how a fight looks and feels](design/fight-feel.md). The rules don't change; the page, the camera and the animations do. It's on the plan as **B8g, next up, not started**, before B8b edges (the edges will land in the new Offensive group).
- **Agreed:** the side-on fight view, every move shown in three groups with the foe's mirrored, body outlines with wound icons, fast mode by default, one tap on a computer and two on a phone, the attacker's swing as soon as you've picked, the timer (none on easy, normal later, hard 8 s, tunable).
- **Checked the animations:** joints and looping poses are data, but **the swing is written in code**, and the fight poses are a fixed list. So stage **F0** makes motions data (one file each, looked up by act, weapon and style, with a viewer on `/models/`). **F1, the motion library, is for Sonnet**, with a brief in the design.
- **Q50 answered:** numbers float up on easy only; on normal and hard a word does.

## 2026-11-04 — B8a: shields, and a sword and shield together

- **Five shields** as things, with models: **buckler** (small, iron), **small round shield**, **large round shield**, **knight's shield** (pointed, painted), **curved shield** (tall, square). Each reads its row in the shield table: its block bonus and properties. The table gives no weights, so I set them myself (1.5 to 7 kg).
- **The left hand.** A shield goes on the **left forearm**, beside a one-handed weapon in the right hand. A two-handed weapon, or something you carry in both arms (a stool), leaves no hand for a shield, and the other way round: with a shield on, you can't pick up a greatsword until it's off. *Pick up*, *Take from the rack*, *Draw* and *Put away* all follow this. With both hands full, *Put down* and *Put away* take the weapon first, then the shield.
- **The weapon rack has the shields too**, with your Shield skill and each one's block bonus. **Shields from the creator** are carried like your weapons, and you draw them the same way (*Draw a weapon or shield*).
- **In a fight** your card says *"arming sword and buckler"*. When you defend, the best of **parry, block (Shield skill + the shield's bonus) or dodge** is used, as the rules already had. A blow to the left arm can make you drop the shield. You can pick a shield up or draw one as the side action, in or out of reach of your foe.
- **The gladiator** now fights with a shield **three times in four** (a small round shield, a buckler or a large round one) and has some Shield skill. Strike the gong for a fresh one to get the other roll.
- **Not checked by eye:** at the phone's zoom a buckler is a few pixels. The test checks that it's on the left forearm, not how it looks. Tell me if it sits wrong on the arm.

## 2026-11-04 — B8a: your own weapons from the creator

- **Your hero carries the weapons they own**: every weapon chosen or bought in the creator (the default shepherd has the quarterstaff). They're at the belt or on the back, not in your hand.
- **Tap yourself → Draw a weapon.** If you own more than one, it asks which, with your skill and dice for each. **Put away the {weapon}** puts it back. A weapon taken from the arena's rack is yours too, so it can be put away as well.
- **In a fight:** with empty hands you get **Draw your quarterstaff** (one button per weapon you carry). It's the side action and, as the rules say, −1D6 on your next roll unless the weapon is quick to draw. If you start a fight with nothing drawn, the log tells you to draw.
- A dropped weapon of yours lies on the sand like any other until you pick it up. **Shields from the creator** are carried too once shields exist (next). Bows have no model yet, so they're left out.
- **Not yet:** what you carry at the belt doesn't count towards how much you can carry. That comes with pockets and the bag (B6).

## 2026-11-04 — Fighting styles as "when this, do that"

- **How people fight is now data** ([fight minds](design/fight-minds.md)), as you suggested. A style is a list of lines, *"when this holds, do that"*, like people's days. For each part of a round (moving, the blow, the defence, offering to yield), the first line that holds decides.
- **The gladiator's lines:** finish a foe who's down. Ask to yield when wrecked. Pick up a weapon at your feet. Run in. **Press a flagging foe with powerful blows** (new). Otherwise strike and defend by its usual weights.
- **A new style to show how it builds:** the **coward** is the default way of fighting with two lines on top. It asks to yield as soon as it goes badly, defends carefully, and is easy to talk down. A map gives it to someone with `"fights": "coward"`. Nobody has it yet.
- **Ten conditions and eight choices** to build styles from, one file each. A style naming one that doesn't exist fails the tests.
- The fights play as before. The one change is the gladiator pressing harder when you're flagging.

## 2026-11-04 — B8a: seeing the fight, and moving on purpose

- **The panel no longer covers the fight.** On a phone it stays at the bottom, and the view now keeps the fighters in the part above it. On a computer (a wide window) it docks on the right, clear of the zoom and turn buttons, and the fight sits in the rest of the screen. The view follows the fight: halfway between you and your foe, but never more than 5 m from you, so you stay in view when you're far apart. If you drag the view away, your next tap or round brings it back.
- **Tap to move.** While you're not in reach of your foe, tap the ground: a ring marks the spot and you get **Walk there (3.2 m)**, or for a far spot **Walk there (5 of 8.4 m)** and **Run there (a roll)**. Tap a weapon lying on the sand and you get **Walk / Run to the hunting spear**, which stops beside it, and then **Pick up** once you're within 3 m. With empty hands, the two nearest weapons are offered as buttons too. A line says *"Tap the ground to go there, or a weapon to go to it."*
- **In reach of a foe** a tap only tells you that you have to break off (retreat) first, as the rules say. You can still pick up a weapon lying within reach.
- **Tried:** the arena test taps a spot and checks the choice, the view's aim on a phone and on a wide screen (pictures `fight-plan`, `fight-wide`).

## 2026-11-04 — B8a: the upper hand sees the other's choice

- **Choices are declared in reverse order** (your note). At the start of each round, whoever has the upper hand knows what the other means to do before choosing. The line sits above your buttons: *"Arruns means to strike with all their strength."*
- **Who has it:** in a melee, the **attacker** (no roll: they have the fight in hand). Before blades cross, the two of you roll **Reaktion** once you're within 12 m (a run and a reach). Further apart nobody has it, and both choose blind. The log says *"You are quicker: you see what Arruns means to do"* or *"Arruns is quicker: they will see what you do."*
- **When they have it, they choose knowing yours.** Counter or defend carefully, and they're likelier to strike quickly. Strike hard, and they're likelier to defend carefully or counter. A fighter whose style never counters still won't.
- **That Reaktion roll also decides who attacks if blades cross that round**, so there's no second roll. **The quicker side also goes first in side actions**: if you both go for the sword on the sand, they get it.
- **A note on the book:** the text we have says turn order is by Reaktion and tactics *may* be chosen hidden. I didn't find "declared in reverse order" written out, so it's down as your rule (decisions).
- **Tried:** unit tests for who has it, the roles, the sword race, the answers; the arena test now makes the hero quick and checks the line shows.

## 2026-11-04 — B8a: your notes on the third fight

- **No walking through each other.** A move now stops where it first comes within reach of a foe, so two fighters closing in meet in the middle.
- **The first blow gets a tactic.** When blades cross, the round pauses ("Choose how to strike or defend") and you pick a strike or a defence in your role. Then the round goes on.
- **The log waits for the dice.** The line about a blow is written after the glass dice land, not before.
- **Advantages as dice:** each is +2 damage, and every +4 is a die, so 2 advantages are +1D6 and 5 are +2D6+2. With a Dangerous weapon each is +1D6, as before.
- **Yielding costs your weapon.** If your plea is granted you lay your weapon down, and it stays on the sand. **Each time you've yielded to someone, your next plea to them is 6 harder.** This is remembered and saved.
- **A beaten foe asks to yield.** When they're far enough gone (fatigue against their shock roll, wounds, broken bones, being on the ground, empty hands), they lower their weapon and ask. You get **Accept their surrender**; any other choice fights on, and they won't ask again until they're worse off. The gladiator holds out longer than most. A badly hurt gladiator from an earlier fight asks at once.
- **A broken leg, hip or spine puts them on the ground**: they lie there awake, can't move or retreat, and fight at −1D6 ("on the ground" in the details). **A broken arm drops what it holds.** You, the hero, limp on outside a fight (as if on a crutch) so you're never stuck before healing exists.
- **Broken bones and pain:** the rules give a broken leg or arm only **1 pain** (−1D6 on fighting and moving); a hip or spine 2. That's on top of the wound itself, and the leg now also keeps them down. On normal you see "in pain" on the gladiator's card, not the number.
- **The knocked out see nothing** now (they used to notice you).
- **The far-away sheet shows their face.**
- **Moved to B8f** (fights out in the world): a foe waking up deciding to flee or talk their way out, and **attacking someone lowering their view of you** (attacking is a wrong already in the standing rules, as *harm*; it just isn't hooked to fights yet).

## 2026-11-04 — B8a: your notes on the second fight; a weapon rack and a gong

- **A weapon rack** stands by the west gate (north side). Tap it → *Take something from the weapon rack* → a list of **17 weapons**, each with your skill and dice for it and its properties: arming sword, short sword, sabre, rapier, bastard sword, greatsword, dagger, hand axe, battle axe, great axe, hunting spear, cudgel, steel mace, morning star, war hammer, flail, quarterstaff. The one you pick is in your hand. Put it down (tap yourself) to take another. Any kind can be a rack: it says what family it stocks (`stock`), so an armoury's rack later is the same thing.
- **A gong** stands by the west gate (south side). Tap it → *Strike the gong: call a fighter* → **novice, capable, skilled or master**. A fresh gladiator rolled at that level takes the old one's place, healed (or alive again). The level isn't saved yet: after a reload it's the map's novice again.
- **Attack from anywhere.** Tapping someone far off now asks *Walk up and talk* or **Attack**, so you don't walk up first. In a talk the button is *Attack* too (it was *Fight*).
- **Ask to yield**, every round: the best of Argue and Charm against how hard your foe is to talk down. The gladiator is hard (16); anyone else is easier (8). It gets easier the more tired and hurt they are than you, but never below 6. On easy the button shows the number. If they grant it, the fight ends and they spare you. If they refuse, an attacker has lost the blow and a defender still defends.
- **A serious wound says what it does**, in our own short words: "a wound to the right arm, bleeding 2 a round, dazed, may break the ribs". This shows in the third step and in the log.
- **The dead and the senseless don't talk.** Tapping them says "Arruns is dead" or "lies senseless", with no skills to try.
- **Your questions:**
  - *Melee, ranged or mystic phase?* Not yet. There is only melee. Choosing the phase comes with ranged (B8d), and mystic with magic (B9).
  - *1 against 2?* Not yet; that's B8c, after 1v1 feels right, as you said.
  - *Does the weapon count in the opening roll?* Yes, one property does: **Reach** adds its number in D6 to the Reaktion roll when blades first cross. The hunting spear (Reach 2) and the greatsword (Reach 1) now let you try it. Nothing else about a weapon counts there.
  - *A heavy hit kept them the attacker even though it was parried?* If it hit, it wasn't parried. Each blow is attack against defence, and a tie goes to the attacker. With a plain defence, **you take over only if your defence beats the attack**. *Defend carefully* needs to beat it by 10. *Counter* always takes over, hit or not. So after a blow that landed, the attacker keeps going. The log line now says "against your parry … : it hits", which may have read as a parry.

## 2026-11-04 — B8a: your notes on the first fight

- **You throw only your own dice.** The gladiator's rolls are written beside yours, not thrown.
- **A blow comes in steps**, each waiting for OK: first **who hits** (attack against defence, and any advantages), then **where and how much** (the D10 for where it lands, the damage dice, the extra damage from advantages on its own, less armour: "Damage 12 + 2 extra (1 advantage) − armour 6 = 8 gets through: 2 fatigue"), then on a serious wound **its D10** and the death roll.
- **The log gives each pool and its make-up**: "You strike: 2D6 (Sword 2D6 untrained) = 13 against Arruns's parry 2D6+2 (Sword 2D6+2) = 6: it hits." Tactics, picking up, pain and wounds show as their own +1D6 or −1D6.
- **Equal attack and defence:** the rules already give a tie to the attacker (now a test says so, and the log says "a tie: the attacker wins it"). What looked like a dodge was most likely a hit that glanced off the gladiator's armour; the log now says that in numbers.
- **Each side has a card**: weapon and skill dice, a fatigue bar (full: where most people fail the shock roll), and how they are. **By difficulty**: easy, both sides in numbers; normal, yours in numbers and the gladiator's in words ("tired", "in pain"); hard, your own fatigue in words too.
- **Your condition** (the new **You** button bottom left, or tap your card in a fight): fatigue and where each point came from ("6 / 9 from blows taken, 2 / 9 from powerful strikes"), the shock roll it's against, how fast it comes back, the dice taken off each kind of roll and why, and the wounds, pain, bleeding and breaks. On easy, tap the gladiator's card for theirs.
- **Q48: untrained is 2D6** now, as you said. The shepherd with a sword is less hopeless.
- **Q49:** the fight ends when no one is left to fight and you press **OK** (it was *Walk away*). Nothing is restored then. **Fatigue comes back one point at a time**: a point every 1, 2 or 4 minutes of world time (easy, normal, hard), three times as fast **sitting down**. With the clock stopped, a real second counts as a world minute so it still comes back.
- **The knocked-out gladiator stays down** until their fatigue is gone (they used to get up when you walked away). If you're the one knocked out and spared, you lie there until you come round.
- Save version 8 (fatigue now remembers where it came from).

## 2026-11-04 — B8a: a fight to the death in the arena (first playable)

- **Try it:** `/spike3d/?map=arena`. Weapons lie on the sand by the west gate: an arming sword, a quarterstaff, a hand axe, a cudgel. Tap one → *Pick up*. Walk to the gladiator at the far end, tap them → **Fight**. (The default shepherd fights best with the **quarterstaff**: staff is their skill. With a sword they roll 1D6, see Q48.)
- **One choice a round**, in a panel low on the screen: *close in* (walk up to 5 m) or *run in* (10 m, a roll), *pick up* a weapon within 3 m, and once blades cross either a strike (*standard*, *quick*, *powerful*) or a defence (*defend*, *defend carefully*, *counter*), or *retreat*. The panel shows the round, the distance, your role, and both sides: weapon, skill dice, fatigue, wounds, pain, bleeding, what holds you back.
- **The rules run it** (`core/combat.ts`, new, tested): a melee opens within 2 m on Reaktion rolls; attack against the best defence you have (parry, block, or dodge); tactics change the dice and cost fatigue; who attacks next round follows the defence tactic; hits go through the wound tables and death rolls; the end of each phase brings bleeding and the shock roll. Advantages all buy **more damage** for now (choosing edges is B8b).
- **The world plays it out.** The clock stops and everyone else waits. The fighters walk round pillars to where the round sent them, the striker swings, a blow that makes you drop puts the weapon on the sand 1–3 m away (pick it up as your round's side action), the knocked out and the dead lie on their backs.
- **To the death (Q46).** The gladiator finishes you if you go down. If you win, you choose: *Finish them* or *Walk away*. Who died stays dead through a reload (injuries are saved on everyone, save version 7). A dead hero gets only *New game*.
- **Weapons are things now:** each is a kind (under a new `weapon` family) that names its row in the weapon table, so its skill, damage and properties come from there. They lie where they fall and are saved. Held, a weapon is in the **right hand** (the arm forward, the blade out), and doesn't slow you like something in both arms. Things a map lays outdoors can now be picked up generally.
- **The gladiator** is a new kind of person (a soldier: sword main, dodge side, soft leather), novice here so you have a chance. How someone fights when nobody steers them is a **fighting style** (`content/combat/styles.ts`): the gladiator presses hard, runs in, and finishes what it starts; anyone else doesn't kill someone who is down.
- **Anyone can be fought**: *Fight* is in everyone's talk sheet. Fighting villagers has no consequences yet (that's B8f).
- **Not yet:** shields and the left hand, armour on the hero, wounds shown on the hero card or on bodies (B8e), edges (B8b), several fighters (B8c).
- **Questions:** Q48 (rolling an untrained combat skill), Q49 (when the scene ends after a fight).

## 2026-11-04 — Combat prework: the rules, damage and wounds, an arena

- **The rules in our words.** I read the fight and damage chapters and wrote them up as a working summary: [combat rules](design/combat-rules.md). It covers rounds and phases, melee roles and tactics, several fighters, ranged, edges, weapon properties, damage, the after-effects, falls and burns. It's mechanics only, with book pages so you can check a rule. Where the book is unclear, the page says "reading".
- **Damage and wounds are built** (`core/damage.ts`). A blow lands on a body part, armour comes off, and the damage table gives fatigue. At 10 or more there's a serious wound from one of six tables (cut, crush, thrust, brawl, fall, burn; all 280 rows, mechanics only, no book text). Then the death roll, break and amputation risks, and the after-effects on the person: pain, wounds per part, bleeding, infection, fire, broken bones, lost eyes and teeth. Bleeds, fires and infections merge as the rules say. Injuries weigh on the right rolls (a wounded sword arm on combat, a torso wound on death rolls). At the end of a phase come bleeding, fire and the shock roll, and the end of the scene clears fatigue. Fall and burn dice are in too. It's all tested, but not yet in the world: nothing hits anyone until combat (B8a).
- **The plan:** [combat](design/combat.md) maps the rules onto our live world in metres (the bands become ranges, cover is real geometry, NPCs fight by behaviour, visible injuries read the same data). It sets the order of vignettes: sparring, then edges, several fighters, ranged, visible injuries, fights out in the world.
- **An arena to test in:** `/spike3d/?map=arena` is a 30 × 15 m oval behind a palisade with gates east and west. Inside are four pillars (they block sight, for archers later), two low walls (they don't), barrels, crates and a woodpile. Map rule `oval` (written by a Sonnet helper) places a wall round an ellipse with gaps for gates; new kinds `pillar` and `lowwall`.
- **Questions:** Q45 (the bands in metres), Q46 (start with a sparring match where no one dies?), Q47 (do two short effects from one blow add up?).

## 2026-11-04 — B6, first slice: weight and carrying capacity

- **The rule (your call today):** you carry 5 kg for each die of Physique and 1 kg for each pip, without trouble. 3D6+2 carries 17 kg; the default shepherd (2D6+3) carries 13.
  - **Toil and haul** (*Slita & släpa*, the expertise the book gives for heavy loads and rough work) adds half as much for its own dice: 4D6 adds 10 kg.
  - **Dwarves** carry 8 kg more. Their *Short and stout* trait takes 8 off their load, and one kilogram over is one load point. It's a new grant in the creator (`belastning -8`), so map dwarves have it too.
- **What I found in the book:** there's no rule for turning kilograms into load, as you said. But there is a **load scale** that armour, heat and mounts already use, in steps of 8 points (minus dice on movement, reaction and movement skills, and base fatigue). When fatigue comes, each kilogram over your capacity becomes a load point on that scale, so armour, heat and what you carry all add up in one place.
- **For now nothing over capacity can be carried.** Picking something up says why: "it weighs 20 kg, and you can carry 13 kg".
- **Everything that can be taken has a weight:** a stool 3 kg, a keg 16, a sack of grain 20, a footlocker 12, herbs 0.2. Tables, beds and anvils are still too bulky to carry alone, whatever you can lift.
- **Shown:** tap a thing for what it weighs; tap the hero for what you can carry.
- **Next in B6:** items as kinds with shapes, and the pockets and bag grid.
- **Try it:** Hamlet. Tap the hero (13 kg with the shepherd), then try to pick up the sacks in a house (20 kg) or a keg (16). A stool or a footlocker (12) works.

## 2026-11-04 — B3b done: borrow, give back, argue, threaten; found things go home; arms that carry

- **Talk about what you hold.** Holding a stool from a house, tap one of the people who live there:
  - **Give it back**: no roll. If it was taken, they think a little better of you again.
  - **Ask to borrow it**: a friend says yes, someone cross says no, anyone else needs asking well. It's yours until this time tomorrow. Not home by then, they count it as taken, whether they see it or not.
  - **Argue it's yours to keep**: a persuading roll, harder for something that matters to them. If it fails, they like you less.
  - **Threaten them into letting you keep it**: harder against the bold (a guard, a tirak), easier if they're afraid of you. If it works they like you less; if it fails, they answer it (maybe a guard is fetched).
- **Found things go home.** Leave something lying out of place and someone of its household who comes near carries it back where it stood. Anyone who likes order (dwarves, guards, officials, the devout) does it for anyone's things.
- **Rough edges fixed:**
  - **The arms hold it.** Anyone carrying has their arms forward over the thing, walking or standing, and it sits at their chest.
  - **A moved thing stops your feet where it lies**, and its old spot is free to walk on.
- **Moved on:** buying needs money, and showing a weapon needs weapons. Both come with items (B6).
- **Next up: B6, items and inventory.** The grid and items can start, but I need the page of the carried-weight rule from you for how kilograms count.
- **Try it:** Hamlet. Pick up a stool in a house, then tap one of the people who live there. Or put it down in the street near one of them and watch them bring it home.

## 2026-11-03 — B3b, first slice: picking things up, carrying, stealing unseen; Q43

- **Pick things up.** Tap a stool, a broom, a keg, sacks, a basket, a footlocker… → *Pick up*. It's in the hero's arms (small for now, with no carrying pose yet). You walk slower and can't sit, light a fire or take something else until you **put it down** (tap the hero → *Put down the stool*). It stays where you put it, through a reload. Tables, benches, beds and the anvil are offered too, and are too heavy to carry alone. Hearths and shelves can't be taken.
- **Where it goes decides what it is.** Moving a stool about its own room is fine. Carried into another room of the house, it's *moved*; out of the house, *taken*, for whoever sees it go. After that **its household know it** whenever they see you with it ("That's our stool!").
- **Steal unseen.** Small things (herbs, a basket) can be *slipped away unseen*: a sleight-of-hand roll, easy alone, harder for something bag-sized or with anyone watching. Done well, no one ever knows, and it's never recognised on you. Fumbled, you still have it, but whoever was looking saw you steal it.
- **What it's worth to them.** A wrong to a thing weighs more for its value against the owner's wealth (a poor family's keg matters; a rich house barely notices), and more again for its importance. Prices are a first guess until money comes (B6).
- **Leave** to make yourself at home now covers moving things about, not taking them away.
- **Q43 (your answer B):** on easy, the eye or question mark now floats over anyone within 30 m who noticed you, even in the dark or behind a wall.
- **Still to come in B3b:** borrow and give back, argue it's yours, threaten for it, buy (needs money), people bringing found things home, and weapons you show (needs weapons). Known gap: a moved piece's old spot still stops your feet, and the new one doesn't.
- **Try it:** Hamlet, panel → Game: easy. Walk into a house, tap a stool → *Pick up*, walk out past someone who lives there, then tap the hero → *Put down*.

## 2026-11-03 — B3c done: rooms off limits, fading, fight or fetch, whose is this; a door fixed

- **Fix: a door seen from inside.** In the houses across the road from the inn, the door is in the far wall, and from inside you saw a blank wall. It was only drawn on the outside face. Now it's drawn on the inside too, with a frame.
- **Whose is this.** Stepping into a house, or into another room of it, now tells you whose it is and whether it's open to you, e.g. "Someone's house: guest room. Not yours to be in without leave." On easy it names the household ("Adriel and Tam's house"). A tapped thing says it too.
- **Parts of houses are off limits** (your question). Each kind of room says what it welcomes and when. In the inn, the taproom is open to anyone, 6 to midnight. The guest rooms and landing upstairs aren't, until you **ask the innkeeper for a room for the night**. That's a yes unless they're wary of you; no coin changes hands yet, since there's no money. Shops are open in their hours; a home is only its household's.
- **Being where you aren't welcome is a wrong too**, for whoever sees you there, once a visit. Walk into a villager's home at night with them in and you get a grumble.
- **Views fade** (your Q44): a point a day for country folk. Being fetched for is forgotten in about six weeks. Each culture sets its own pace.
- **Who you are, and fight or fetch:**
  - Rank gets off lightly: a noble's wrongs are answered much later.
  - Fear: each witness weighs how dangerous you look (your physique, plus marks like scars or a frightening look) against their own nerve. A trukh frightens a farmer, but not a tirak. Someone afraid answers later; instead of walking up to scold they stare, and instead of squaring up they fetch help.
  - The bold (a tirak, a guard) square up to you themselves instead of fetching the guard.
  - Weapons you show come with items.
- **B3c is done.** An item's value against the owner's wealth, and its importance, move to B3b, where taking things comes in.
- **Try it:** Hamlet, panel → Game: easy. Go up the inn's stairs (it says it isn't yours), then ask the innkeeper for a room. Or by night, walk into a villager's home while they're in.
- **Next:** B3b, the ways to take.

## 2026-11-03 — B3c, first slice: owners, how people see you, and what they do about it

- **Things have owners now.** What stands in a house is its household's; what stands among the houses outdoors is the town's; the wild is no one's.
- **Doing it anyway is never blocked.** But whoever **sees** you (from B5) thinks less of you. Each person holds **their own view of you, −100 to +100** (your Q38), and it's kept in the save. The owner minds most, a neighbour half as much.
- **What they do depends on where their view lands.** The Hamlet's country folk **grumble** (they stop and stare), then **scold** (they walk up to you), then **fetch the guard** (they go to the nearest guard and tell them, and the guard comes to you). Past that they **square up**, which stands in for fighting until there's combat. Each says a line. **Who you are** counts: if their people are cold to yours (country folk and a tirak), they react sooner.
- **Word spreads** when two people stand together, about once an hour, good or bad. You can be in trouble with someone who never saw you do anything.
- **Not everything is a wrong.** You can sit down in the inn (6 to midnight) or a shop in its opening hours, sit on the town's benches and light its torches. Putting the torches out is a wrong.
- **Ask leave:** talk to someone with a home → *Ask … if you may make yourself at home.* If they like you it's a yes; if they're cross, a no; otherwise you have to persuade them. It lasts until midnight.
- **Advantages count** (Q38): a talk that wins someone over moves their view more, the more advantages you rolled.
- **On easy:** after a wrong you see who saw it and by how much, and in talk their number ("Their view of you: −13").
- **Each place has a culture file** (only *country* for now) with the weights and where each reaction starts. It's a first guess, so tell me what feels too harsh or too soft.
- **Saves from before today are dropped.**
- **Try it:** Hamlet, panel → Game: easy. In the inn, put out the hearth while the innkeeper is looking (they scold you), light it and put it out again. Or by night, in front of the guard by the green, put out a street torch.
- **Q44:** should a bad view fade with time?
- **Next:** B3c's second slice: fight or fetch by how dangerous you look (physique, weapons shown, scars) against their leaning; rank and fear (a trukh).

## 2026-11-03 — Leads: ask anyone, coax the reluctant, study the statue

*Recorded:* the statue and Saint Hesma's well are **test leads** (your call): the well has no ending on purpose.

*Fix, same day:* studying first fell back on **Wisdom** at −2D6 for heroes with no knowledge skill. Wisdom is never rolled (your note), so now **Study the statue only shows if you have one of the knowledge skills**. The checks now flag any verb or lead that tries to roll Wisdom.

Your three notes on leads, built:
- **Ask anyone.** Talking to anyone now offers **Ask about something you know…**, which lists every open lead. Most people say they don't know ("Can't help you there, sorry"), so the menu no longer gives away who cares.
- **Some need coaxing.** The miller on the lane knows about Saint Hesma's well but holds back ("Old stories. Best left where they are."). Then **Press him about Saint Hesma's well** appears: a persuading or charming roll, easier if he likes you, and a failure sours him a little.
- **Study the statue.** Once you have its lead, tapping the statue offers **Study the statue**: occultism, cultural knowledge, theology, history or legends, against 14. It's a hidden read, as you decided for knowledge rolls: one try, no dice shown, and a failure gives a plausible wrong reading that goes into your journal as if it were true. Read right, it tells you the key is a well-key and that she faces west into the brambles, and it gives you the well lead.
- **Quests next to leads:** recorded on D2. A quest is a lead with someone waiting for it, in the same journal.
- **Lead notes** now have room for "needs coaxing" and "studying it" ([template](design/talk-openings.md#adding-leads-one-file-each-and-a-lead-note-agreed-shape-q42)).

## 2026-11-03 — B11, first slice: leads

- **A statue stands by the Hamlet's west road**, a weathered stone woman holding out a key. **Tap it:** "Lead added: The statue by the west road."
- **Asking comes by itself.** Talk to someone who might care (the innkeeper, a guard) and *Ask about the statue by the road* is among the choices. No roll: they care, so they tell. The innkeeper's answer hands over **the next lead**, Saint Hesma's well, which the miller walking the lane and any dwarf can be asked about. Anyone else isn't offered it.
- **The journal:** a **Leads** button bottom left. Each lead shows what you know, growing as you're told more. It's greyed once nobody has more to say (or it's solved). On easy it also says who might still know more.
- **Built to be added to,** as agreed (Q42): each lead is one file. Send me a **lead note** (template in [openings](design/talk-openings.md#adding-leads-one-file-each-and-a-lead-note-agreed-shape-q42)) and it becomes one. Actions can give a lead too, and an action can need one (*search the statue's base* only once you know why).
- **Not yet:** overheard and carried leads, your past, quests, leads going cold, and anything that solves the well. **Saves from before today are dropped** (the save now keeps leads).
- **Try it:** Hamlet, walk west along the road to the statue and tap it, then go back to the innkeeper in the inn.
- **Next:** B3c, owners, the scale and consequences.

## 2026-11-03 — B5: people see and hear you

- **Sight is rolled** (your Q35): Alertness against 8 when you enter a map and every six hours of world time. A failure gives a narrow, short view; each advantage reaches farther and wider. Waking will roll it too once there's sleep; until then the panel has a **Roll sight** button.
- **Everyone in a map rolls too**, with their own sheet, and **sees** you: in their cone and range, on their side of the walls. Night shortens it, unless they're a tirak with darkvision (that goes for you too). A flame you carry shows you from far.
- **They hear you:** your footsteps (a few metres), lighting or putting out a fire, and **Call out**, new when you tap the hero (about 40 m). Walls muffle sound.
- **They react** (new behaviour files): **watch** (stop and face you) and **investigate** (go and look where the noise was). In the Hamlet: at night the guard watches you if they see you and goes to look at what they hear. By day a shout turns the villagers on the green and brings the guard over.
- **On easy** (new **Game: easy** button in the panel): the sight roll shows, with a word for how sharp your sight is, and an **eye** or a **question mark** floats over whoever sees or heard you. On normal and hard it's all rolled unseen. **Q43** asks whether the marks should show on people you can't see yourself.
- **Moved on:** owners recognising their things carried openly needs carrying and owners, so it's now part of B3c/B3b.
- **Try it:** Hamlet map, panel → Game: easy. Set Night and walk up to the guard by the green. By day, tap the hero → Call out.
- **Next:** B11, leads (the statue on the Hamlet road).

## 2026-11-03 — Leads agreed and in the plan (B11)

- **Q42 answered: the shape is agreed.** Leads are built to be easy to add to: **each lead is one data file** (title, what you know, ways in, who cares, what they say, what it opens, when it ends). You can send in a **lead note**, like the action notes, and I make it a file. Template and table: [openings → adding leads](design/talk-openings.md#adding-leads-one-file-each-and-a-lead-note-agreed-shape-q42).
- **In the plan as B11**, after perception (B5), since overheard leads need hearing. It can be pulled forward if you want it sooner.
- **Next:** B5, perception.

## 2026-11-03 — Talk offers only what's open; the portrait is 3D, finer; leads thought through

- **Your answers** ([decisions](decisions.md)). Q39: **3D, finer** is the portrait; the switch and the painted one are gone. Q40: with anyone you can **ask about their work** (no roll), **size them up**, **ask what they know**, **keep them busy** and **frighten them**. Picking a pocket will start from sneaking. Q41: several ways in, quests are leads, and free leads can be found.
- **Talk now offers only those.** Comfort, persuade, law and the rest wait until something opens them: their state, a situation, a lead. A villager now has five choices, not fourteen.
- **Leads, thought through** as you asked ([openings](design/talk-openings.md#leads-thought-through-agreed-q41q42)): what a lead is, six ways in (found, told, overheard, carried, your past, asked of you), how one leads to the next, how it ends, how you see them. Then a small first slice to build. **Q42** asks whether that's the shape.

## 2026-11-03 — Talk fixes; openings for talk, for discussion

- **The log no longer hides behind the choices:** they sit under it, overlapping only by a soft fade.
- **The guard's portrait shows his face.** The camera aimed at the top of what he carried (a spear held upright); it now aims between his shoulders and crown, from the body's own joints.
- **Your notes on hooks** are kept as written ([vision](vision/2026-11-03-director-notes-2.md)) and worked into a proposal for discussion: [openings](design/talk-openings.md). Every try gets an *opening*, the reason it's on the table: **always** (a few things with anyone), **their state** (grieving → comfort), **a situation** (caught with their chair → law, argue, threaten), **a lead** (the hooks you collect: something found, heard, given by a talk or a quest), or **what you know** (your Law notices it's theft). Nothing built yet.
- **Two questions:** Q40 (what's open with anyone) and Q41 (how leads are held and seen).

## 2026-11-03 — Fires easier indoors and on embers; B3d: talking to people

- **Lighting a fire** (your note): **easier indoors** (−2: dry, sheltered, kindling at hand) and **much easier on embers** (−4). A fire you put out keeps its embers; once lit, they're gone. A villager's hearth at dawn is now a 4 (or a 2 on embers) instead of a 6. Embers don't cool with time yet: that waits for days on the clock (C2).
- **Tap a villager to talk.** The hero walks up; they stop and turn to you. The panel shows their **portrait**, name, people and calling, and how they seem to feel about you, with the **log** below and the **choices laid over it**.
- **The choices** are every social try the skill library has for who they are, the same rules as the 2D skill map: size up (hidden: you never know whether you read them right), ask, make your case, show you know the land, sweet-talk, frighten, lie, keep them busy, and more. Each is rolled with your sheet and made easier or harder by their mood, how their people see yours and what their calling leans to (the log says why). Their patience runs out, and **what each one remembers of you is saved**.
- **Three portraits to compare** (Q37; the small button on the portrait switches them, and the choice is kept):
  - **3D**: their own body close up, lit where they stand (so a face with the sun behind it is dark).
  - **3D, finer**: the same at twice the pixels. It shows how blocky the bodies are up close.
  - **Painted**: drawn per pixel from their look (skin, hair, beard, hat, clothes, a tirak's jaw and tusks, an elf's ears, a missla's big eyes).
- **Try it:** Hamlet map, by day, tap someone on the green. **Saves from before today are dropped** (the save now keeps what people remember).
- **Still to come in B3d:** social conflicts (the several-round kind), rolls opposed by their own sheet, and leave as an outcome (that joins B3c).
- **Next:** your pick of portrait, then B5, perception.

## 2026-11-03 — B4: everyone in a map has their own character sheet

- **Every person in a map has their own sheet**, rolled from who they are, the same every time. Their **level** is what the map says, or drawn: mostly capable, a quarter novices, a few skilled, a rare master.
- **A people's gifts are fixed** (your answer to Q27): a tirak always has darkvision and keen smell at 4D6, novice or master. Gifts that are rules (claws & tusks, poison-tough) are listed by name, for when the rules need them.
- **Everyone has the basic skills** a new character starts with (2D6), unless their people can't: dwarves neither ride nor swim.
- **Villagers roll with their own sheet** when they light their hearth at dawn. Most have no Survival, so they use **Agility at −2D6**, as the rules allow anyone without a fitting skill (now true for the hero too). A villager may fumble a few tries before the fire takes.
- **See it:** *Kinds of person* page → **Show: Who lives in Hamlet** → tap anyone for their sheet. Or pick *Tirak* and any kind: their gifts have a section of their own.
- **Your answers are recorded** ([decisions](decisions.md)): the portrait gets chosen by trying three side by side when B3d starts (Q37); how people see you is held by each person and spreads when people meet, with advantages in a challenge scaling it (Q38).
- **Next:** B3d, talking in 3D.

## 2026-11-03 — Your notes on people, taking things and consequences, sorted into the plan

- **Your notes** are kept as written in [vision](vision/2026-11-03-director-notes.md), with a digest. Nothing was built from them yet, as you asked.
- **New order** ([decisions](decisions.md)): **B4** sheets on people → **B3d** talking (portrait, log, choices over it) → **B5** perception (owners recognising their things) → **B3c** owners, the scale and consequences → **B3b** the ways to take. **Inventory (B6) moves later**, until you've found the carried-weight rule.
- **The design sketch** is in [actions](design/actions.md), under "Taking things, and what follows". The stair's six ways (argue or threaten, borrow, move, buy, just take, steal unseen), each mapped to a roll mode we already have. One scale per person, moved by the kind of act, the value against the owner's wealth, and importance. Consequences that start at different points by culture and by who you are. Fight or fetch help, by their leaning against how dangerous you look. Most of it rests on parts the 2D skill map already has (mood, relations between peoples, leanings, social conflicts).
- **Two questions** for later: Q37 (what the portrait is) and Q38 (who holds the scale).
- **Next:** B4, sheets on map people.

## 2026-11-02 — B3a: tap a thing, and do something with it

- **Tap a thing** in the 3D world (or close to it: thin torches are easy to hit) and a sheet comes up with what it is and what you can try. Choose, and the hero walks up to it and does it; if it takes a roll, the dice show it. Tap the **hero** for what you can do where you stand.
- **What you can do so far:** **light** a fire that is out and **put out** one that burns (hearths, ovens, forges, torch posts, door torches, campfires). Lighting is an easy Survival roll (harder in the rain out of doors) and takes ten minutes of world time; a fire put out has no light, flame, smoke or fire for the magic. **Sit** on a stool, a bench, an inn bench or a bed; walking gets you up. **Make a fire here**, but not indoors and not among the houses (three or more within 20 m count as the village). The **skill library's tries** on things show up too (search a footlocker, climb a tree, and so on), rolled with your best fitting skill.
- **The villagers light their hearths at dawn**, through the very same action: on the Hamlet map, put out a house's hearth (or the inn's) at night; between six and eight they go to it and light it.
- **Built as a frame** that later actions plug into as files ([what was built and how to add to it](design/actions.md)): offer, gates, roll, outcome. **Owners are a stub** (everything is allowed) until B3c; villagers have no sheets yet (B4), so they roll 3D6.
- **The hero who acts** is the character open in the creator, if it has skills; otherwise the default shepherd.
- **Gone:** the panel's *Nearest hearth* button (tapping does it now). **Saves from before today are dropped** (the save now keeps flags too).
- **To tune when you've tried it:** a stool is sat on facing its own front, so at a table you may sit with your back to it.
- **Next:** B6, items and inventory. When we get there I need the page of the carried-weight rule.

## 2026-11-02 — Q33–Q36 answered; smoke and door torch hidden inside their own house

- **Inside a house, its own chimney smoke thins away and its door torch is hidden** (F1, F2, your answer to Q36). The neighbours' smoke and torches stay. **Try it:** walk into the home on the Spike map, or the inn, at dusk.
- **Answers recorded** ([decisions](decisions.md)): the action frame and order (Q33); inventory by tap and auto-pack, being over-encumbered gives base fatigue, lifting is a Physique roll (Q34); sight rolled against 8, shown on easy only (Q35).
- **One small ask for later (B6):** I can't find the carried-weight rule in the text I have (only armour's encumbrance table and gear weights). When we get to inventory, the page number would help.
- **Next:** B3a, the frame for actions, and lighting a fire.

## 2026-11-02 — Your notes on inventory, B3, found maps and sight, sorted into the plan

- **Your notes** are kept as written in [vision](vision/2026-11-02-director-notes-2.md), with a digest.
- **B3 is split into a frame and slices** (B3a–B3d), sketched in [actions](design/actions.md): offer → gates → resolve → outcome. A lot of it exists from the 2D days (the skill hooks); what's new is permission, requirements and changing the world.
- **Inventory (B6) grew** (shapes, pockets, bag, add-ons, weight → base fatigue) and moved up beside B3. **Crafting (B10)** is new, from your smith example. **Maps you find (D4)** are new. **Rolled sight** went into perception (B5). The smoke and torch faults are **small fixes F1, F2**.
- **Questions Q33–Q36**: the new order, inventory on a phone and how carried weight counts, how sight is rolled, and what exactly is wrong with smoke and torches.

## 2026-11-02 — Dice: dropped from higher, rethrown when they land badly, OK to close; D10+n

- **Dropped from a height** along the longer side of the screen (from the side on a wide phone, from the bottom when it's tall), so they bounce more before they roll out.
- **A die that stops on another die, or tilted, is thrown again**, as at a table: it hops up and is tossed back toward the middle. Before you see anything, the game tries up to four throws and picks one where every die ends flat on the glass.
- **The dice fit the screen:** they're smaller on a small or wide screen and when many are thrown, so a wide phone with ten dice has room for them all side by side.
- **OK or auto:** a new setting. By default the result stays until you press **OK**, which floats at the right in the game's button style. The other choice is to let the result go by itself, as before.
- **Sums of other dice:** a roll like D10+2 now works next to 3D6+2 (`rollPool` takes the die size). The panel has *Roll D10+2* and *Roll 10D6+2* to try them.
- **Why the result is rolled first and then the faces are painted on**, instead of reading the dice: see the decision of the same date.
- **Try it:** 3D world panel → Game row: *Rolls: press OK / go by themselves*, and the test rolls.

## 2026-11-02 — Dice on glass with physics; D100 as two D10s

- **The glass dice are physical now:** they are thrown in from the bottom, tumble, bounce off the edges of the screen and off each other, and roll to a stop, with soft shadows on the glass. The rules still decide: the whole throw is worked out first, then each die's faces are laid on so that it comes to rest on what was rolled. A six that splits glows when it settles and stays put; its two dice drop out of it and bounce off it.
- **A D100 is two D10s**, real ten-sided dice: one with 00, 10 … 90 and one with 0 … 9 (00 and 0 make 100). A D10 roll in the creator is one D10. The icons show a D100 as two numbers too.
- **On glass is the default** (your answer to Q32). If you've set another level, that choice stays.
- **New dependency:** `cannon-es`, a small physics library (about 90 kB, loaded only when dice are thrown on glass).
- **B3 waits** for the talk you want to have first.

## 2026-11-02 — B2: one roll system, shown three ways

- **Every roll goes through one place** (`core/dice.ts`): open rolls (a six is taken away and rolls two new dice), plain pools, and the creator's table rolls. A roll comes back as plain data that says what each die showed and which six it split from, so it can be shown and saved. The skill checks and the creator use it; seeded rolls come out exactly as before.
- **Shown at the level you pick** (one setting for every page): **dice on glass**, real 3D dice thrown up over the game that tumble and land on what was rolled (a D6 is a rounded cube; a D100 or D10 is a ten-sided token with its number); **icons**, small dice spinning in a row; or **just the result**. A six that splits glows as it lands and its two new dice come out of it. A tap lands the dice; the next closes the result.
- **Skins** are kept apart from the rolling: *bone* and *ember* for now, one file each in `content/dice/skins/`.
- **The character creator** rolls through it too: its dice now land on the real numbers (before, they flickered at random and the result appeared afterwards).
- **Try it:** in the 3D world, panel → **Game** row: *Dice:* changes the level, *Skin:* the dice, *Roll 4D6 vs 14* rolls a skill test (keep rolling to see sixes split), *Roll D100* a table roll. In the creator, any 🎲 button.
- **Your call:** which level should be the default (it's *icons* now), and whether a D100 should be two ten-sided dice (tens and ones) as at the table rather than one token.
- **Next:** B3, actions on things: tap the hearth, light it with a roll.

## 2026-11-02 — A2 and A3 done; B1: things remember, the world is saved

- **The flat cards are gone** (your call: A2 done). Every piece of furniture must have a model now; the card painters, the sprite atlas and the "old card" in the gallery are removed (about 2,000 lines). The stable's horse goes with them, so **the stalls are empty** until horses come back as kinds of creature (C3).
- **A3 settled** as you said: only combat goes to rounds; everything else plays live.
- **B1, state on placed things:** a kind says which states its things can be in and how they start (every fire is `lit`, starting lit; the oven is now a kind of fire too). A placed thing only stores what differs, under an id that is the same every time the map is built.
- **B1, the saved world:** one save per map: where the hero is (and on which storey), the clock, what has been seen, and the things' states. Written every 5 seconds and when you leave the page; a save from another version is dropped.
- **A hearth that is out** has no glow, no chimney smoke and gives no fire to the magic field.
- **Try it:** open the panel → **Game** row. *Nearest hearth* puts out (or lights) the hearth of the closest house; walk somewhere, close the page, open it again: you're where you were, at the same hour, the hearth still out, the map you've seen still grey. *New game* starts the map over. (Tapping the hearth itself comes with B3.)
- **Next:** B2, one roll system.

## 2026-11-02 — All the furniture in 3D, and bodies in the world

- **Everyone in the 3D world is a 3D body**, and the old flat people are gone (your call): no Bodies button, no old card beside the farmer in the gallery. Only the stable's horses are still cards.
- **Noted, not fixed:** the inn's two flights of stairs meet with no landing between them (minor; the bigger buildings get redesigned, C6).
- **Lighter bodies:** each body is now one skinned mesh on its skeleton (three draw calls a person instead of about thirty). With everyone in a body, the hamlet draws in about 360 calls (it was about 290 with cards, and 590 with the first bodies).
- **36 more pieces of furniture**, made by three Sonnet helpers working from the how-to: stools, pallets, chests, baskets, sacks, the hearth and the oven, rugs and straw, the inn's long tables, benches and ale kegs, counters (with their goods), the whole smithy, the loom, racks of fish and herbs, nets, hay. Every house is now furnished in 3D except the stable's horses. I went over them in the gallery: nothing broken or floating, all inside their footprints, but they are first passes from the descriptions, so tell me which ones read wrong.
- **Next:** your notes on the pieces; then the horse waits for kinds of creature (C3).

## 2026-11-02 — Furniture models: four examples and a how-to for Sonnet

- **Your notes on the bodies, fixed:** the walk no longer pauses where the legs pass (the motion was easing to a stop at every pose; now it flows through them); every torso has sloping shoulders, so the tirak aren't pointy; the gallery opens without the outline.
- **Furniture as models:** the **table, keg, bed and shelf** are 3D now, in every house. Each turns to face out from the wall it stands against (cards always faced the front). Beds being models means an inn may face any way now.
- **The gallery's Furniture view** (the first button switches People / Furniture): each model turning beside its old card, with its size and triangle count. Drag to look around; `?only=bed` shows one piece.
- **For Sonnet:** [how to make a furniture model](design/models-authoring.md): one file per piece, a kit of shapes, real sizes, colours, a budget, and a checklist. A test holds every model to the rules (on the floor, inside its footprint, under 450 triangles) and a browser test takes two pictures of each next to its old card. The other ~40 pieces are listed in six batches.
- **Next:** the batches.

## 2026-11-02 — A2 begins: a 3D body for every people

- **Try it:** the new **Models** page (from the start page): eight people on turning stands, one of each people and the tirak in their three sizes, with the old flat card beside the farmer. Buttons: turning, walking or standing, shells 0–2, the old card, the outline. In the 3D world, the **Bodies** button (Look row in the panel, or `?bodies` in the address) puts everyone on the map in their body.
- **Each people its own body** (your answer to Q31): humans the reference; elves longer-limbed and narrower with pointed ears; dwarves a big head, short legs, broad shoulders and big hands (bearded women too); tirak heavy-set with a jaw, claws and red eyes; misslor a big head and big eyes. **Sizes come from the rules' typical height and weight** for each people and for women and men (the same table the character creator uses): a dwarf 1.14 m, a human 1.6–1.7 m, the tirak 1.08, 1.87 and 2.26 m.
- **Dressed from the looks the kinds of person already have** (clothes, colours, hair, hats, aprons, cloaks, held tools): no person is made by hand. Two shells over cloth and hair for the ragged pixel edge. Walking and standing are poses stored as data.
- **Not yet:** faces are simple (eyes, a nose, a jaw); held things are rough; people walking through each other's skirts; no sitting or working yet. The cards stay until you're happy.
- **Fixed:** the graphics-memory browser test (it counted shapes made once and reused as a leak; nothing leaked).
- **Next:** your verdict on the bodies, then furniture examples and the how-to for Sonnet.

## 2026-11-02 — A1: turning the view

- **Try it:** in the 3D world, hold **⟲ / ⟳** (under the zoom buttons) or twist two fingers on the map. On a keyboard: Q and E. The camera turns round what it looks at, at any angle.
- **The cut-away works from every side:** each outer wall of a house (and its timbers, windows and door) knows which side it is on. The walls facing the camera fade when you go in; the far ones stay. So you can look into a house from behind or from the side.
- **People** turn with the view (front, back or profile, by where they walk relative to the camera). **Furniture cards** turn to whichever side of the house is nearest the camera, so they are never seen edge-on. Beds and horses are still painted from the front, so from other sides they read a little wrong; A2 (models) fixes that.
- **To judge on the phone:** does the pixel look shimmer while turning? It settles crisp as soon as you stop (the view snaps to whole pixels at every angle). If turning feels too fast or slow, say so (now about 80° a second).
- **Pattern:** the view's turn is engine state (`world.yaw`); the rule for "which wall faces the camera" lives in `core/world3d/view.ts` and is tested.
- **Next:** A2, a low-poly person next to today's card, once you've judged the turning.
- **After your first try:** two walls are now down from almost every angle; only within 5° of square onto a wall is it just one. On a computer, a sideways two-finger swipe on the trackpad turns the view (Safari also takes the trackpad twist; Chrome doesn't pass it to pages).
- **Browser tests:** from now on only the files a change can affect are run, not the whole 9-minute suite.

## 2026-11-02 — One plan, a pattern check, and a sparse Director's Room

- **Why:** two large refactors in October came from adding feature after feature without deciding how they should be built.
- **[How we build things](design/architecture.md):** the game's principles, the layers, every established pattern (where it lives, how to add one, what test guards it), and the foundations still missing. Before any new ask, Claude checks it against this page; if no pattern fits, the foundation is designed and agreed first.
- **[The plan](todo.md):** the director's weekend notes ([kept here](vision/2026-11-02-director-notes.md)) and the missing foundations in one list, ordered by what shapes the most: A (turning the view, low-poly models instead of cards, free time with fights in rounds), B (state, one roll system, actions, perception, items, effects, combat, magic), C (farms, crops, pasture, mounts, map maker), D (overworld, quests, the first village by a lake).
- **Questions:** Q25, Q27, Q28, Q29, Q30 answered, Q21 dropped, Q20 and Q11 parked; all in the [archive](archive/questions-answered.md), decisions recorded.
- **Director's Room cut down:** the front page lists only the plan, questions, decisions, devlog, vision notes and one page per area. Moved to the [archive](archive/README.md): the old overview, the code review, the M0 page, the brief, the structure review, the old backlog, the session-by-session 3D handover and the long devlog. The 3D handover is rewritten as one current-state page; the world structure page lost its old plan. The page picker no longer lists the archive, and the top bar no longer links to the skill map.
- **Next:** A1, turning the view freely.
