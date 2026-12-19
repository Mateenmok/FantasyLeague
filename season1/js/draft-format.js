(() => {
  const MAIN_ORDER = [
    "daytona-torterras", "kansas-krooks", "south-jersey-hounds",
    "chicago-conkquerers", "las-vegas-gatrs", "north-carolina-ceruledge",
    "uconn-arcanines", "boston-eeltics", "sunnyshore-city-shelter",
    "massachusetts-midnight", "miami-dragapults", "san-francisco-soulfire",
    "stockholm-spin-cycles", "dallas-disguises",
  ];
  const rounds = 9;
  function teamAt(pickIndex, teams = MAIN_ORDER) {
    if (!teams.length || pickIndex < 0 || pickIndex >= teams.length * rounds) return null;
    const round = Math.floor(pickIndex / teams.length);
    const slot = pickIndex % teams.length;
    return teams[round % 2 ? teams.length - 1 - slot : slot];
  }
  window.PokeLeagueDraftFormat = Object.freeze({ teams: Object.freeze(MAIN_ORDER), rounds, teamAt });
})();
