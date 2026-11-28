export const CTAS = [
  'Tips keep the stream caffeinated!',
  'Say hello in chat!',
  'Subscribing unlocks emotes and my gratitude',
];
export const HARDWARE_SKINS=Object.freeze(['cockpit','hardware','cyberdeck']);

export const isConsoleSkin = skin => skin === 'cockpit' || skin === 'cockpit-cassette';
export const isHardwareSkin = skin => skin === 'cockpit-classic' || isConsoleSkin(skin) || HARDWARE_SKINS.includes(skin);

// One CTA per independent visit, in a fair cycle. Audio and stream metadata
// cannot change the selected message or restart its deadline.
export function marqueeForVisit(visit) {
  return { kind: 'cta', text: CTAS[visit % CTAS.length] };
}

export function dashboardForVisit(visit, info = {}, requested) {
  const layouts = ['summary', 'category', 'wide', 'title'];
  const kind = isHardwareSkin(requested) ? requested : layouts.includes(requested) ? requested : layouts[visit % layouts.length];
  const available = info.status === 'ok';
  const channel = info.channel?.toUpperCase();
  const text = kind === 'category'
    ? available && info.category ? `NOW SHOWING · ${info.category}${channel ? ` · FEATURING ${channel}` : ''}` : 'NOW SHOWING · Category unavailable'
    : kind === 'title'
      ? available && info.title ? `NOW SHOWING · ${info.title}${channel ? ` · STARRING ${channel}` : ''}` : 'NOW SHOWING · Stream title unavailable'
      : null;
  return { kind, text, hardware: isHardwareSkin(kind) };
}
