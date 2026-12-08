// Tartályok űrtartalom-táblázatai.
// Új tartály hozzáadása: 1) másold be a táblázatot [távolság cm, térfogat l] párokként (pl. lent a HETENY_RHD10_01304 mintájára),
// 2) vedd fel a TANKS listába egy makeTank(id, telephely, név, szám, táblázat, termék) sorral; a telephely szerint külön fülre kerül. A választó az appban magától megjelenik, ha több tartály van.
// Táblázat oszlopai: 1. = a mérőcső felső szájsíkja és a folyadékszint közötti távolság (cm),
// 2. = a tartályban lévő folyadék űrtartalma (liter). A távolság nő, a térfogat csökken.
export type Tank = {
  id: string; // egyedi, ékezet nélküli azonosító (ez kerül a mentésbe)
  site: string; // telephely (a Tartály fülön ez szerint vannak szétválasztva), pl. "Hetény", "Várpalota"
  name: string; // megjelenő név
  number: string; // tartály száma
  product?: "benzin" | "gazolaj"; // a tartályban tárolt termék (a Termék választóval egyezik)
  table: Map<number, number>;
  minCm: number;
  maxCm: number;
};

function makeTank(
  id: string,
  site: string,
  name: string,
  number: string,
  raw: [number, number][],
  product?: "benzin" | "gazolaj",
): Tank {
  const cms = raw.map(([cm]) => cm);
  const tank: Tank = { id, site, name, number, table: new Map(raw), minCm: Math.min(...cms), maxCm: Math.max(...cms) };
  if (product) tank.product = product;
  return tank;
}

/** Tömör megadás: a térfogatok (liter) a legnagyobb cm-től lefelé, cm-enként egy érték, szóközzel elválasztva. */
function descending(startCm: number, volumes: string): [number, number][] {
  return volumes
    .trim()
    .split(/\s+/)
    .map((v, i) => [startCm - i, Number(v)] as [number, number]);
}

const HETENY_RHD10_01304: [number, number][] = [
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

// Várpalota (PETROL Kft. hitelesített táblázatok)
// 25 m³ gázolaj, tartály száma: 2/go (42/2025)
const VARPALOTA_25_GO = descending(381,
  "778 833 889 944 1000 1069 1139 1208 1284 1369 1453 1538 1623 1708 1792 1877 1962 2047 2131 2216 2306 " +
  "2398 " +
  "2491 2583 2676 2770 2868 2966 3064 3162 3260 3365 3469 3573 3677 3783 3891 4000 4109 4217 4326 4435 " +
  "4543 4652 4762 4878 4994 5110 5227 5341 5455 5568 5682 5800 5925 6050 6175 6300 6425 6550 6675 6800 " +
  "6925 7050 7175 7300 7425 7551 7677 7803 7929 8056 8182 8308 8434 8561 8687 8814 8943 9072 9201 9330 " +
  "9459 9588 9716 9845 9974 10108 10242 10376 10511 10645 10780 10914 11048 11183 11318 11454 11590 " +
  "11726 11861 11997 " +
  "12133 12269 12405 12539 12669 12799 12930 13060 13190 13320 13451 13581 13711 13836 13958 14081 " +
  "14203 14326 14449 14571 14694 14816 14939 15074 15223 15372 15521 15670 15818 15967 16116 16263 " +
  "16393 16523 16654 16784 16914 17044 17174 17305 " +
  "17435 17561 17684 17806 17929 18051 18174 18297 18419 18542 18664 18793 18936 19079 19221 19333 " +
  "19438 19542 19646 19750 19869 19988 20107 20226 20345 20464 20583 20702 20818 20932 21045 21159 " +
  "21273 21386 21500 21614 21727 21835 21941 22048 " +
  "22154 22260 22362 22464 22566 22668 22769 22863 22958 23052 23146 23241 23333 23426 23519 23611 " +
  "23704 23792 23875 23958 24040 24121 24202 24281 24359 24438 24516 24594 24672 24750 24813 24875",
);

// 50 m³ gázolaj, tartály száma: 3/0251509 (5/2026)
const VARPALOTA_50_GO = descending(389,
  "550 650 750 850 950 1061 1183 1305 1427 1554 1689 1824 1959 2106 2258 2409 2565 2726 2887 3048 3210 " +
  "3371 3535 3711 3886 4061 4237 4412 4593 4778 " +
  "4963 5148 5333 5520 5720 5920 6120 6320 6521 6729 6938 7146 7354 7565 7783 8000 8217 8435 8656 8878 " +
  "9100 9322 9545 9773 10000 10227 10455 10686 10919 11151 11384 11616 11849 12081 12314 12550 12797 " +
  "13045 13292 13540 " +
  "13787 14035 14282 14530 14777 15025 15278 15530 15783 16035 16288 16540 16793 17045 17298 17552 " +
  "17809 18067 18325 18582 18840 19098 19356 19613 19871 20132 20395 20658 20921 21184 21447 21711 " +
  "21974 22237 22500 22766 23032 23298 23564 23830 " +
  "24096 24362 24628 24894 25160 25426 25691 25957 26223 26489 26755 27021 27287 27553 27819 28085 " +
  "28351 28617 28883 29149 29415 29681 29947 30211 30474 30737 31000 31263 31526 31789 32053 32316 " +
  "32578 32839 33099 33359 33620 33880 34141 34401 " +
  "34661 34922 35175 35425 35675 35925 36175 36425 36675 36925 37175 37425 37671 37915 38159 38402 " +
  "38643 38881 39119 39357 39593 39826 40058 40291 40523 40750 40977 41205 41432 41659 41886 42114 " +
  "42341 42567 42789 43011 43233 43456 43670 43883 " +
  "44096 44309 44520 44724 44929 45133 45337 45538 45731 45923 46115 46308 46500 46682 46864 47045 " +
  "47227 47409 47583 47750 47917 48081 48242 48403 48563 48719 48875 49030 49182 49333 49485 49622 " +
  "49757 49892 50027",
);

// 25 m³ benzin (ESZ-95), tartály száma: 1 (06/2022)
const VARPALOTA_25_B = descending(388,
  "281 333 385 438 490 550 613 675 738 801 865 929 994 1068 1144 1220 1298 1377 1456 1536 1615 1694 " +
  "1777 1868 1959 2050 2141 2232 2325 " +
  "2420 2514 2608 2703 2799 2897 2995 3093 3191 3292 3396 3500 3604 3708 3815 3924 4033 4141 4250 4361 " +
  "4472 4583 4694 4807 4920 5034 5148 5262 5378 5494 5610 5727 5845 5964 6083 6202 6324 6448 6572 6696 " +
  "6819 6943 7067 7191 7314 7438 7564 7691 7819 7946 8074 8202 8329 8457 8584 8712 8841 8971 9102 9232 " +
  "9362 9492 9622 9753 9883 10013 10145 10276 10408 10539 10671 10803 10934 11066 11197 11331 11465 " +
  "11599 11734 11868 " +
  "12003 12137 12272 12406 12541 12677 12813 12948 13084 13220 13356 13492 13628 13763 13898 14032 " +
  "14167 14301 14435 14570 14704 14839 14973 15105 15237 15368 15500 15632 15763 15895 16026 16158 " +
  "16288 16416 16543 16671 16798 16926 17054 17181 " +
  "17309 17436 17562 17686 17809 17933 18057 18181 18304 18428 18552 18676 18798 18917 19036 19155 " +
  "19274 19393 19512 19631 19750 19869 19988 20107 20226 20343 20459 20576 20692 20806 20917 21028 " +
  "21139 21250 21359 21467 21576 21685 21792 21896 " +
  "22000 22104 22208 22309 22407 22505 22603 22701 22797 22892 22986 23080 23175 23268 23355 23443 " +
  "23531 23618 23706 23793 23879 23966 24047 24125 24203 24280 24356 24432 24507 24572 24638 24704 " +
  "24770",
);

export const TANKS: Tank[] = [
  makeTank("heteny-rhd10", "Hetény", "Hetény RHD10", "01304", HETENY_RHD10_01304), // PETROL Kft., 5/2026
  makeTank("varpalota-25-go", "Várpalota", "Várpalota 25 GO", "2/go", VARPALOTA_25_GO, "gazolaj"),
  makeTank("varpalota-50-go", "Várpalota", "Várpalota 50 GO", "3/0251509", VARPALOTA_50_GO, "gazolaj"),
  makeTank("varpalota-25-b", "Várpalota", "Várpalota 25 B", "1", VARPALOTA_25_B, "benzin"),
];

export const DEFAULT_TANK_ID = TANKS[0]!.id;

/** Telephelyek a TANKS sorrendjében (a Tartály fül ezekre van szétválasztva). */
export const SITES: string[] = [...new Set(TANKS.map((t) => t.site))];

export const tanksOfSite = (site: string): Tank[] => TANKS.filter((t) => t.site === site);

/** A tartály neve a telephely előtag nélkül (a telephely külön fülön látszik). */
export function tankShortName(tank: Tank): string {
  return tank.name.startsWith(tank.site) ? tank.name.slice(tank.site.length).trim() || tank.name : tank.name;
}

export function getTank(id: string | undefined): Tank {
  return TANKS.find((t) => t.id === id) ?? TANKS[0]!;
}

export type TankResult =
  | { ok: true; volume: number }
  | { ok: false; message: string };

/**
 * Térfogat (liter) a mérőcső tetejétől mért távolságból (cm).
 * A táblázat csak egész cm-ekhez ad értéket, ezért a közbülső értéket
 * lineárisan interpoláljuk (az útmutató 3. oszlopa szerinti mm-enkénti
 * térfogatváltozással egyenértékű).
 */
export function tankVolume(tank: Tank, cm: number): TankResult {
  if (!Number.isFinite(cm)) return { ok: false, message: "Érvénytelen" };
  if (cm < tank.minCm || cm > tank.maxCm) {
    return { ok: false, message: `Ennél a tartálynál ${tank.minCm}–${tank.maxCm} cm között érvényes a táblázat.` };
  }
  const lo = Math.floor(cm);
  const vLo = tank.table.get(lo);
  if (vLo === undefined) return { ok: false, message: "Érvénytelen" };
  const frac = Math.round((cm - lo) * 1000) / 1000;
  if (frac === 0) return { ok: true, volume: vLo };
  const vHi = tank.table.get(lo + 1);
  if (vHi === undefined) return { ok: false, message: "Érvénytelen" };
  return { ok: true, volume: Math.round(vLo - frac * (vLo - vHi)) };
}
