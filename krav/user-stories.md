# Krav för Matkassen

Matkassen är en tjänst där kunder beställer matkassar som levereras hem på tisdagar.
Kraven nedan är skrivna som user stories med acceptanskriterier.

Alla belopp är i svenska kronor och räknas i hela ören. Priserna är inklusive 12 % moms.

---

## US-1 Lägga en beställning

Som kund vill jag beställa en till tre matkassar till en leveransvecka,
så att jag får maten hemlevererad på tisdagen den veckan.

**Acceptanskriterier**

1. **Givet** en registrerad kund, **när** kunden beställer 1, 2 eller 3 kassar till en vecka som går att beställa till, **så** skapas en betald beställning och kunden får ett meddelande med leveransdagen.
2. **Givet** en beställning på färre än 1 eller fler än 3 kassar, **när** den skickas in, **så** avvisas den med felet `OGILTIGT_ANTAL`.
3. **Givet** att bryttiden för leveransveckan har passerat, **när** kunden beställer, **så** avvisas beställningen med felet `BRYTTID_PASSERAD`. Bryttiden är söndag kl. 23.59 veckan före leveransveckan.
4. **Givet** att betaltjänsten inte svarar, **när** kunden beställer, **så** skapas ingen beställning och kunden får felet `BETALTJANST_SVARAR_INTE`.
5. **Givet** en kund som inte finns, **när** en beställning skickas in för den kunden, **så** avvisas den med felet `KUND_SAKNAS`.

---

## US-2 Pris, rabatt och frakt

Som kund vill jag se vad min beställning kostar innan jag betalar,
så att jag vet vad som dras från mitt konto.

**Priser**

| Kasse                       | Pris   |
| --------------------------- | ------ |
| Snabbkassen (2 portioner)   | 400 kr |
| Vegokassen (4 portioner)    | 549 kr |
| Familjekassen (4 portioner) | 699 kr |

**Acceptanskriterier**

1. **Givet** en beställning, **när** den summeras, **så** är delsumman kassens pris gånger antalet.
2. **Givet** en giltig rabattkod, **när** beställningen summeras, **så** dras kodens procentsats från delsumman. Rabatten räknas före frakt. En beställning kan ha högst en rabattkod.
3. **Givet** koden `VALKOMMEN20`, **när** kunden redan har en tidigare betald beställning, **så** avvisas koden med felet `RABATTKOD_BARA_FORSTA`.
4. **Givet** en kod vars sista giltiga dag har passerat, **när** den används, **så** avvisas den med felet `RABATTKOD_UTGANGEN`. `HOST10` gäller till och med 31 december 2026 och `SOMMAR15` till och med 31 augusti 2026.
5. **Givet** en summa efter rabatt på 800 kr eller mer, **när** frakten räknas, **så** är frakten 0 kr. I annat fall är frakten 59 kr.
6. **Givet** en betald beställning, **när** kvittot visas, **så** innehåller det delsumma, rabatt, frakt, att betala och hur stor del av beloppet att betala som är moms.
7. Belopp som inte blir hela ören avrundas till närmaste öre.

---

## US-3 Registrera kund

Som ny kund vill jag registrera mig med namn, e-postadress och postnummer,
så att Matkassen vet vem jag är och vart kassen ska.

**Acceptanskriterier**

1. **Givet** namn, en giltig e-postadress och ett giltigt postnummer i leveransområdet, **när** kunden registrerar sig, **så** skapas kunden och får ett kundnummer.
2. **Givet** att namn saknas, e-postadressen är ogiltig eller postnumret är ogiltigt, **när** kunden registrerar sig, **så** avvisas registreringen med `NAMN_SAKNAS`, `OGILTIG_EPOST` respektive `OGILTIGT_POSTNUMMER`.
3. **Givet** ett postnummer som inte börjar på 10 till 19, **när** kunden registrerar sig, **så** avvisas registreringen med `UTANFOR_LEVERANSOMRADE`.
4. **Givet** en e-postadress som redan hör till en kund, **när** någon registrerar sig med den, **så** avvisas registreringen med `EPOST_FINNS`.
5. Kunden kan ange allergier. Uppgiften används bara för att packa rätt kasse.
6. **Givet** en registrerad kund, **när** kassens etikett skrivs ut, **så** visar den förnamnets initial, efternamnet med stora bokstäver och postnumret, till exempel `A. SVENSSON, 11455`.

---

## US-4 Avboka en beställning

Som kund vill jag kunna avboka en beställning fram till bryttiden,
så att jag inte betalar för en kasse jag inte kan ta emot.

**Acceptanskriterier**

1. **Givet** en betald beställning och att bryttiden inte har passerat, **när** kunden avbokar, **så** får beställningen status `AVBOKAD`, beloppet återbetalas och kunden får ett meddelande.
2. **Givet** att bryttiden har passerat, **när** kunden avbokar, **så** avvisas avbokningen med felet `BRYTTID_PASSERAD`.
3. **Givet** en beställning som redan är avbokad, **när** kunden avbokar igen, **så** görs ingen ny återbetalning.
