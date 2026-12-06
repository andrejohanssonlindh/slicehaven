# Magic (plan B9)

*2026-11-17. B9 was agreed as next after effects (2026-11-10). Agreed (Q53 A) 2026-12-06; **three slices are built** (fire, then spells in a fight, then nine aspects of spells), see [As built](#as-built-first-slice-2026-12-06) at the end. The rules are in our own words, from the base book's chapter on mysticism; nothing is copied. Earlier notes: [filaments](magic-filaments.md) (the field we have), [magic on the map](magic-on-map.md) (ideas per mystic skill).*

## What the rules ask of a caster
- **Being reshaped** (a base value in *Sensing*): only they feel the flow at all, and only they can learn magic.
- **Knowing the spell:** a spell is learned as part of a *mystery* (a group of three related spells).
- **The aspect's skill** (Pyrotropy, Hydrotropy…): you roll it against the spell's difficulty (its magnitude, 6 to 20 or so).
- **The flow where you stand** adds or takes dice, by seven levels: magic-dead (impossible), very weak −2D6, weak −1D6, normal ±0, strong +1D6, very strong +2D6, extreme +3D6. **Our filament field already has these seven levels per aspect** (−3 to +3).
- **Your own state** can add or take dice (for fire: hungry or **wet −1D6**, which B7 now tracks).
- **Advantages** make a spell reach further, last longer or hit harder.
- **A failed cast discharges** (a *dissipation*). How bad it is starts from the flow's strength (very weak 10 … extreme 35; normal 20). You roll *Harmonizing* (at least 1D6) and take it off; what's left is read on a table. Under 1: nothing but a show. 1–9: mild (dazed, a cry, a scratch). 10–19: troublesome. 20–29: dangerous to you and those near. 30+: crippling or deadly. A caster may also take some of it into their own body (*fading*, lasting harm) to soften it.
- **Being seen casting** depends on how openly it's done (words, gestures).

## The shape in the game
It's the same frame as everything else, so a fireball is one data file, as the [architecture page](architecture.md) promised:
- **A spell is a kind**, one file each in `content/magic/spells/`: its aspect, difficulty, what it targets (a thing, a person, a spot, yourself), range in metres, how long it lasts, and **what it does as outcomes the frame already has or B7 gave us**: set a state (`burning`), injure (damage of a type, by the wound tables), an effect on a person. And how it looks (a motion from the animator, a flash), and how loud and visible it is.
- **A mystery** is a file listing its spells. What a character knows comes from the creator (it already keeps learned mysteries); the map's people get them from their sheets.
- **Casting is an action** (offer → gates → roll → outcome). Every spell you know is offered where it fits, like the skill hooks are: on a thing, a person, or the spot you stand on. Its roll is the aspect skill **plus the flow at your feet** (read from the filament field) **plus your state**.
- **A dissipation** is a new kind of outcome (agreed with this page): intensity from the flow, a Harmonizing roll, then **our own short table per band** (one file per aspect later; one general table first), whose rows are effects the rules already know: dazed, bleeding, pain, fatigue, a fire breaking out around you.
- **Sensing** (*Feel the flow*): a roll that shows the flow around you on the map for a while, wider and clearer the better you roll (the groundwork from the 2D days, re-done in metres). Without it, the magic view stays hidden.

## First slice (if you say yes): fire
Fire first, because B7 just made fire real: what burns, how it spreads, wet against it. The fire aspect's flow is literally the fires around you (normal holding a torch or with a hearth lit in the room, strong beside a big fire, very strong ringed by fire, impossible under water).
1. **The frame:** spells and mysteries as data, casting as an action, the flow from the field, the dissipation outcome and a general table, a spell list on the *You* sheet.
2. **Two spells of our own**, from one fire mystery: ***Kindle*** (easy: set a flame on a hearth, candle or tinder at a touch; the aspect's everyday magic) and ***Call a flame*** (tricky: set something you can see within 10 m alight, 2D6, more with advantages).
3. **Feel the flow** (Sensing) for fire, shown on the map.
4. **A test caster:** a fire-touched hedge witch in the Hamlet (a kind of person with the mystery), and a creator character with Pyrotropy can cast too.

Not in the first slice: prayers (channelling), rituals, improvising, other aspects, magic items, unravelling others' spells, fading's lasting harm beyond the table.

## Your vision, checked
- *"Start very basic: no magic, later in the campaign new kinds unlock new characters"* (2026-10-25 notes). The engine can have magic while the **campaign** keeps it rare: the shepherd has none; only those reshaped can learn it; the first village might have one hedge witch. Unlocking comes with story (parked).
- *"Magic requires combat"* (2026-11-02 notes): fights, damage, wounds and effects are now built.

## As built (first slice, 2026-12-06)
**Try it:**
- **The hedge witch** lives in the herbalist's house in the Hamlet (`/spike3d/?map=hamlet`). At dawn she lights her hearth with *Kindle*: no flint.
- **Cast yourself:** make a character in the creator with **Sensing**, **Pyrotropy** and a mystery. In the Mysticism step, pick **The hearth-fire** from the list. Then in the 3D world:
  - tap a cold hearth or torch: **Kindle**;
  - tap something that burns within 10 m: **Call a flame**, or **Quell the flames** if it already burns;
  - tap where you stand: **Feel the flow of fire**.
  - The *You* sheet lists your spells.

**The rules as built:**
- **Who can cast:** only someone reshaped (Sensing above zero) is offered spells at all, and only the spells of the mysteries they learned (the creator's learned mystery names, matched to ours by name).
- **The roll:** the aspect's skill, plus the flow of that aspect where the caster stands (from the filament field: very weak −2D6 … extreme +3D6), against the spell's difficulty. Being wet takes 1D6 off fire spells. Where the flow is dead, nothing can be cast.
- **A failed cast dissipates:** its strength is 20 at a normal flow (10 very weak … 35 extreme). A Harmonizing roll (at least 1D6) comes off. What is left picks a row in its band (`content/magic/dissipation.ts`: our own general table, leaning to fire):
  - mild: dazed, a point of fatigue, stinging pain;
  - troublesome: staggering, or your sleeves catch fire;
  - dangerous: a burst of flame that sets what stands within 2 m alight;
  - crippling: everything within 4 m catches.
  The log says the sum.
- **The spells** (ours, one mystery, *The hearth-fire*):
  - *Kindle*: easy (6), at a touch;
  - *Call a flame*: tricky (10), in sight within 10 m; once it takes, it burns by B7's rules;
  - *Quell a flame*: tricky (10), in sight within 10 m.
  Setting someone's thing alight by magic is harm done to them, as with flint.
- **Feel the flow:** a Sensing roll (easy). Done, the fire map is shown round you for a minute, plus half a minute per advantage.

**Where it lives** (the pattern: casting is an action):
- the rules: `core/magic.ts`;
- a spell becomes a verb through `spellVerb` in `core/world3d/actions.ts`, with offers `spell:<id>`;
- spells and mysteries: `content/magic/`;
- the gates `reshaped` and `in-sight`: `content/actions/gates/magic.ts`;
- the map's people know spells from their sheet's `mysteries`; `tendfire` tries *Kindle* first.

**In a fight (second slice, the same day):**
- **The mystic phase**, after the blows, as in the book: a cast is the main action (an attacker who casts strikes no blow). It's the aspect's skill plus the flow where you stand, **−1D6 with anything in your hands**, against the spell's difficulty. Quickest first when two or more cast.
- **Fire dart** (*The fire-lance* mystery, ours): someone in sight within 25 m. They may **dodge** against the cast's result (the only defence the rules allow: what the spell forces), +1 fatigue if they do. A hit does **3D6 fire damage, +1D6 an advantage**, through the burn wound table (clothes may catch). Out of a fight it sets a burnable thing alight within 25 m.
- A failed cast **dissipates** on the caster, in the fight: fatigue and effects at once; a blaze sets what stands round them alight.
- **Your panel:** under *Other*, **Cast Fire dart** with your dice and, on easy, what it must beat. Greyed when they're out of reach or sight, or the flow is dead.
- **The map's people:** anyone who knows a fight spell casts it first (the line `cast` at the top of every style). The brigands on the field now have a **fire-witch** (`brigand-witch`, her own style: cast, keep her distance, come no nearer than 20 m, fight only when caught).
- **Out in a field the fire flow is very weak (−2D6)**: a fire-witch fails often there. Fighting by a fire is where she's strong. That is the aspect's nature as the field has it, and Q56 may change it.

**Beyond fire (third slice, the same day):** nine aspects now, a mystery of three spells each (our own names and words; difficulties picked to match the book's spread, 8 to 14).
- **The mysteries:**
  - *The fire-lance* (fire): Fire dart; **Fire ward** (4 armour against burns, a minute); **Searing touch** (4D6 fire at a touch, no dodging).
  - *The mending hand* (life): **Stanch blood**; **Ease the fever** (infection −1 level); **Second wind** (3 fatigue lifts).
  - *The moon's lull* (moon): **Lull to sleep** (resisted with self-control: asleep a minute, a blow wakes them); **Heavy eyelids** (−1D6 on everything, 30 s); **Moonlit calm** (+1D6 on spells, a minute).
  - *The lantern's gift* (light): **Dazzle** (resisted with alertness: blinded two rounds); **Flash** (resisted with reaction: dazed); **Clear eye** (+1D6 to fight, 30 s).
  - *The winter's bite* (cold): **Frost bolt** (3D6 cold, dodged, 20 m); **Numbing chill** (resisted with vitality: −1D6 to fight and move); **Cool the burn** (flames out, a point of fatigue lifts).
  - *The mountain's skin* (stone): **Stone skin** (3 armour against blades and blows, a minute); **Trip the ground** (resisted with reaction: knocked down); **Hurl a stone** (2D6 crushing, dodged).
  - *The wind's hand* (air): **Gust** (resisted with physique: thrown 3 m and down); **Wind shield** (4 armour against points, a minute); **Spark** (4D6 lightning, dodged, 25 m).
  - *The grave's touch* (death): **Wither** (3D6 rot at a touch, resisted with vitality); **Dread** (resisted with self-control: −1D6 on everything); **Hold back death** (bleeding stops, a point of fatigue lifts).
  - *The river's mercy* (water): **Water lash** (2D6 crushing and 2 m back, dodged); **Clean the wound** (infection −2 levels); **Douse** (flames out, on a friend or a burning thing).
- **How a spell is written:** its `fight` part says whom it is for (a foe, a friend, oneself), its reach (0: a touch), how it's resisted (a dodge, or an attribute rolled against the cast), and what it does, from a small list: harm, stanch, cure, rest, douse, a push, an after-effect (dazed, down), or a **lasting condition**. A new spell of these kinds is a new file.
- **Lasting conditions** (new, `Injuries.under`): asleep, a penalty, a bonus, armour, blinded, each with its seconds left. They run out by rounds in a fight and by world time outside one; the same one again lasts the longer, not twice. The *You* sheet and the cards list them with the seconds left. A sleeper lies down and wakes when hit.
- **Spells on yourself out of a fight:** the warding and mending ones are offered where you stand (*Turn your skin to stone*, *Stanch your bleeding*).
- **Your panel:** a foe spell goes at the foe you face. A friend spell has a button for you and for each friend in reach (three at most). It's greyed with "nothing it would do now" when it wouldn't help.
- **The minds:** a new choice, `mend`. A caster who knows a helping spell goes to whoever is bleeding first (walks over and casts, or runs over when far), then wards and mends the rest. Casters only try spells they have about an even chance at, so nobody keeps blowing the flow up in their own face.
- **On the field:** the Reeve's men have a **healer** now (`reeve-healer`, with the mending hand and the mountain's skin, own style: mend, ward, keep out of the press, yield early).
- **The flow matters:** moon spells are dead by day in the arena, cold is weak in summer, and so on, by the field. Q56 still applies.

**The other aspects, areas, and helping people (fourth slice, the same day):**
- **Five more mysteries:**
  - *The shadow's cloak* (darkness): **Blinding dark** (an area 3 m: blinded two rounds, alertness resists); **Shadow grip** (−1D6 to fight and move, physique resists); **Shadow veil** (+1D6 to fight).
  - *The forge's breath* (heat): **Heat wave** (an area 3 m: 2D6 burns each, vitality resists); **Fever touch** (−1D6 on everything); **Warm blood** (2 fatigue lifts).
  - *The sun's eye* (sun): **Sunburst** (an area 4 m: blinded a round); **Burning ray** (3D6 radiance, 30 m, dodged); **The sun's blessing** (+1D6 on everything).
  - *The star-reading* (stars): **Foresight** (+1D6 to fight); **Star-fall** (an area 2 m: 2D6 radiance each, dodged); **Lost way** (dazed, self-control resists).
  - *The void's breath* (void): **Void bolt** (3D6, dodged); **Hollowness** (an area 3 m: −1D6 on everything); **Void ward** (2 armour against everything).
- **Areas:** a spell may catch everyone of the kind it is for (foes, or friends) within so many metres of the one it is cast at. There's one cast roll, and each person caught resists for themselves. Friends are spared by a foe spell (the caster shapes it). The log tells the first in full, then "Heat wave catches Djeri too". A caster picks the spell that catches the most.
- **Helping people out of a fight:** tap someone who is bleeding, feverish or worn out, and the talk sheet offers **Cast Stanch blood on them** (any helping spell you know that would do something). It's the same roll as any spell, with the flow and a dissipation on a failure. When it takes, they think a little better of you.
- Symbols and signs (Iconotropy, Semotropy) are left out: their magic is written, not cast at people, and wants its own design.

**Not yet:**
- Advantages don't make a spell bigger out of a fight.
- Helping someone lying senseless (the tap opens the fight panel for them).
- Foe spells cast on people out of a fight: that starts a fight, and comes with the fight panel.
- No fading.
- Being seen casting isn't noticed.
- Sensing shows only fire.
- No other aspects, prayers or rituals.
- **The field's fire falls off steeply:** 2 m from a lit hearth the flow is already very weak (the field's reach is 1.7 m). The proposal said "normal with a hearth lit in the room". That's for Q56.
