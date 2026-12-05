import { LEADS } from '../../content/leads';
import { THINGS } from '../../content/things';
import type { ActTarget } from '../../core/world3d/actions';
import { type Cares, type LeadStatus, giveLead, leadStatus, overheardLine } from '../../core/world3d/leads';
import { hears } from '../../core/world3d/perceive';

/** How far two people talking among themselves are heard by an ordinary ear, metres (a quiet voice). */
const VOICE = 7;
import { placedId } from '../../core/world3d/state';
import type { SpikeWorld } from './index';

/**
 * Leads (plan B11, `core/world3d/leads.ts`): what the hero knows that gives a reason to act (the world's `leads`,
 * saved). Placed things that carry a lead give it to whoever looks at them; the journal lists them.
 */

export class Journal {
  /** Placed things that carry a lead, by thing id. */
  private readonly propLeads = new Map<string, string>();

  constructor(private readonly w: SpikeWorld) {
    for (const p of w.layout.props) if (p.lead) this.propLeads.set(placedId(p), p.lead);
  }

  /** The lead a thing carries, if any. */
  leadOf(thing: string): string | null {
    return this.propLeads.get(thing) ?? null;
  }

  /** Give the hero a lead; its title if it is new to them, else null. */
  giveLead(id: string): string | null {
    return giveLead(this.w.leads, LEADS, id, this.w.worldHours) ? LEADS[id].title : null;
  }

  /**
   * Two of the map's people standing together (the word-spreading pairs): if one says something of a lead the hero
   * hasn't got, and the hero is within hearing (an ordinary voice, `VOICE` m for an ordinary ear; less through a wall),
   * the line is heard and the lead given, the line as the first thing known. Who said it and the lead's title, or null.
   */
  overhear(a: string, b: string): { by: string; say: string; title: string } | null {
    const w = this.w, pa = w.talking.talkPerson(a), pb = w.talking.talkPerson(b);
    if (!pa || !pb) return null;
    const o = overheardLine(w.leads, LEADS, pa, pb);
    const speaker = o ? w.cast.find((c) => c.who.id === o.by)?.mind.actor : null;
    if (!o || !speaker) return null;
    const hero = { x: w.hero.x, z: w.hero.z, house: w.hero.house, level: w.hero.stair ? 0 : w.hero.level };
    const voice = { x: speaker.x, z: speaker.z, house: speaker.house, level: speaker.level, loud: VOICE, kind: 'talk', by: o.by };
    if (!hears(hero, w.alertness, voice)) return null;
    giveLead(w.leads, LEADS, o.lead, w.worldHours, `Overheard: ${o.say}`);
    return { by: o.by, say: o.say, title: LEADS[o.lead].title };
  }

  /**
   * The hero looks at a thing (taps it): if it carries a lead, they get it (if they hadn't). The lead's title, what it
   * says of the thing (its first line, to show as the look), and whether it was new; null for a thing with no lead.
   */
  lookAt(t: ActTarget): { title: string; look: string; added: boolean } | null {
    const id = this.propLeads.get(t.id);
    if (!id || !LEADS[id]) return null;
    // Something written gives its lead when read, not at a look.
    if (THINGS.has(t.kind) && THINGS.get(t.kind).writing) return null;
    const added = this.giveLead(id) !== null;
    return { title: LEADS[id].title, look: LEADS[id].know, added };
  }

  /** The journal: every lead the hero has, newest first, with what they know, where it stands, and who might care. */
  get entries(): { id: string; title: string; lines: string[]; status: LeadStatus; cares: Cares[] }[] {
    return Object.entries(this.w.leads)
      .filter(([id]) => LEADS[id])
      .sort((a, b) => b[1].at - a[1].at)
      // (Who might care: those whose answer has not been heard yet.)
      .map(([id, r]) => ({ id, title: LEADS[id].title, lines: [...r.lines], status: leadStatus(LEADS[id], r, this.w.flags, this.w.worldHours), cares: LEADS[id].answers.filter((_, i) => !r.heard.includes(i)).map((a) => a.who) }));
  }
}
