import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { skapaApp, type Beroenden } from '../../src/app';

export type Testserver = {
  /** Skickar ett anrop till API:et och ger tillbaka status och svar. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- svaret är JSON vars form testet själv kontrollerar
  anropa(metod: string, sokvag: string, data?: unknown): Promise<{ status: number; svar: any }>;
  stang(): Promise<void>;
};

/** Startar API:et på en ledig port, med de beroenden testet vill byta ut. */
export async function startaTestserver(beroenden: Beroenden = {}): Promise<Testserver> {
  const server: Server = createServer(skapaApp(beroenden));
  await new Promise<void>((klar) => server.listen(0, klar));
  const { port } = server.address() as AddressInfo;

  return {
    async anropa(metod, sokvag, data) {
      const svar = await fetch(`http://localhost:${port}${sokvag}`, {
        method: metod,
        headers: data ? { 'content-type': 'application/json' } : {},
        body: data ? JSON.stringify(data) : undefined,
      });
      return { status: svar.status, svar: await svar.json() };
    },
    stang: () => new Promise<void>((klar) => server.close(() => klar())),
  };
}
