// Instances own their controls and dialog, so multiple trainers can share the template.
export function createLeagueCard(trainer) {
  const card = document.querySelector("#league-card").content.firstElementChild.cloneNode(true);
  const { name, corporation, title, seasons, bestKnownFor, achievements, roster } = trainer;
  card.setAttribute("aria-label", name + " · League Card");
  card.style.setProperty("--company-color", corporation.accent);
  card.style.setProperty("--name-scale", Math.min(1, 7 / name.length));
  card.querySelectorAll("[data-name]").forEach(el => { el.textContent = name; });
  card.querySelectorAll("[data-company]").forEach(el => { el.textContent = corporation.name; });
  card.querySelectorAll(".logo").forEach(img => { img.src = corporation.logo; });
  card.querySelector(".sprite").src = trainer.sprite;
  card.querySelector(".honor").hidden = !title;
  card.querySelector("[data-title]").textContent = title || "";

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
  if (roster?.length) {
    dialog.querySelector(".roster-message").hidden = true;
    fillList(dialog.querySelector("ul"), roster);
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
    face.querySelector("[data-roster]").addEventListener("click", () => dialog.showModal());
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
