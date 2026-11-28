// Recent observed chat/event contacts, never a list of people watching.
export const CONTACT_ROLES = Object.freeze({mod: 1, sub: 2, gifter: 4, follower: 8});
export function radarRole(roles) {
  return roles & CONTACT_ROLES.mod ? 'mod' : roles & CONTACT_ROLES.sub ? 'sub'
    : roles & CONTACT_ROLES.follower ? 'follow' : 'viewer';
}
const TAU = Math.PI * 2;
const layouts = [[5, .32, .09], [8, .57, .41], [11, .8, .16]];
const scopeSlots = layouts.flatMap(([count, radius, offset]) => (
  Array.from({length: count}, (_, index) => {
    const angle = (index / count + offset) * TAU;
    return {x: radius * Math.cos(angle), y: radius * Math.sin(angle), angle};
  })
));

export function createRadarContacts({now = Date.now, ttl = 15*60_000, limit = 256, shown = 48} = {}) {
  const entries = new Map();
  const slots = new Map();
  let sequence = 0, stream;

  function prune(at) {
    for (const [id, contact] of entries) {
      if (at - contact.seen >= ttl) entries.delete(id);
    }
  }

  function entry(id) {
    if (typeof id !== 'string' || !id || id.length > 128) return;
    const at = now();
    prune(at);
    let contact = entries.get(id);
    if (!contact) {
      contact = {key: ++sequence, acquiredAt: at, badges: 0, badgeAt: -Infinity,
        followUntil: 0, giftUntil: 0, subUntil: 0, cheerUntil: 0, acknowledgedAt: -Infinity};
    }
    contact.seen = at;
    entries.delete(id);
    entries.set(id, contact);
    while (entries.size > limit) entries.delete(entries.keys().next().value);
    return contact;
  }

  function marker(contact, at) {
    const roles = (at - contact.badgeAt < ttl ? contact.badges : 0)
      | (at < contact.followUntil ? CONTACT_ROLES.follower : 0)
      | (at < contact.giftUntil ? CONTACT_ROLES.gifter : 0)
      | (at < contact.subUntil ? CONTACT_ROLES.sub : 0);
    return {key: contact.key, roles, ...(at < contact.cheerUntil ? {cheerUntil: contact.cheerUntil} : {})};
  }

  function scope(startedAt) {
    if (stream !== startedAt) {
      stream = startedAt;
      slots.clear();
    }
    const at = now();
    prune(at);
    const current = [...entries.values()];
    const featured = current.filter(contact => at < contact.cheerUntil || at - contact.acknowledgedAt < 2500).slice(-4);
    const featuredKeys = new Set(featured.map(contact => contact.key));
    const selected = current.filter(contact => !featuredKeys.has(contact.key)).slice(featured.length - scopeSlots.length)
      .concat(featured);
    const visible = new Set(selected.map(contact => contact.key));
    for (const key of slots.keys()) if (!visible.has(key)) slots.delete(key);
    const occupied = new Set(slots.values());
    // Keep the positions of surviving contacts. Place newcomers in free slots
    // at different distances, without running collision checks per frame.
    for (const contact of selected) {
      if (slots.has(contact.key)) continue;
      const preferred = (Math.imul(contact.key, 2654435761) >>> 0) % scopeSlots.length;
      let index = preferred;
      while (occupied.has(index)) index = (index + 1) % scopeSlots.length;
      occupied.add(index);
      slots.set(contact.key, index);
    }
    return selected.map(contact => ({
      ...marker(contact, at), ...scopeSlots[slots.get(contact.key)],
      acquiredAt: contact.acquiredAt, lastSeen: contact.seen, expiresAt: contact.seen + ttl,
      ...(at - contact.acknowledgedAt < 2500 ? {acknowledgedAt: contact.acknowledgedAt} : {}),
    }));
  }

  return {
    contact(id) {
      const contact = entries.get(id), at = now();
      return contact && at - contact.seen < ttl ? marker(contact, at) : undefined;
    },
    chat(message = {}) {
      const contact = entry(message.user_id);
      if (!contact) return;
      const badges = Array.isArray(message.badges) ? message.badges.map(b => b.set_id)
        : typeof message.badges === 'string' ? message.badges.split(',').map(b => b.split('/')[0]) : [];
      contact.badges = (badges.some(b => b === 'moderator' || b === 'broadcaster') ? CONTACT_ROLES.mod : 0)
        | (badges.includes('subscriber') ? CONTACT_ROLES.sub : 0)
        | (badges.includes('sub-gifter') ? CONTACT_ROLES.gifter : 0);
      contact.badgeAt = now();
    },
    event(data = {}) {
      const evidence = data.contact;
      const field = {follower: 'followUntil', gifter: 'giftUntil', subscriber: 'subUntil', cheerer: 'cheerUntil'}[evidence?.role];
      if (!['followUntil', 'giftUntil', 'subUntil', 'cheerUntil'].includes(field) || data.is_anonymous === true) return;
      const contact = entry(evidence.id);
      if (!contact) return;
      const at = now();
      contact[field] = at + (field === 'cheerUntil' ? 3500 : ttl);
      if (field !== 'cheerUntil') contact.acknowledgedAt = at;
      return marker(contact, at);
    },
    remove(id) {
      const key = entries.get(id)?.key;
      entries.delete(id);
      slots.delete(key);
      return key;
    },
    clear() {
      entries.clear();
      slots.clear();
    },
    snapshot() {
      const at = now();
      prune(at);
      return [...entries.values()].slice(-shown).map(contact => marker(contact, at));
    },
    scope,
  };
}
