// A player's name with the Supporter look: the equipped name colour (there is no medal beside the name any more).
// A supporter's room entry carries { supporter: true, nameColor: id }, so everyone in the room sees them. Only for a player-controlled avatar: bots never show it.
// Every screen that prints a player's name should use nameHtml(player) so the look shows up everywhere.
// The name part is the one that gets cut with "..." in a narrow card, so a long name can never push past the card.
export const NAME_COLOURS = [{ id: "golden", name: "Golden glow" }, { id: "sky", name: "Sky" }, { id: "rose", name: "Rose" }, { id: "mint", name: "Mint" }, { id: "violet", name: "Violet" }, { id: "sunset", name: "Sunset" }];
export const isNameColour = (id) => NAME_COLOURS.some((c) => c.id === id);
// The choices the avatar screens cycle through: no colour first, then every colour.
export const NAME_COLOUR_CHOICES = [{ id: "", name: "None" }, ...NAME_COLOURS];
export const nameColourLabel = (id) => (NAME_COLOURS.find((c) => c.id === id) || { name: "None" }).name;
// The next choice in the arrows' order, wrapping around.
export function stepNameColour(current, dir) {
  const ids = NAME_COLOUR_CHOICES.map((c) => c.id);
  return ids[(Math.max(0, ids.indexOf(current)) + dir + ids.length) % ids.length];
}
const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function nameHtml(p, fallback = "") {
  const text = escapeText((p && p.name) || fallback);
  if (!p || p.isBot || !p.supporter || !isNameColour(p.nameColor)) return text;   // bots never get the colour (even a human's seat while a bot plays it); a supporter with no colour picked looks like everyone else
  return `<span class="nmw"><span class="nt nc nc-${p.nameColor}">${text}</span></span>`;
}
