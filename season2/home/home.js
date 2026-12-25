import { createLeagueCard } from "./league-card.js";

const profiles = window.PokeLeagueSeason2;
const home = document.querySelector(".season-home");
const directory = document.querySelector(".directory");
const exit = document.querySelector("[data-exit]");
const back = document.querySelector("[data-return]");
const seats = 16;

function fillDirectory() {
  const grid = directory.querySelector(".directory-grid");
  if (grid.childElementCount) return;

  const trainers = profiles.all();
  directory.querySelector(".directory-total").textContent = `${trainers.length} / ${seats} assigned`;
  const vacancy = document.querySelector("#unassigned").content;
  for (const profile of trainers) {
    grid.append(createLeagueCard(profile, { directory: true }));
  }
  for (let number = trainers.length + 1; number <= seats; number++) {
    const slot = vacancy.cloneNode(true);
    slot.querySelector(".slot-number").textContent = "Slot " + String(number).padStart(2, "0");
    grid.append(slot);
  }
}

function showPage() {
  const trainer = profiles.current();
  if (!trainer) {
    location.replace(exit.href);
    return;
  }
  const browsing = location.hash === "#directory";
  document.title = (browsing ? "Executive Directory" : trainer.name) + " | PokéLeague · Season 2";
  home.hidden = browsing;
  exit.hidden = browsing;
  directory.hidden = !browsing;
  back.hidden = !browsing;

  if (browsing) {
    fillDirectory();
  } else if (home.dataset.trainer !== trainer.id) {
    home.querySelector(".league-card")?.remove();
    home.prepend(createLeagueCard(trainer));
    home.dataset.trainer = trainer.id;
    home.querySelector('[href="corporate-hq.html"]').hidden = !trainer.corporation.headquarters;
    home.querySelector("nav").hidden = false;
  }
}

exit.addEventListener("click", () => profiles.clear());
window.addEventListener("hashchange", () => {
  document.querySelector("dialog[open]")?.close();
  showPage();
  if (home.hidden) {
    window.scrollTo(0, 0);
    directory.querySelector("h1").focus({ preventScroll: true });
  } else {
    home.querySelector('[href="#directory"]').focus();
  }
});
window.addEventListener("pageshow", event => {
  if (event.persisted) showPage();
});
showPage();
