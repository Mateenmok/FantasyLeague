// Public, read-only Season 2 profiles. Codes select a card and grant no account permissions.
// Each trainer needs a unique, stable id and an uppercase code reserved against guest/team names.
(() => {
  const trainers = [
    {
      id: "pufferz",
      code: "WORM",
      name: "Pufferz",
      sprite: "images/blaine.png",
      corporation: {
        name: "The Worm Depot",
        logo: "images/worm-depot.jpg",
        portraitBackground: "images/worm-depot-warehouse.webp",
        accent: "#ff722d",
      },
      title: "Season 0 Champion",
      seasons: [
        { season: 0, team: "Smear Squad", placement: "1st" },
        { season: 1, team: "Boston Eeltics", placement: "3rd" },
      ],
      bestKnownFor: "Masterful strategies, such as Air Balloon Torkoal or No Moves Scolipede",
      achievements: [],
    },
    {
      id: "shdwemp",
      code: "HYDRA",
      name: "SHDWEMP",
      sprite: "images/cynthia-masters.png",
      corporation: {
        name: "Hydrapplebee's",
        logo: "images/hydrapplebees.webp",
        portraitBackground: "images/hydrapplebees-grill.webp",
        portraitSign: "left 27% / 32% auto",
        accent: "#ff535c",
      },
      title: "Season 1 Champion",
      seasons: [
        { season: 0, team: "NC Dark Aura", placement: "5th" },
        { season: 1, team: "NC Ceruledge", placement: "1st" },
      ],
      bestKnownFor: "Admirer of Heliolisk, Toxapex, and Rotom-Fan. Has never missed a raw hypnosis in his life.",
      achievements: [],
    },
  ];

  const selectionKey = "pokeleague.season2.trainerId";
  window.PokeLeagueSeason2 = {
    byCode: code => trainers.find(trainer => trainer.code === code),
    select: trainer => sessionStorage.setItem(selectionKey, trainer.id),
    current() {
      const id = sessionStorage.getItem(selectionKey);
      return trainers.find(trainer => trainer.id === id);
    },
    clear: () => sessionStorage.removeItem(selectionKey),
  };
})();
