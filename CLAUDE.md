# Matkassen

En tjänst där kunder beställer matkassar som levereras på tisdagar.
TypeScript på Node, inga beroenden vid körning.

## Kommandon

- `npm test` kör enhets- och integrationstester (vitest)
- `npm run test:e2e` kör e2e-testerna (Playwright, startar servern själv)
- `npm run typecheck` och `npm run lint`
- `npm start` startar servern på http://localhost:3000

## Här ligger sakerna

- `krav/user-stories.md` är kraven. `openapi.yaml` är API-kontraktet.
- `src/` är koden: `pris.ts`, `kunder.ts`, `leverans.ts`, `rabattkoder.ts`, `bestallningar.ts`, `app.ts`
- `tests/enhet`, `tests/integration`, `tests/e2e`

## Regler

- Belopp räknas i hela ören. 549 kr skrivs `54900`.
- Det som ligger utanför systemet (klocka, betaltjänst, aviseringstjänst) skickas in som beroenden. Anropa inte `new Date()` inne i affärslogiken.
- Felkoderna i `openapi.yaml` är en del av kontraktet. Ändra dem inte utan att kontraktet ändras först.
