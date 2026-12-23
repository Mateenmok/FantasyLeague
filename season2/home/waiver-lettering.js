// Proportional cut-pixel lettering, 10-unit caps and 7-unit lowercase.
const punches = {
  A: [8, 'M0 10V3H1V1H2V0H6V1H7V3H8V10H6V7H2V10ZM2 5H6V3H5V2H3V3H2Z'],
  B: [8, 'M0 0H7V1H8V4H7V5H8V9H7V10H0ZM2 2V4H6V2ZM2 6V8H6V6Z'],
  C: [8, 'M2 0H7V1H8V3H6V2H2V8H6V7H8V9H7V10H2V9H1V8H0V2H1V1H2Z'],
  D: [8, 'M0 0H6V1H7V2H8V8H7V9H6V10H0ZM2 2V8H5V7H6V3H5V2Z'],
  E: [7, 'M0 0H7V2H2V4H6V6H2V8H7V10H0Z'],
  F: [7, 'M0 0H7V2H2V4H6V6H2V10H0Z'],
  G: [8, 'M2 0H7V1H8V3H6V2H2V8H6V6H4V4H8V9H7V10H2V9H1V8H0V2H1V1H2Z'],
  H: [8, 'M0 0H2V4H6V0H8V10H6V6H2V10H0Z'],
  I: [4, 'M0 0H4V1.5H3V8.5H4V10H0V8.5H1V1.5H0Z'],
  J: [7, 'M3 0H7V9H6V10H1V9H0V7H2V8H5V2H3Z'],
  K: [8, 'M0 0H2V4H3V3H4V2H5V1H6V0H8V2H7V3H6V4H5V6H6V7H7V8H8V10H6V9H5V8H4V7H3V6H2V10H0Z'],
  L: [7, 'M0 0H2V8H7V10H0Z'],
  M: [10, 'M0 0H3V1H4V3H6V1H7V0H10V10H8V3H7V5H6V7H4V5H3V3H2V10H0Z'],
  N: [8, 'M0 0H2V1H3V3H4V4H5V5H6V0H8V10H6V9H5V7H4V6H3V5H2V10H0Z'],
  O: [8, 'M2 0H6V1H7V2H8V8H7V9H6V10H2V9H1V8H0V2H1V1H2ZM2 2V8H6V2Z'],
  P: [8, 'M0 0H7V1H8V5H7V6H2V10H0ZM2 2V4H6V2Z'],
  Q: [8, 'M1 0H7V1H8V8H7V9H8V10H6V9H1V8H0V1H1ZM2 2V7H4V5H6V2Z'],
  R: [8, 'M0 0H7V1H8V5H7V6H6V7H7V8H8V10H6V9H5V8H4V7H3V6H2V10H0ZM2 2V4H6V2Z'],
  S: [8, 'M1 0H8V2H2V4H7V5H8V9H7V10H0V8H6V6H1V5H0V1H1Z'],
  T: [8, 'M0 0H8V2H5V10H3V2H0Z'],
  U: [8, 'M0 0H2V8H6V0H8V9H7V10H1V9H0Z'],
  V: [8, 'M0 0H2V5H3V7H5V5H6V0H8V6H7V8H6V9H5V10H3V9H2V8H1V6H0Z'],
  W: [10, 'M0 0H2V7H3V5H4V3H6V5H7V7H8V0H10V8H9V10H6V8H4V10H1V8H0Z'],
  X: [8, 'M0 0H2V2H3V3H5V2H6V0H8V3H7V4H6V6H7V7H8V10H6V8H5V7H3V8H2V10H0V7H1V6H2V4H1V3H0Z'],
  Y: [8, 'M0 0H2V3H3V4H5V3H6V0H8V4H7V5H6V6H5V10H3V6H2V5H1V4H0Z'],
  Z: [8, 'M0 0H8V3H7V4H6V5H5V6H4V7H3V8H8V10H0V7H1V6H2V5H3V4H4V3H5V2H0Z'],
  a: [7, 'M1 3H6V4H7V10H1V9H0V7H1V6H5V4.5H1ZM2 7.5V8.5H5V7.5Z'],
  b: [7, 'M0 0H2V3H6V4H7V9H6V10H0ZM2 5V8H5V5Z'],
  c: [6, 'M1 3H6V5H2V8H6V10H1V9H0V4H1Z'],
  d: [7, 'M5 0H7V10H1V9H0V4H1V3H5ZM2 5V8H5V5Z'],
  e: [7, 'M1 3H6V4H7V7.2H2V8.45H6.5V10H1V9H0V4H1ZM2 4.5V5.8H5V4.5Z'],
  f: [5, 'M2 0H5V2H3V3H5V5H3V10H1V5H0V3H1V1H2Z'],
  g: [7, 'M1 3H7V12H6V13H1V11.4H5V10H1V9H0V4H1ZM2 5V8H5V5Z'],
  h: [7, 'M0 0H2V3H6V4H7V10H5V5H2V10H0Z'],
  i: [2, 'M0 0H2V2H0ZM0 3H2V10H0Z'],
  j: [4, 'M2 0H4V2H2ZM2 3H4V12H3V13H0V11H2Z'],
  k: [7, 'M0 0H2V6H3V5H4V4H5V3H7V5H6V6H5V7H6V8H7V10H5V9H4V8H2V10H0Z'],
  l: [3, 'M0 0H2V8H3V10H1V9H0Z'],
  m: [10, 'M0 3H4V4H5V3H9V4H10V10H8V5H6V10H4V5H2V10H0Z'],
  n: [7, 'M0 3H6V4H7V10H5V5H2V10H0Z'],
  o: [7, 'M1 3H6V4H7V9H6V10H1V9H0V4H1ZM2 4.75V8.25H5V4.75Z'],
  p: [7, 'M0 3H6V4H7V9H6V10H2V13H0ZM2 5V8H5V5Z'],
  q: [7, 'M1 3H7V13H5V10H1V9H0V4H1ZM2 5V8H5V5Z'],
  r: [5, 'M0 3H2V4H3V3H5V5H3V6H2V10H0Z'],
  s: [6, 'M1 3H6V4.6H2V5.7H5V6.5H6V9H5V10H0V8.4H4V7.3H1V6.5H0V4H1Z'],
  t: [5, 'M1 1H3V3H5V5H3V8H5V10H2V9H1V5H0V3H1Z'],
  u: [7, 'M0 3H2V8H5V3H7V10H1V9H0Z'],
  v: [7, 'M0 3H2V6H3V8H4V6H5V3H7V7H6V9H5V10H2V9H1V7H0Z'],
  w: [10, 'M0 3H2V8H4V4H6V8H8V3H10V9H9V10H6V9H4V10H1V9H0Z'],
  x: [7, 'M0 3H2V4H3V5H4V4H5V3H7V5H6V6H5V7H6V8H7V10H5V9H4V8H3V9H2V10H0V8H1V7H2V6H1V5H0Z'],
  y: [7, 'M0 3H2V8H5V3H7V12H6V13H1V11.4H5V10H1V9H0Z'],
  z: [6, 'M0 3H6V5H5V6H4V7H3V8H6V10H0V8H1V7H2V6H3V5H0Z'],
  '.': [2, 'M0 8H2V10H0Z'],'’':[3,'M1 0H3V2H2V3H0V2H1Z'],'-':[5,'M0 5H5V7H0Z'],' ':[3,''],
  '0': [8, 'M1 0H7V1H8V9H7V10H1V9H0V1H1ZM2 2V8H6V2Z'],
  '1': [6, 'M0 2H1V1H2V0H4.5V8H6V10H0V8H2.3V3.4H0Z'],
  '2': [8, 'M0 1H1V0H7V1H8V5H7V6H2V8H8V10H0V5H1V4H6V2H2V3H0Z'],
  '3': [8, 'M0 0H7V1H8V4H7V6H8V9H7V10H0V8H6V6H2V4H6V2H0Z'],
  '4': [8, 'M3 0H5V2H4V3H3V4H2V5.5H5V3H7V5.5H8V7.4H7V10H5V7.4H0V3H1V2H2V1H3Z'],
  '5': [8, 'M0 0H8V2H2V4H7V5H8V9H7V10H0V8H6V6H0Z'],
  '6': [8, 'M1 0H7V2H2V4H7V5H8V9H7V10H1V9H0V1H1ZM2 6V8H6V6Z'],
  '7': [8, 'M0 0H8V4H7V5H6V6H5V8H4V10H2V7H3V5H4V4H5V3H6V2H0Z'],
  '8': [8, 'M1 0H7V1H8V4H7V6H8V9H7V10H1V9H0V6H1V4H0V1H1ZM2 2V4H6V2ZM2 6V8H6V6Z'],
  '9': [8, 'M1 0H7V1H8V9H7V10H1V8H6V6H1V5H0V1H1ZM2 2V4H6V2Z']
};

const namespace = "http://www.w3.org/2000/svg";
function stamp(text, width, height) {
  const svg = document.createElementNS(namespace, "svg");
  svg.classList.add("stamp");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.setProperty("--units", width);
  // Retain the literal text alongside the drawn lettering.
  const title = document.createElementNS(namespace, "title");
  title.textContent = text;
  svg.append(title);
  return svg;
}

// Each glyph is cut from the same grid. Tuck open pairs together, keeping
// extra space between consecutive verticals such as the l's in Rillaboom.
const kern = { Ta: -.7, Ty: -.6, To: -.7, Te: -.7, Fa: -.5, Fo: -.45,
  Wa: -.5, Va: -.5, Ra: -.25, Ly: -.4, ll: .2, li: .2, il: .2, ri: .12, "10": .12 };
function line(text, tracking) {
  let width = 0;
  let paths = "";
  let previous = "";
  for (const ch of text) {
    const [advance, path] = punches[ch];
    if (previous) width += tracking + (kern[previous + ch] || 0);
    if (path) paths += '<path transform="translate(' + width.toFixed(2) + ' 0)" d="' + path + '"/>';
    width += advance;
    previous = ch;
  }
  return { width: Number(width.toFixed(2)), paths };
}

export function nameplate(name) {
  if (![...name].every(ch => punches[ch])) return document.createTextNode(name);
  const { width, paths } = line(name, 1.45);
  const svg = stamp(name, width, 13);
  svg.style.setProperty("--fit", Math.min(1, 92 / width));
  svg.insertAdjacentHTML("beforeend", paths);
  return svg;
}

// Draw both parts as one small-cap price imprint. The unit is optically
// centered against the numerals and always finishes at the same right edge.
export function fare(points) {
  const cost = document.createElement("span");
  cost.className = "cost";
  if (points == null) {
    cost.textContent = "—";
    return cost;
  }
  const unit = points === 1 ? "PT" : "PTS";
  const amount = line(String(points), 1.25);
  const letters = line(unit, 1.55);
  const start = amount.width + 3.05;
  const svg = stamp(points + " " + unit, start + letters.width * .67, 10);
  svg.insertAdjacentHTML("beforeend", amount.paths +
    '<g transform="translate(' + start + ' 2.05) scale(.67)">' + letters.paths + '</g>');
  cost.append(svg);
  return cost;
}
