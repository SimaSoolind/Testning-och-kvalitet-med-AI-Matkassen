/**
 * Ett fel som API:et kan svara med. Koden är stabil och står i openapi.yaml,
 * statusen är HTTP-statusen som svaret får.
 */
export class Fel extends Error {
  constructor(
    public readonly kod: string,
    public readonly status: number,
  ) {
    super(kod);
    this.name = 'Fel';
  }
}
