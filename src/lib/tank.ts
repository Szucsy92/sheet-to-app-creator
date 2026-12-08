// Tartály űrtartalom-táblázat (tartály száma: 01304, PETROL Kft. 5/2026).
// 1. oszlop: a mérőcső felső szájsíkja és a folyadékszint közötti távolság (cm)
// 2. oszlop: a tartályban lévő folyadék űrtartalma (liter)
// [távolság cm, térfogat l] – a távolság nő, a térfogat csökken.
export const TANK_ID = "01304";

const RAW: [number, number][] = [
  [217, 113], [216, 138], [215, 164], [214, 190], [213, 218], [212, 248], [211, 279], [210, 311],
  [209, 346], [208, 382], [207, 420], [206, 460], [205, 500], [204, 541], [203, 582], [202, 622],
  [201, 663], [200, 705], [199, 750], [198, 795], [197, 841], [196, 886], [195, 934], [194, 983],
  [193, 1032], [192, 1080], [191, 1132], [190, 1184], [189, 1237], [188, 1289], [187, 1343],
  [186, 1397], [185, 1451], [184, 1506], [183, 1563], [182, 1620], [181, 1677], [180, 1736],
  [179, 1797], [178, 1858], [177, 1919], [176, 1981], [175, 2044], [174, 2106], [173, 2171],
  [172, 2235], [171, 2300], [170, 2365], [169, 2429], [168, 2494], [167, 2559], [166, 2625],
  [165, 2691], [164, 2757], [163, 2822], [162, 2888], [161, 2954], [160, 3021], [159, 3089],
  [158, 3158], [157, 3226], [156, 3295], [155, 3363], [154, 3432], [153, 3500], [152, 3570],
  [151, 3641], [150, 3711], [149, 3782], [148, 3852], [147, 3923], [146, 3993], [145, 4064],
  [144, 4136], [143, 4207], [142, 4279], [141, 4350], [140, 4421], [139, 4493], [138, 4565],
  [137, 4638], [136, 4710], [135, 4783], [134, 4855], [133, 4928], [132, 5000], [131, 5074],
  [130, 5147], [129, 5221], [128, 5294], [127, 5368], [126, 5441], [125, 5514], [124, 5586],
  [123, 5657], [122, 5729], [121, 5800], [120, 5871], [119, 5943], [118, 6014], [117, 6086],
  [116, 6157], [115, 6229], [114, 6300], [113, 6371], [112, 6443], [111, 6514], [110, 6586],
  [109, 6657], [108, 6729], [107, 6800], [106, 6871], [105, 6943], [104, 7014], [103, 7083],
  [102, 7153], [101, 7222], [100, 7292], [99, 7361], [98, 7431], [97, 7500], [96, 7569],
  [95, 7638], [94, 7707], [93, 7776], [92, 7845], [91, 7913], [90, 7980], [89, 8047],
  [88, 8113], [87, 8180], [86, 8247], [85, 8313], [84, 8377], [83, 8442], [82, 8506],
  [81, 8569], [80, 8631], [79, 8694], [78, 8756], [77, 8819], [76, 8881], [75, 8942],
  [74, 9003], [73, 9064], [72, 9124], [71, 9185], [70, 9245], [69, 9306], [68, 9365],
  [67, 9424], [66, 9482], [65, 9541], [64, 9600], [63, 9659], [62, 9717], [61, 9772],
  [60, 9825], [59, 9875], [58, 9923], [57, 9967], [56, 10008],
];

export const TANK_TABLE = new Map<number, number>(RAW);
export const TANK_MIN_CM = 56;
export const TANK_MAX_CM = 217;

export type TankResult =
  | { ok: true; volume: number }
  | { ok: false; message: string };

/**
 * Térfogat (liter) a mérőcső tetejétől mért távolságból (cm).
 * A táblázat csak egész cm-ekhez ad értéket, ezért a közbülső értéket
 * lineárisan interpoláljuk (az útmutató 3. oszlopa szerinti mm-enkénti
 * térfogatváltozással egyenértékű).
 */
export function tankVolume(cm: number): TankResult {
  if (!Number.isFinite(cm)) return { ok: false, message: "Érvénytelen" };
  if (cm < TANK_MIN_CM || cm > TANK_MAX_CM) {
    return { ok: false, message: `A táblázat ${TANK_MIN_CM}–${TANK_MAX_CM} cm között érvényes.` };
  }
  const lo = Math.floor(cm);
  const vLo = TANK_TABLE.get(lo);
  if (vLo === undefined) return { ok: false, message: "Érvénytelen" };
  const frac = Math.round((cm - lo) * 1000) / 1000;
  if (frac === 0) return { ok: true, volume: vLo };
  const vHi = TANK_TABLE.get(lo + 1);
  if (vHi === undefined) return { ok: false, message: "Érvénytelen" };
  return { ok: true, volume: Math.round(vLo - frac * (vLo - vHi)) };
}
