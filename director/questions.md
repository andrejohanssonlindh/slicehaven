# Questions for the director

Newest on top. Answer in chat (just reference the number, e.g. "Q31: A"). Answered questions move to the [archive](archive/questions-answered.md); what they decided goes to the [decisions](decisions.md). Each question names the [plan](todo.md) item it holds up.

## Q56 How far should a fire's flow reach? (B9)
In the field as built, a fire's flow falls off very fast: a lit hearth gives a *strong* flow right at it, but two metres away it is already *very weak* (−2D6 on a cast). The proposal said "normal with a hearth lit in the room".
- **A (my pick):** a lit fire indoors makes the flow normal anywhere in its room, strong within 2 m. Out of doors it stays as now.
- **B:** keep it steep. A fire caster stands right by the fire, which suits them.

Until you say otherwise I keep **B** (no change). A is a small change in the field.

## Q55 One round length everywhere? (B8c, B7)
You said 6 seconds a round for the battle. I made **6 s the round** for fights (`ROUND_SECONDS`), and a battle plays a round over 6 real seconds. Two things still run on the old 4 s: **the effects' tick** (fire catching and spreading, in and out of fights) and the firefighters' wait. Changing them makes fires spread a third slower in world time.

**My recommendation:** A, one round length for everything, so a fire in a fight burns at the rules' pace.

**Answer:** A, 6 s everywhere (fires too); B, 6 s for fights, effects stay at 4 s; C, something else.

---

## Q54 Locks on chests, and better or poorer tools (B6)
Chests now open (a footlocker's grid in the Pack sheet). Two things left in B6 need your call before I build them:

1. **Locks.** Which chests are locked? **My proposal:** a chest is locked when its household has something worth guarding (by their wealth, as worth already uses), and its people carry the key, so they open it freely. You *Pick the lock* (the skill library's hook: a hard roll, three tries, thief's tools help) or *Force it* (Physique; loud, and it breaks the lock). A picked lock looks untouched; a forced one is found.
2. **Better or poorer tools.** The book's finer gear gives +1D6, makeshift −1D6. **My proposal:** a tool kind can have a fine and a poor version (a "fine thief's tools" kind under the plain one), sold dearer or cheaper. That avoids giving every item a quality of its own.

**Answer:** A, both as proposed; B, locks as proposed, tools later; C, change something (say what); D, leave B6 here.

---

## Q52 Sending a map from the phone straight to Claude? (C5)
Today, on the phone, **Copy for Claude** puts the whole map on the clipboard and you paste it into the chat (a few kilobytes of text; Claude saves it as the file). It works, but it's clumsy for many small changes.

**The smoother way:** a **Send** button that saves the map straight into the repository on GitHub, on a side branch (`maps-inbox`, never `main`, so a half-done map can't break the game), and I pick it up from there. For that the page needs a **GitHub key**, made once by you: a "fine-grained token" that can only write files in this one repository, pasted into the map maker on your phone (it stays in that browser, never in the code). It takes about two minutes on github.com; I'd write the steps.

**My recommendation:** B for now, A when the start village begins and we pass maps back and forth a lot.

**Answer:** A, set up the Send button now; B, copying is fine for now; C, never (no keys in the browser).

---

## Parked
- **Story (was Q5).** Which war killed the shepherd's father: left until the engine work is further along ([your notes](vision/2026-10-25-director-notes.md) and the [world notes](world/eon-notes.md) have what's needed).
- **Q20 Building design and scale.** One-storey houses and stables look good; the taller ones don't. Back to it after turning the view (A1), which may solve much of it.
- **Q11 Private hosting.** You'll bring it up when it's relevant. The site is public today; the options are in the [archive](archive/questions-answered.md).
