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
        headquarters: "images/worm-depot-hq.webp",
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
    {
      id: "flan",
      code: "DELI",
      name: "FLAN",
      sprite: "images/iris-gen5bw2.png",
      spriteOffset: "3.75%", // Three transparent rows below Iris's feet in the 80px sprite.
      corporation: {
        name: "Emboar's Head",
        logo: "images/emboars-head.webp",
        portraitBackground: "images/emboars-head-deli.webp",
        portraitSign: "3.6% 26% / 28.5% auto",
        accent: "#f3b94b",
      },
      title: "Torterra Researcher",
      titleIcon: "images/torterra.png",
      titleColor: "#a7e384",
      seasons: [
        { season: 0, team: "Daytona Torterras", placement: "8th" },
        { season: 1, team: "Daytona Torterras", placement: "10th" },
      ],
      bestKnownFor: "Using his mascots in battle, even when it's not a good matchup, because he's just that loyal.",
      achievements: [],
    },
    {
      id: "chorizo",
      code: "SALAZ",
      name: "CHORIZO",
      sprite: "images/swimmerf-gen6.png",
      corporation: {
        name: "Salazzler Steakhouse",
        logo: "images/salazzler.webp",
        portraitBackground: "images/salazzler-buffet.webp",
        logoMask: "images/salazzler-sign.svg",
        portraitSign: "4% 20.5% / 29.5% auto",
        signTransform: "skewY(8deg)",
        accent: "#ff497a",
      },
      title: "Jester",
      titleIcon: "images/jester.svg",
      titleColor: "#ff99c6",
      seasons: [
        { season: 0, team: null, placement: null },
        { season: 1, team: "Chicago Conkquerers", placement: "4th" },
      ],
      bestKnownFor: "Being the most rooted for player on the LetsNot YouTube channel.",
      achievements: [],
    },
    {
      id: "omen",
      code: "OMEN",
      name: "OMEN",
      sprite: "images/omen.png",
      corporation: {
        name: "RuneBalance",
        logo: "images/runebalance.webp",
        logoBlend: "lighten",
        portraitBackground: "images/runebalance-store.webp",
        shadeSeason: true, // The overhead track light passes behind the season label.
        portraitSign: "8% 28% / 55% auto",
        signTransform: "perspective(53cqw) rotateY(32deg) skewY(29deg) scaleY(.6)",
        accent: "#c598ff",
      },
      title: "Mr. Impactful",
      titleIcon: "images/rune-eye.svg",
      titleColor: "#f4a7e8",
      seasons: [
        { season: 0, team: "South Jersey Hounds", placement: "7th" },
        { season: 1, team: "South Jersey Hounds", placement: "14th" },
      ],
      bestKnownFor: "Striking fear into the hearts of opposing GMs.",
      achievements: [],
    },
    {
      id: "norfiril",
      code: "SNARL",
      name: "NORFIRIL",
      sprite: "images/norfiril.png",
      spriteOffset: "2.5%", // Two transparent rows below the trainer's feet.
      corporation: {
        name: "ZapChat",
        logo: "images/zapchat.webp",
        logoBlend: "normal",
        portraitBackground: "images/zapchat-campus.webp",
        portraitRatio: "1190 / 1322",
        shadeSeason: true,
        portraitSign: "left top / 18.6% auto",
        signTransform: "translate(76.9%, 22.8%) perspective(400cqw) rotateY(-14deg) skewY(-2.8deg) scaleY(.985)",
        accent: "#fff01f",
      },
      title: "Israel's Greatest",
      titleIcon: "images/israel.svg",
      titleColor: "#a9d5ff",
      seasons: [
        { season: 0, team: null, placement: null },
        { season: 1, team: "San Francisco Soulfire", placement: "9th" },
      ],
      bestKnownFor: "Clicking Snarl and traumatizing UConn.",
      achievements: [],
    },
    {
      id: "fear",
      code: "HOT",
      name: "FEAR",
      sprite: "images/benga.png",
      corporation: {
        name: "Flamin' Hot Typhlos",
        logo: "images/typhlos.webp",
        portraitBackground: "images/typhlos-roastery.webp",
        portraitRatio: "1122 / 1402",
        portraitY: "69%", // Keep Benga's feet on the deck in front of the rail.
        portraitSign: "5.25% 29% / 21.8% auto",
        shadeSeason: true,
        accent: "#ff642a",
      },
      title: "Season 0 Runner Up",
      titleIcon: "images/runner-up.svg",
      titleColor: "#d4dfea",
      seasons: [
        { season: 0, team: "Fukushima Fear", placement: "2nd" },
        { season: 1, team: "Sunnyshore City Shelter", placement: "13th" },
      ],
      bestKnownFor: "Enjoying his time out on the lake #FuckThePults",
      achievements: [],
    },
    {
      id: "letsnot",
      code: "RBULL",
      name: "LETSNOT",
      sprite: "images/kamado.png",
      spriteOffset: "1.25%", // One transparent row below the trainer's feet.
      corporation: {
        name: "Rage Bull",
        logo: "images/rage-bull.webp",
        logoBlend: "normal",
        portraitBackground: "images/rage-bull-night-match.webp",
        portraitRatio: "1190 / 1322",
        portraitSign: "left top / 24% auto",
        signTransform: "translate(6.4%, 21.2%) skewY(2.7deg) scaleY(.87)",
        accent: "#ff4663",
      },
      title: "Season 1 Runner Up",
      titleIcon: "images/runner-up.svg",
      titleColor: "#d4dfea",
      seasons: [
        { season: 0, team: null, placement: null },
        { season: 1, team: "Stockholm Spin Cycles", placement: "2nd" },
      ],
      bestKnownFor: "Megahorn (and making YouTube videos I guess)",
      achievements: [],
    },
  ];

  const selectionKey = "pokeleague.season2.trainerId";
  window.PokeLeagueSeason2 = {
    all: () => trainers.map(({ code, ...profile }) => profile),
    byCode: code => trainers.find(trainer => trainer.code === code),
    select: trainer => sessionStorage.setItem(selectionKey, trainer.id),
    current() {
      const id = sessionStorage.getItem(selectionKey);
      return trainers.find(trainer => trainer.id === id);
    },
    clear: () => sessionStorage.removeItem(selectionKey),
  };
})();
