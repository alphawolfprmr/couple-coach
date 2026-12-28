// Equipment people can pick, and what we can read out of a typed answer.
export const GEAR = [
  ['dumbbells', 'Dumbbells', 'Weights'], ['kettlebell', 'Kettlebell', 'Weights'], ['barbell', 'Barbell & plates', 'Weights'], ['bench', 'Weight bench', 'Weights'], ['bands', 'Resistance bands', 'Weights'], ['pullupbar', 'Pull-up bar', 'Weights'],
  ['treadmill', 'Treadmill', 'Cardio'], ['bike', 'Exercise bike', 'Cardio'], ['elliptical', 'Elliptical', 'Cardio'], ['rower', 'Rowing machine', 'Cardio'],
  ['gym', 'A full gym', 'Everything'],
];
export const GEAR_LABEL = Object.fromEntries(GEAR.map(([k, l]) => [k, l]));
const WORDS = [[/dumb+\s?-?b?ells?|hand weights?|free weights?/, 'dumbbells'], [/kettle\s?-?bells?/, 'kettlebell'], [/bar\s?-?bell|squat rack|olympic bar/, 'barbell'], [/bench/, 'bench'], [/\bbands?\b|\btubes?\b/, 'bands'], [/pull\s?-?up bar|chin\s?-?up bar/, 'pullupbar'], [/tread\s?-?mill|walking pad/, 'treadmill'], [/peloton|exercise bike|stationary|spin bike|\bbike\b/, 'bike'], [/elliptical|cross\s?-?trainer/, 'elliptical'], [/row(er|ing machine)\b/, 'rower'], [/\bgym\b(?! mat)|planet fitness|ymca|fitness center/, 'gym']];
const parts = (t) => t.toLowerCase().replace(/[’]/g, "'").split(/[.,;\n]|\bbut\b|\b(?=(?:just|only|though) )/);
const LACK = /\b(no|don'?t (have|own|want|like|go)|do not (have|own)|haven'?t got|without|not|sold|broken|hate|can'?t (afford|get to|stand)|used to|wish i had|thinking (of|about)|might (get|buy)|cancell?ed)\b/;
export const readGear = (text = '') => { const on = [], off = []; for (const p of parts(text)) for (const [r, k] of WORDS) { const m = r.exec(p); if (m) (LACK.test(p.slice(0, m.index)) ? off : on).push(k); } return WORDS.map(([, k]) => k).filter((k) => on.includes(k)); };
export const noGear = (text = '') => /\b(no (equipment|weights|gear)|nothing (at home|to use|at all)|just (my )?body\s?weight|don'?t (have|own) (any|much|anything))\b/.test(text.toLowerCase().replace(/[’]/g, "'"));
export const owns = (equipment, key) => (equipment || []).includes('gym') || (equipment || []).includes(key);
// "5, 10 and 15" → [5, 10, 15]
export const readWeights = (text = '') => [...new Set((String(text).match(/\d+(\.\d+)?/g) || []).map(Number).filter((n) => n >= 1 && n <= 200))].sort((a, b) => a - b);
