// A player's name with the Supporter look: the medal before the name and the equipped name colour.
// A supporter's room entry carries { supporter: true, nameColor: id }, so everyone in the room sees them.
// Every screen that prints a player's name should use nameHtml(player) so the look shows up everywhere.
// The medal never shrinks; the name part is the one that gets cut with "..." in a narrow card, so it can never push past the card.
export const NAME_COLOURS = [{ id: "golden", name: "Golden glow" }, { id: "sky", name: "Sky" }, { id: "rose", name: "Rose" }, { id: "mint", name: "Mint" }, { id: "violet", name: "Violet" }, { id: "sunset", name: "Sunset" }];
export const isNameColour = (id) => NAME_COLOURS.some((c) => c.id === id);
const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function nameHtml(p, fallback = "") {
  const text = escapeText((p && p.name) || fallback);
  if (!p || !p.supporter) return text;
  return `<span class="nmw"><img class="sup-medal" src="icons/ach/supporter.webp" alt="Supporter" draggable="false"><span class="nt${isNameColour(p.nameColor) ? ` nc nc-${p.nameColor}` : ""}">${text}</span></span>`;
}
