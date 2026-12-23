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

const enamels = {
  Diamond: ["#065b8e", "#def6ff"],
  Gold: ["#92520b", "#fff1bf"],
  Silver: ["#445372", "#e5eaf8"],
  Bronze: ["#973c16", "#ffe3d4"],
};

export function enamel(tier) {
  if (!Object.hasOwn(enamels, tier)) return "";
  return '<svg class="insignia" aria-hidden="true" viewBox="0 0 24 24"><use href="#rank-' + tier + '"/></svg>';
}

// The little bars below the serial reflect the national Dex number.
function speciesCode(dexNo) {
  const bits = "1" + dexNo.toString(2).padStart(11, "0") + "1";
  let x = 0;
  let lines = "";
  for (const bit of bits) {
    const width = 1 + Number(bit);
    lines += "M" + x + " 0h" + width + "v6h-" + width + "z";
    x += width + 1;
  }
  return '<svg class="code" viewBox="0 0 ' + (x - 1) +
    ' 6" preserveAspectRatio="none"><path fill="currentColor" d="' + lines + '"/></svg>';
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

  const [left, top, width, center, contact, airborne] = framing[row.id] || [18, 5, 64, 50, 34, 0];
  const shadow = element("span", airborne ? "contact airborne" : "contact");
  shadow.style.left = center + "cqw";
  shadow.style.width = contact * 1.25 + "cqw";
  const sprite = portrait(pokemon);
  sprite.style.left = left + "cqw";
  sprite.style.top = top + "cqw";
  sprite.style.width = width + "cqw";

  const serial = element("span", "index");
  serial.append(element("span", "", "#" + String(row.dex).padStart(4, "0")));
  serial.insertAdjacentHTML("beforeend", speciesCode(row.dex));
  art.append(shadow, sprite, serial);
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
  const stub = element("span", "stub");
  const [ink, paper] = enamels[tier] || enamels.Silver;
  stub.style.setProperty("--stub", paper);
  stub.style.setProperty("--tint", ink);
  const rank = element("span", "tier", tier || "Pending");
  if (enamels[tier]) rank.insertAdjacentHTML("afterbegin", enamel(tier));
  stub.append(rank, fare(points));
  ticket.append(illustration(row, pokemon), caption, typeIcons(pokemon.types), stub);
  inspect.append(ticket);
  const label = [row.name, "No. " + row.dex, ...pokemon.types, tier,
    points == null ? "Price pending" : points + (points === 1 ? " point" : " points")];
  if (row.megaForms.length) label.push("Mega eligible");
  if (row.conditional) {
    const note = row.points + " solo · " + row.conditional.points + " with Tatsugiri";
    label.push(note);
    inspect.append(element("span", "con", note));
  }
  inspect.setAttribute("aria-label", label.join(", "));
  card.append(inspect);
  return card;
}
