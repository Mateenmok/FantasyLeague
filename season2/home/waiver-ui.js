import { framing } from "./waiver-framing.js";
import { nameplate, fare } from "./waiver-lettering.js";

export function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

// The same Champions sprite sheet as the M-D calculator, including new forms.
export function portrait(pokemon) {
  const sprite = element("span", "portrait");
  const [x, y] = pokemon.icon;
  sprite.style.backgroundPosition = x + "% " + y + "%";
  sprite.setAttribute("aria-hidden", "true");
  return sprite;
}

export function typeIcons(types) {
  const group = element("span", "type-icons");
  for (const type of types) {
    const label = element("span", "", type);
    const img = new Image(18, 18);
    img.src = "../images/types/" + type.toLowerCase() + ".png";
    img.alt = "";
    label.prepend(img);
    group.append(label);
  }
  return group;
}

const tiers = new Set(["Diamond", "Gold", "Silver", "Bronze"]);

export function enamel(tier) {
  if (!tiers.has(tier)) return "";
  return '<svg class="insignia" aria-hidden="true" viewBox="0 0 24 24"><use href="#rank-' + tier + '"/></svg>';
}

// Midtone and edge ink for each of the two sweeps on the printed ticket.
const inks = {
  Normal:   ["#9baac5", "#536481"],
  Fire:     ["#ff783c", "#bf3526"],
  Water:    ["#279ae8", "#1751ad"],
  Grass:    ["#3cc783", "#067563"],
  Electric: ["#ffcb29", "#a4590c"],
  Ice:      ["#6bdbec", "#126998"],
  Fighting: ["#ee5f52", "#a7253f"],
  Poison:   ["#c969cd", "#752f94"],
  Ground:   ["#e6a05a", "#9c502e"],
  Flying:   ["#71c5fb", "#445db5"],
  Psychic:  ["#ff769a", "#b4286a"],
  Bug:      ["#a1cb43", "#456e23"],
  Rock:     ["#c6ab72", "#81634b"],
  Ghost:    ["#8876dd", "#433197"],
  Dragon:   ["#6478ee", "#293b96"],
  Dark:     ["#6a6499", "#282345"],
  Steel:    ["#88b4cb", "#3d5878"],
  Fairy:    ["#f599c6", "#a42c77"],
};

function illustration(row, pokemon) {
  const art = element("span", "illustration");
  art.setAttribute("aria-hidden", "true");
  const [first, second = first] = pokemon.types;
  for (const [side, type] of [["first", first], ["second", second]]) {
    const [base, edge] = inks[type] || inks.Normal;
    art.style.setProperty("--" + side, base);
    art.style.setProperty("--" + side + "-edge", edge);
  }
  art.innerHTML = '<svg class="print" viewBox="0 0 100 74"><use href="#ticket-print"/></svg>';

  // Align by the visible center and either the feet or the hover anchor.
  // At the native tile limit the anchor stays fixed as the card grows.
  const [size, center, anchor, shift, foot, contact, hoverY] =
    framing[row.id] || [48, 50, 98, 0, 0, 55, 0];
  // Above a 200px card, stop dense poses growing past lighter sprites
  // that have already reached their native 128px tile size.
  art.style.setProperty("--tile", "min(128px, " + size + "cqw, " + size * 2 + "px)");
  const shadow = element("span", hoverY ? "contact airborne" : "contact");
  const x = (50 + shift) + "%";
  shadow.style.left = "calc(" + x + " + var(--tile) * " + foot + ")";
  shadow.style.width = "calc(var(--tile) * " + contact + " / 100)";
  const sprite = portrait(pokemon);
  const y = (hoverY || 68.5) + "cqw";
  sprite.style.left = "calc(" + x + " - var(--tile) * " + center + " / 100)";
  sprite.style.top = "calc(" + y + " - var(--tile) * " + anchor + " / 100)";
  art.append(shadow, sprite);
  if (row.megaForms.length) {
    const seal = new Image(22, 22);
    seal.className = "seal";
    seal.alt = "Mega Evolution";
    seal.src = "../images/icons/mega-evolution-v2.webp";
    art.append(seal);
  }
  return art;
}

export function pokemonCard(row, pokemon, pricing, onDetails) {
  const { tier, points } = pricing;
  const card = element("article", "pass");
  card.dataset.id = row.id;
  card.dataset.tier = tier;
  const inspect = element("button", "check");
  inspect.type = "button";
  inspect.setAttribute("aria-haspopup", "dialog");
  inspect.onclick = onDetails;

  const ticket = element("span", "ticket");
  const caption = element("span", "cap");
  caption.append(nameplate(row.name));
  const value = element("span", "value");
  value.title = (tier || "Pending") + " tier";
  value.insertAdjacentHTML("afterbegin", enamel(tier));
  value.append(fare(points));
  ticket.append(illustration(row, pokemon), value, caption, typeIcons(pokemon.types));
  inspect.append(ticket);
  const label = [row.name, ...pokemon.types, (tier || "Pending") + " tier",
    points == null ? "Price pending" : points + (points === 1 ? " point" : " points")];
  if (row.megaForms.length) label.push("Mega eligible");
  if (row.conditional) {
    const note = row.points + " solo · " + row.conditional.points + " with Tatsugiri";
    label.push(note);
    ticket.append(element("span", "con", note));
  }
  inspect.setAttribute("aria-label", label.join(", "));
  card.append(inspect);
  return card;
}
