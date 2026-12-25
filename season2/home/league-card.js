import { readWaivers, loadPool } from "./waiver-api.js";

// Instances own their controls and dialog, so multiple trainers can share the template.
export function createLeagueCard(trainer, { directory = false } = {}) {
  const card = document.querySelector("#league-card").content.firstElementChild.cloneNode(true);
  const { name, corporation, title, seasons, bestKnownFor, achievements } = trainer;
  card.setAttribute("aria-label", name + " · League Card");
  card.style.setProperty("--company-color", corporation.accent);
  if (trainer.spriteOffset) card.style.setProperty("--sprite-offset", trainer.spriteOffset);
  if (corporation.portraitBackground) {
    card.style.setProperty("--portrait-background", `url("${corporation.portraitBackground}") center var(--portrait-y, 50%)`);
    if (corporation.portraitY) card.style.setProperty("--portrait-y", corporation.portraitY);
    if (corporation.shadeSeason) card.querySelector(".harbor").classList.add("shade-season");
    if (corporation.portraitSign) {
      card.style.setProperty("--portrait-sign", `url("${corporation.logo}") ${corporation.portraitSign}`);
      if (corporation.portraitRatio) {
        const portrait = card.querySelector(".harbor");
        portrait.classList.add("fit-sign");
        portrait.style.setProperty("--portrait-ratio", corporation.portraitRatio);
      }
      if (corporation.logoMask) {
        const mask = `url("${corporation.logoMask}")`;
        card.style.setProperty("--sign-mask", `${mask} ${corporation.portraitSign} no-repeat`);
        card.style.setProperty("--logo-mask", `${mask} center / contain no-repeat`);
      } else {
        card.style.setProperty("--logo-blend", corporation.logoBlend || "screen");
      }
      if (corporation.signTransform) card.style.setProperty("--sign-transform", corporation.signTransform);
    }
  }
  card.style.setProperty("--name-scale", Math.min(1, 7 / name.length));
  card.querySelectorAll("[data-name]").forEach(el => { el.textContent = name; });
  card.querySelectorAll("[data-company]").forEach(el => { el.textContent = corporation.name; });
  card.querySelectorAll(".logo").forEach(img => { img.src = corporation.logo; });
  card.querySelector(".sprite").src = trainer.sprite;
  const honor = card.querySelector(".honor");
  honor.hidden = !title;
  honor.querySelector("[data-title]").textContent = title || "";
  if (trainer.titleColor) honor.style.setProperty("--title-color", trainer.titleColor);
  if (trainer.titleIcon) {
    const icon = new Image();
    icon.alt = "";
    icon.src = trainer.titleIcon;
    honor.querySelector("svg").replaceWith(icon);
  }

  const record = card.querySelector(".record");
  for (const { season, team, placement } of seasons) {
    const row = document.createElement("div");
    const label = document.createElement("dt");
    const club = document.createElement("span");
    const result = document.createElement("dd");
    label.textContent = "Season " + season + " ";
    club.textContent = team;
    label.append(club);
    result.textContent = placement || "—";
    const place = Number.parseInt(placement, 10);
    if (place) result.dataset.place = place >= 8 ? "8+" : place;
    row.append(label, result);
    record.append(row);
  }
  card.querySelector(".blurb").textContent = bestKnownFor || "—";
  const honors = card.querySelector(".achievements");
  if (achievements?.length) {
    fillList(honors.querySelector("ul"), achievements);
    honors.hidden = false;
  }

  const dialog = card.querySelector(".roster");
  if (directory) {
    card.querySelector("h1").setAttribute("aria-level", "2");
    dialog.setAttribute("aria-label", name + " · Season 2 roster");
  }
  async function showRoster() {
    const message = dialog.querySelector(".roster-message");
    const list = dialog.querySelector("ul");
    list.hidden = true;
    message.hidden = false;
    message.textContent = "Loading roster…";
    dialog.showModal();
    try {
      const [{ pool }, { rosters }] = await Promise.all([loadPool(), readWaivers(trainer.id)]);
      const roster = rosters[trainer.id];
      message.textContent = directory
        ? "No Pokémon on this Season 2 roster yet."
        : "No Pokémon on your Season 2 roster yet.";
      if (roster.length) {
        list.replaceChildren();
        fillList(list, roster.map(id => pool.find(row => row.id === id).name));
        message.hidden = true;
      }
    } catch {
      message.textContent = "Couldn’t load the Season 2 roster. Please try again.";
    }
  }

  const [front, back] = card.querySelectorAll(".card-face");
  const controls = document.querySelector("#card-commands").content;
  for (const face of [front, back]) {
    face.append(controls.cloneNode(true));
    const flip = face.querySelector("[data-flip]");
    if (face === back) flip.querySelector("span").textContent = "Front";
    flip.addEventListener("click", () => {
      const target = face === front ? back : front;
      card.classList.toggle("is-flipped", target === back);
      target.inert = false;
      target.removeAttribute("aria-hidden");
      target.querySelector("[data-flip]").focus({ preventScroll: true });
      face.inert = true;
      face.setAttribute("aria-hidden", "true");
    });
    const roster = face.querySelector("[data-roster]");
    if (directory) {
      flip.setAttribute("aria-label", flip.textContent.trim() + " · " + name);
      roster.setAttribute("aria-label", "View roster · " + name);
    }
    roster.addEventListener("click", showRoster);
  }
  return card;
}

function fillList(list, items) {
  for (const text of items) {
    const item = document.createElement("li");
    item.textContent = text;
    list.append(item);
  }
  list.hidden = false;
}
