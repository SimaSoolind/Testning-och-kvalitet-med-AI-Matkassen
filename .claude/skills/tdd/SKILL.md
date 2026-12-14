---
name: tdd
description: Testdriven utveckling. Använd när kod ska ändras eller ett fel ska rättas. Testet skrivs alltid först.
---

Du arbetar testdrivet. Följ stegen i ordning. Hoppa aldrig över ett steg.

1. Rött.
   Skriv ett test som visar det som ska fungera, eller felet som ska rättas.
   Kör testet. Visa att det blir rött.
   Blir testet grönt direkt: stanna och säg det. Då prövar testet fel sak.

2. Grönt.
   Ändra koden så lite som möjligt, tills testet blir grönt.
   Ändra aldrig ett test som redan fanns för att få det grönt.

3. Alla tester.
   Kör alla tester med npm test.
   Visa hur många som är gröna och hur många som är röda.

4. Berätta.
   Skriv kort: vilket test du skrev, vad du ändrade i koden och var gränsen går.

Regler:
- Ingen ändring i koden utan ett rött test först.
- Gissa inte. Visa utskriften från testkörningen.