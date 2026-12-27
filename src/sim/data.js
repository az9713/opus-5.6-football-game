// Invented clubs and players.
export const FORM = {
  '4-3-3': [['GK', -1, 0], ['LB', -.55, -.78], ['CB', -.66, -.26], ['CB', -.66, .26], ['RB', -.55, .78], ['CM', -.05, -.42], ['DM', -.28, 0], ['CM', -.05, .42], ['LW', .5, -.76], ['ST', .62, 0], ['RW', .5, .76]],
  '4-4-2': [['GK', -1, 0], ['LB', -.55, -.78], ['CB', -.66, -.26], ['CB', -.66, .26], ['RB', -.55, .78], ['LM', .05, -.78], ['CM', -.15, -.25], ['CM', -.15, .25], ['RM', .05, .78], ['ST', .58, -.22], ['ST', .62, .22]],
  '3-5-2': [['GK', -1, 0], ['CB', -.64, -.45], ['CB', -.68, 0], ['CB', -.64, .45], ['LM', -.05, -.86], ['CM', -.05, -.38], ['DM', -.28, 0], ['CM', -.05, .38], ['RM', -.05, .86], ['ST', .58, -.2], ['ST', .62, .2]],
};
export const CLUBS = [
  { name: 'Harbour City', code: 'HBC', form: '4-3-3', kit: ['#c8102e', '#ffffff', '#c8102e'], alt: ['#f2f2f2', '#c8102e', '#f2f2f2'], pat: 'stripes', gk: '#22b573', q: 82 },
  { name: 'Northfield Rovers', code: 'NFR', form: '4-4-2', kit: ['#1747b0', '#f5f7fa', '#1747b0'], alt: ['#ffd23f', '#1747b0', '#ffd23f'], pat: 'hoops', gk: '#f28c28', q: 80 },
  { name: 'Atlas Verde', code: 'ATV', form: '4-3-3', kit: ['#0f7a43', '#111111', '#0f7a43'], alt: ['#ececec', '#0f7a43', '#ececec'], pat: 'sash', gk: '#e03a8a', q: 84 },
  { name: 'Solari FC', code: 'SOL', form: '3-5-2', kit: ['#f7b801', '#1b1b3a', '#f7b801'], alt: ['#1b1b3a', '#f7b801', '#1b1b3a'], pat: 'halves', gk: '#7fdbff', q: 79 },
  { name: 'Kestrel Athletic', code: 'KES', form: '4-4-2', kit: ['#f4f4f4', '#20222b', '#f4f4f4'], alt: ['#7a1fa2', '#ffffff', '#7a1fa2'], pat: 'plain', gk: '#2bd46b', q: 77 },
  { name: 'Ironbridge United', code: 'IRN', form: '4-3-3', kit: ['#5b1a2e', '#9fd3f0', '#5b1a2e'], alt: ['#9fd3f0', '#5b1a2e', '#9fd3f0'], pat: 'sleeves', gk: '#d7f205', q: 81 },
];
const SUR = 'Adeyo Barras Calder Dovic Ekström Farrow Gastov Halloran Ishida Jorvik Kamara Lindqvist Moreau Nakato Okonjo Petrakis Quill Rosvall Sandoval Tavener Ulloa Varga Westley Xanthos Yilmazer Zubiri Abara Brandvold Castellane Drummore Eszter Fontane Grieve Holloway Ivarsson Jessop Kowal Lacroix Mbeki Norling Oduya Pelham Rydell Soares Thorne Umarov Venter Wolde Yoon Zeman'.split(' ');
export function squad(club, rnd) {
  const names = [...SUR].sort(() => rnd() - .5), nums = { GK: 1, LB: 3, RB: 2, DM: 6, LW: 11, RW: 7, LM: 11, RM: 7 }, used = new Set();
  const mk = (role, i) => {
    const r = b => Math.max(40, Math.min(97, Math.round(club.q + b + (rnd() - .5) * 14))), fw = /ST|W/.test(role), df = /B/.test(role);
    let n = nums[role]; if (!n || used.has(n)) { n = role === 'CB' ? 4 : role === 'ST' ? 9 : 8; while (used.has(n)) n++; } used.add(n);
    return { name: names[i], num: n, role, pace: r(/W|LB|RB|LM|RM|ST/.test(role) ? 5 : -4), pass: r(/M/.test(role) ? 5 : -2), shot: r(fw ? 6 : df ? -16 : -4), tackle: r(df || role === 'DM' ? 6 : -14), touch: r(fw || /M/.test(role) ? 4 : -4), head: r(role === 'CB' || role === 'ST' ? 6 : -5), gk: role === 'GK' ? r(3) : 20,
      look: { face: Math.floor(rnd() * 6), skin: rnd(), hair: Math.floor(rnd() * 6), hairTone: rnd(), h: .955 + rnd() * .085 + (role === 'GK' || role === 'CB' ? .025 : 0), boots: Math.floor(rnd() * 6), left: rnd() < .22 } };
  };
  const xi = FORM[club.form].map(([role], i) => mk(role, i)), bench = ['GK', 'CB', 'LB', 'CM', 'DM', 'RW', 'ST'].map((role, i) => mk(role, 11 + i));
  return { xi, bench };
}
