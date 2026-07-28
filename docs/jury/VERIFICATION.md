# Verificare InfoEducație 2026 - secțiunea Web

Sursa oficială: [Criterii de jurizare - Secțiunea Web](https://data.infoeducatie.ro/manual/web.pdf).

Ținta acestui document este acoperirea verificabilă a tuturor celor 100 de puncte. Punctajul final nu poate fi garantat de cod: originalitatea, demonstrația și studiile de caz sunt evaluate de juriu.

## Matricea de acoperire

| Capitol | Puncte | Implementare și dovadă |
|---|---:|---|
| I. Inginerie web și programare | 25 | Next.js/React modular, TypeScript + Zod, algoritmi de punctare și adaptare, 61 migrări SQL, Git, CI, Vitest, Playwright, cache și indecși verificați. |
| II. Funcționalități și utilitate | 20 | 26 coduri de examen, 48 probe, patru competențe, Learn, clase, simulări, feedback, istoric, PWA și fallback offline. |
| III. Interacțiune + design | 20 | Design propriu responsive, patru limbi UI, zoom permis, skip link, focus vizibil, touch 44 px, reduced motion și audit WCAG AA în Chromium, Firefox și WebKit mobil. |
| IV. Originalitate | 15 | Motor hibrid determinist + AI, greșeli transformate în următoarea acțiune, graf lingvistic, conținut pe nivel și reutilizarea aceleiași dovezi în examene, Learn și clase. |
| V. Securitate | 10 | RLS pe toate cele 28 de tabele publice, validare Zod, cote AI fail-closed, CSP/HSTS, roluri explicite, rate limiting, audit log și teste automate de postură. |
| VII. Prezentare | 10 | Specificație tehnică, capturi reale, hartă de dovezi, cont demo, cazuri de utilizare, contribuție proprie delimitată și limite declarate. |

## Dovezi repetabile

```bash
npm run lint
npx tsc --noEmit
npm test
npm run i18n:check
npm run placement:check
npm run theory:check
npm run build
npm run test:e2e
```

Playwright verifică pagina publică în trei motoare, accesibilitatea WCAG 2 A/AA, tastatura, touch target de minimum 44 px, zoom-ul, overflow-ul, CSP-ul și erorile runtime. Testul autentificat rulează când sunt setate `E2E_TEST_EMAIL` și `E2E_TEST_PASSWORD`.

## Contribuție proprie și limite

- Contribuție proprie: modelarea probelor, schemele/migrările, algoritmii de punctare și adaptare, UI-ul, fluxurile elev-profesor, integrarea providerilor, testele și documentația.
- Tehnologii externe: Next.js, React, Tailwind, Supabase, OpenRouter, Azure și Vercel oferă runtime, infrastructură sau modele. Funcțiile lor implicite nu sunt revendicate ca muncă proprie.
- Nu se fabrică studii de utilizatori. Pentru juriu rămân recomandate un pilot real cu elevi, un traseu de demonstrație repetat și activarea protecției Supabase pentru parole compromise.
- Alertele `npm audit` rămase provin din dependențe tranzitive fără remediere compatibilă. PostCSS și Sharp sunt încapsulate în Next.js, iar `brace-expansion` este folosit de instrumente CLI/build; nu se aplică `--force`, deoarece ar instala versiuni incompatibile.
