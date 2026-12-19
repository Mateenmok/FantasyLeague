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

const colors = {
  Bug: "#91a119", Dark: "#50413f", Dragon: "#6673e6", Electric: "#fac000",
  Fairy: "#eb7ecd", Fighting: "#ff8000", Fire: "#fe7f36", Flying: "#81b9ef",
  Ghost: "#704170", Grass: "#57b355", Ground: "#915121", Ice: "#3fd8ff",
  Normal: "#9fa19f", Poison: "#9141cb", Psychic: "#ef4179", Rock: "#afa981",
  Steel: "#718593", Water: "#387ce5",
};

export function pokemonCard(row, pokemon, pricing, onDetails) {
  const card = element("article", "waiver-card");
  card.dataset.rank = pricing.tier;
  card.dataset.type = pokemon.types[0];
  const button = element("button", "inspect");
  button.setAttribute("aria-haspopup", "dialog");
  button.onclick = onDetails;
  const field = element("span", "art-field");
  field.style.setProperty("--type-color", colors[pokemon.types.at(-1)]);
  field.append(element("span", "sky"));
  const tier = element("span", "tier", pricing.tier || "Pending");
  const points = element("span", "points", pricing.points ?? "—");
  points.append(element("small", "", pricing.points === 1 ? " pt" : " pts"));
  field.append(tier, points, portrait(pokemon));
  if (row.megaForms.length) {
    const icon = new Image(22, 22);
    icon.className = "mega";
    icon.alt = "Mega Evolution";
    icon.src = "../images/icons/mega-evolution-v2.webp";
    field.append(icon);
  }
  const name = element("span", "species", row.name);
  if (row.name.length > 13) name.classList.add("long");
  button.append(field, name, typeIcons(pokemon.types));
  if (row.conditional) {
    button.append(element("span", "pair-note", row.points + " solo · " + row.conditional.points + " with Tatsugiri"));
  }
  card.append(button);
  return card;
}
