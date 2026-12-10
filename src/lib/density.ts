// ============================================================================
// density.ts – Sűrűség és térfogat átszámítása 15 °C-ra (MSZ 3259)
// ----------------------------------------------------------------------------
// Képletek: ρ15 = ρ + k · (t − 15),  V15 = ρ · V / ρ15
// ahol k a mért sűrűséghez tartozó helyesbítés 1 °C-onként (táblázatból).
// Részek: CORRECTION_TABLE (MSZ 3259 táblázat) · kerekítés · calculate.
// ============================================================================

// --- MSZ 3259 táblázat: [-tól, -ig, sűrűséghelyesbítés 1 °C-onként (k)] -----
export const CORRECTION_TABLE: [number, number, number][] = [
  [0.69, 0.6999, 0.00091],
  [0.7, 0.7099, 0.000897],
  [0.71, 0.7199, 0.000884],
  [0.72, 0.7299, 0.00087],
  [0.73, 0.7399, 0.000857],
  [0.74, 0.7499, 0.000844],
  [0.75, 0.7599, 0.000831],
  [0.76, 0.7699, 0.000818],
  [0.77, 0.7799, 0.000805],
  [0.78, 0.7899, 0.000792],
  [0.79, 0.7999, 0.000778],
  [0.8, 0.8099, 0.000765],
  [0.81, 0.8199, 0.000752],
  [0.82, 0.8299, 0.000738],
  [0.83, 0.8399, 0.000725],
  [0.84, 0.8499, 0.000712],
  [0.85, 0.8599, 0.000699],
  [0.86, 0.8699, 0.000686],
  [0.87, 0.8799, 0.000673],
  [0.88, 0.8899, 0.00066],
  [0.89, 0.8999, 0.000647],
  [0.9, 0.9099, 0.000633],
  [0.91, 0.9199, 0.00062],
  [0.92, 0.9299, 0.000607],
  [0.93, 0.9399, 0.000594],
  [0.94, 0.9499, 0.000581],
  [0.95, 0.9599, 0.000567],
  [0.96, 0.9699, 0.000554],
  [0.97, 0.9799, 0.000541],
  [0.98, 0.9899, 0.000528],
  [0.99, 1, 0.000515],
];

// --- Érvényes tartomány és kerekítés ------------------------------------------
const MIN = CORRECTION_TABLE[0]![0];
const MAX = CORRECTION_TABLE[CORRECTION_TABLE.length - 1]![1];

function round(value: number, digits: number) {
  const f = Math.pow(10, digits);
  return Math.round((value + Number.EPSILON) * f) / f;
}

// --- Számítás ------------------------------------------------------------------
export type Result =
  | { ok: true; density: number; volume: number }
  | { ok: false; message: string };

export function calculate(
  measuredDensity: number,
  measuredVolume: number,
  temperature: number,
): Result {
  if (measuredDensity < MIN || measuredDensity > MAX) {
    return { ok: false, message: "Helytelen adatbevitel !" };
  }

  const rounded = round(measuredDensity, 4);
  // MATCH(...;1) -> legnagyobb olyan sáv, aminek a kezdete <= érték
  let k = CORRECTION_TABLE[0]![2];
  for (const [from, , factor] of CORRECTION_TABLE) {
    if (rounded >= from) k = factor;
  }

  const corrected = measuredDensity + k * (temperature - 15);
  const correctedVolume = (measuredDensity * measuredVolume) / corrected;

  return {
    ok: true,
    density: round(corrected, 4),
    volume: round(correctedVolume, 0),
  };
}
