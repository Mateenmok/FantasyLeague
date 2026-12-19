import { createLeagueCard } from "./league-card.js";

const profiles = window.PokeLeagueSeason2;
const home = document.querySelector(".season-home");
const exit = document.querySelector("[data-exit]");

function showTrainer() {
  const trainer = profiles.current();
  if (!trainer) {
    location.replace(exit.href);
    return;
  }
  document.title = trainer.name + " | PokéLeague · Season 2";
  home.replaceChildren(createLeagueCard(trainer));
}

exit.addEventListener("click", () => profiles.clear());
window.addEventListener("pageshow", event => {
  if (event.persisted) showTrainer();
});
showTrainer();
