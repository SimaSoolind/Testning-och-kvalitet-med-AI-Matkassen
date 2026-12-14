import { Fel } from './fel';

// En leveransvecka skrivs som ISO-vecka, till exempel "2026-W46".
// Kassarna levereras på tisdagen i leveransveckan.

const VECKOFORMAT = /^(\d{4})-W(\d{2})$/;

/** Måndagen i en ISO-vecka. */
export function mandagIVecka(vecka: string): Date {
  const traff = VECKOFORMAT.exec(vecka);
  if (!traff) throw new Fel('OGILTIG_VECKA', 400);
  const ar = Number(traff[1]);
  const nummer = Number(traff[2]);
  if (nummer < 1 || nummer > 53) throw new Fel('OGILTIG_VECKA', 400);

  // 4 januari ligger alltid i vecka 1.
  const fjardeJanuari = new Date(Date.UTC(ar, 0, 4));
  const veckodag = fjardeJanuari.getUTCDay() || 7;
  const mandag = new Date(fjardeJanuari);
  mandag.setUTCDate(fjardeJanuari.getUTCDate() - (veckodag - 1) + (nummer - 1) * 7);
  return mandag;
}

/** ISO-veckan som ett datum ligger i. */
export function isoVecka(datum: Date): string {
  const dag = new Date(Date.UTC(datum.getUTCFullYear(), datum.getUTCMonth(), datum.getUTCDate()));
  const veckodag = dag.getUTCDay() || 7;
  // Torsdagen i samma vecka avgör vilket år veckan hör till.
  dag.setUTCDate(dag.getUTCDate() + 4 - veckodag);
  const forstaJanuari = new Date(Date.UTC(dag.getUTCFullYear(), 0, 1));
  const nummer = Math.ceil(((dag.getTime() - forstaJanuari.getTime()) / 86400000 + 1) / 7);
  return `${dag.getUTCFullYear()}-W${String(nummer).padStart(2, '0')}`;
}

// Bryttiden räknas i svensk tid, eftersom plocklistan skapas i svensk tid.
const SVENSK_TIDSZON = 'Europe/Stockholm';

/**
 * Hur många timmar svensk tid ligger före UTC vid ett visst ögonblick.
 * Svaret är 1 på vintern och 2 på sommaren.
 */
function svenskaTimmarForeUtc(ogonblick: Date): number {
  const timmeFormat = new Intl.DateTimeFormat('sv-SE', {
    timeZone: SVENSK_TIDSZON,
    hour: 'numeric',
    hourCycle: 'h23',
  });
  // Vid midnatt UTC visar en svensk klocka 01 eller 02
  return Number(timmeFormat.format(ogonblick));
}

/**
 * Bryttiden för en leveransvecka: sista stund att beställa eller avboka.
 * Efter bryttiden skapas plocklistan och köket börjar packa.
 * Bryttiden är måndag 00:00 svensk tid, så söndag 23:59:59 är sista sekunden.
 */
export function bryttid(vecka: string): Date {
  // Måndag 00:00 UTC i leveransveckan
  const mandagUtc = mandagIVecka(vecka);
  // Svensk midnatt kommer 1 eller 2 timmar före midnatt UTC
  const timmar = svenskaTimmarForeUtc(mandagUtc);
  return new Date(mandagUtc.getTime() - timmar * 60 * 60 * 1000);
}

export function arForeBryttid(nu: Date, vecka: string): boolean {
  return nu.getTime() < bryttid(vecka).getTime();
}

/** De närmaste leveransveckorna som fortfarande går att beställa till. */
export function kommandeVeckor(nu: Date, antal = 3): string[] {
  const veckor: string[] = [];
  const dag = new Date(nu);
  while (veckor.length < antal) {
    const vecka = isoVecka(dag);
    if (arForeBryttid(nu, vecka) && !veckor.includes(vecka)) {
      veckor.push(vecka);
    }
    dag.setUTCDate(dag.getUTCDate() + 7);
  }
  return veckor;
}
