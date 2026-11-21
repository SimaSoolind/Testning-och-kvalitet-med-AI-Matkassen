export type Loggrad = {
  ts: string;
  tjanst: string;
  niva: 'info' | 'varning' | 'fel';
  korrelationsId: string;
  handelse: string;
  [falt: string]: unknown;
};

export type Logg = (rad: Loggrad) => void;

/** Skriver en rad JSON per händelse, så att loggen går att söka och sortera. */
export const loggTillKonsol: Logg = (rad) => {
  console.log(JSON.stringify(rad));
};

export const tystLogg: Logg = () => {};

let lopnummer = 0;

export function nyttKorrelationsId(): string {
  lopnummer += 1;
  return `req-${Date.now().toString(36)}${lopnummer.toString(36)}`;
}
