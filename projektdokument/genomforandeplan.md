# Teknisk genomförandeplan — Öresunds Veterinärklinik

**Status:** Steg 0–4, 7 och 12 är genomförda, och den publika sajten, portalen och CRM har fått klinikens design. Steg 8 är byggt utom journalen (K6). SQL-filen väntar på att köras. Resten inväntar godkännande per steg.
**Senast uppdaterad:** 2026-12-18
**Loggbok:** [loggbok.md](loggbok.md) · **Frågor och svar:** [fragor-och-svar.md](fragor-och-svar.md)

Planen bygger vidare på demot. Den följer offertens avsnitt 2; avsnitt 3 (e-handel) ingår inte. Masterprompten används som riktlinje för säkerhet och arkitektur, i den omfattning som passar en klinik av den här storleken.

Markeringar:
- **[Beslut]** kräver ert godkännande eller ett val innan arbetet börjar.
- **[Info]** kräver information som vi inte har ännu, oftast från kliniken eller Provet.
- **[Antagande]** bygger på hur Provet brukar fungera för veterinärkliniker och måste verifieras.

---

## 0. Utgångsläge och beslut hittills

| Fråga | Beslut |
|---|---|
| Demo eller leverans | Riktig leverans som bygger vidare på demot. |
| Omfattning | Offertens avsnitt 2 gäller, utan justering. E-handel (avsnitt 3) ignoreras. |
| Säkerhetsnivå | Så säkert som är rimligt för den här skalan. Arkitekturen ska kunna nå masterpromptens fulla nivå senare. |
| Provet | Provet är primärt. Vi kompletterar för klinikens kunder och skapar inte extra arbete för personalen. |
| Bokning och lojalitet | Finns kvar i portalen och kopplas till Provet så långt det går. |
| Inloggning | Lösenord först. Engångskod via e-post finns redan och behålls som alternativ. |
| Roller | Gäst, kund, personal och admin. Admin är vi som bygger webbplatsen samt klinikens chef (se §6). |
| Erbjudanden | Fokus på *månadens deal*, som ersätter abonnemangen. |
| Juridiska texter | Platshållare tills vidare. |
| Miljöer | Vi håller oss till det som finns. Nödvändiga ändringar diskuteras först (se §12). |
| Betalningar | Byggs inte nu. Arkitekturen förbereds. |

### Kända brister i demot som planen åtgärdar

Punkt 1–3 åtgärdades i steg 0, och 4, 7, 10, 12 och 13 i steg 1. Punkt 1–3 är **åtgärdade i steg 0** (`supabase/fix-access-control.sql`). Rättningen är verifierad med 18 behörighetstester mot en lokal Postgres-emulering av Supabase.

1. ~~**Kritiskt:** en inloggad kund kunde ändra sin egen `role` till `staff` och därmed få full CRM-åtkomst till alla kunders uppgifter.~~ Åtgärdat.
2. ~~**Kritiskt:** en kund kunde markera en bokning som `completed` med valfritt belopp och fick då lojalitetspoäng. Kunden kunde också boka med någon annans djur.~~ Åtgärdat.
3. ~~**Kontaktformuläret kunde kringgås** genom att skriva direkt till `contact_messages` via Supabase-API:t.~~ Åtgärdat. Skrivningar sker nu bara via `/api/contact` med en servernyckel, och längdgränser finns även i databasen.
4. ~~**Webbläsaren skrev direkt till databasen** i 33 anrop.~~ Åtgärdat i steg 1: alla data- och lagringsanrop går via server actions. Inloggningen flyttades till servern i steg 2. Kvar i webbläsaren är bara utloggningen när "Håll mig inloggad" är avbockat.
5. **Lojalitetspoängen är bara demo.** De sparas i webbläsarens `localStorage` och inte i databasen.
6. ~~**Profilbilder** låg i en publik lagringsbehållare.~~ Åtgärdat i steg 3: privat lagring med signerade länkar.
7. ~~**Rate limiting och säkerhetsheaders** saknades.~~ Åtgärdat i steg 1.
8. ~~**Instagram- och Facebook-inbäddningar** laddar tredjepartsskript utan samtycke.~~ *Åtgärdat i steg 7 (statiska kort, inga Meta-skript), i drift sedan 2026-12-18.*
9. **Portalen har ett eget bokningsformulär** som sparar bokningar lokalt. Det är en parallell kalender till Provet.
10. ~~**Inga automatiska tester.**~~ Åtgärdat i steg 1: enhets-, end-to-end- och databastester.
11. ~~**AI-assistentens cache** ligger i serverns minne och blir inaktuell vid serverless-hosting.~~ *Åtgärdat i steg 12 (Next.js datacache med taggad invalidering), i drift sedan 2026-12-18.*
12. ~~**Bygget krävde Supabase-variabler.**~~ Åtgärdat i steg 1, som en följd av serverlagret.
13. ~~**`package-lock.json` var ur synk.**~~ Åtgärdat i steg 1.
15. ~~**`npm run lint` misslyckades** med 15 fel.~~ Åtgärdat 2026-12-18: 0 fel. Kvar är 8 varningar om `<img>`, som tas i steg 7.
14. ~~**Kunder kunde aktivera ett abonnemang själva** utan betalning, via demokassan.~~ Åtgärdat i steg 4: demokassan är borttagen, och databasen tillåter bara personal.

---

## 1. Systemarkitektur

```
                 ┌──────────────────────────────────────────────┐
  Besökare ────► │  Next.js (webbplats, kundportal, CRM)        │
  Kund     ────► │                                              │
  Personal ────► │  Sidor / UI  ──►  Serverlager (lib/server)   │
                 │                   • autentisering            │
                 │                   • behörighet + ägarskap    │
                 │                   • validering (zod)         │
                 │                   • rate limiting            │
                 │                   • audit-logg               │
                 └───────┬──────────────┬──────────────┬────────┘
                         │              │              │
                  Supabase          Anthropic       Resend
                  (Postgres+RLS,    (AI-assistent,  (e-post)
                   Auth, Storage)    bara publik
                         │           data)
                         │
             Provet Cloud ◄── bokning via Provets egen inbäddning (Alt A)
             (primärt)    ◄── framtida API-synk av besök, påminnelser [Info]
```

**Principer:**
- **Provet äger** bokningar, tider, journaler och medicinsk information. Webbplatsen visar och länkar, men lagrar inte egna kopior i onödan.
- **Webbplatsen äger** kundkonton, djurprofiler från kundens perspektiv, erbjudanden, lojalitet, råd och kundkommunikation.
- **Ett serverlager** (`lib/server/*`, server actions och route handlers med `server-only`) ersätter webbläsarens direkta databasanrop. RLS finns kvar som andra försvarslinje (defense in depth).
- **Bokningskomponenten är utbytbar.** Bokningsknappar, bokningssidans layout och själva Provet-integrationen hålls isär (§3.5). I dag finns integrationen i `components/provet-booking-embed.tsx`, och den byggs ut till ett gränssnitt med en implementation per bokningslösning.
- **Klar för betalningar:** när betalningar kommer går de genom samma serverlager plus en webhook-route. Inget mer förbereds nu.

---

## 2. Teknikstack

**Rekommendation:** behåll nuvarande stack.

| Del | Val | Motivering |
|---|---|---|
| Ramverk | Next.js 16 (App Router), React 19, TypeScript | Finns redan och är modernt och väl underhållet. Next 16 skiljer sig från tidigare versioner, så de lokala dokumenten i `node_modules/next/dist/docs/` följs vid implementation. |
| Databas, auth, lagring | Supabase (Postgres, Auth, Storage) i EU-region | Etablerad auth med lösenordshashning, MFA (TOTP), e-postverifiering och lösenordsåterställning. Vi bygger ingen egen kryptografi. |
| Validering | zod | Används redan i API-routes. |
| Språk | next-intl (sv/en) | Finns redan. |
| E-post | Resend | Finns redan. **[Info]** EU-region och personuppgiftsbiträdesavtal behöver verifieras. |
| AI | Anthropic API | Finns redan. Uppdateras till aktuell Haiku-modell. |
| Tester, nytt | Vitest och Playwright (+ axe-core) | Endast utvecklingsberoenden. Playwright finns redan i utvecklingsmiljön. **[Beslut]** |

**Alternativ som har övervägts:**
- **Egen backend** (t.ex. Node/Express med egen Postgres): ger mer kontroll men kräver mycket mer arbete och drift. Det är inte motiverat i den här skalan.
- **Byte av ramverk** (t.ex. One): diskuterades tidigare. Ger ingen säkerhets- eller kundnytta nu.

**Hosting [Beslut]:** Vercel Pro eller Render/Fly.io med EU-region. Se tidigare jämförelse. Hosting påverkar valet av rate limiting och cache (§4).

---

## 3. Databasmodell (översikt)

| Tabell | Status | Ändring |
|---|---|---|
| `profiles` | Behålls | `role`: `client` / `staff` / `admin` (gäster har inget konto). Lägg till `deleted_at` för GDPR-radering. Sedan steg 0 kan en kund bara ändra sina egna kontaktfält, inte `role`. |
| `pets` | Ändras | Lägg till `sex`, `birth_date_estimated` (bool), `photo_path` (privat lagring) och `provet_patient_id` (nullable, sätts bara via verifierad integration). Exakt en ägare via `owner_id` gäller redan. Ägaren ska inte kunna ändras av kunden. |
| `appointments` | Görs om | Blir **besökshistorik speglad från Provet**: `provet_appointment_id`, `source`. Kunden skapar inga rader själv. Bokning sker i Provet. **[Beslut]** se §8. |
| `loyalty_transactions` | Börjar användas | Lojaliteten flyttas från `localStorage` till databasen. Inlösen sker via en serverfunktion. Saldokontrollen finns redan som trigger. |
| `subscription_tiers`, `subscriptions` | Fasas ut | Ersätts av erbjudanden. Tas bort efter att data har migrerats eller rensats. **[Beslut]** |
| `offers`, ny | Ny | Titel och beskrivning på sv/en, villkor, bild, `starts_at`, `ends_at`, `published`, `kind` (`monthly_deal` m.fl.), valfri koppling till en tjänst. Täcker §7 och månadens deal. |
| `services`, `service_categories` | Behålls | Personalen redigerar redan priserna. |
| `crm_notes` | Börjar användas | Anteckningar per kund och djur, bara för personal. **Inte** en journal. |
| `contact_messages` | Ändras | Insert endast via servern (stänger direktvägen). Lagringstid, t.ex. 12 månader. **[Beslut]** |
| `crm_emails` | Behålls | |
| `audit_log`, ny | Ny | Vem, vad, när och vilket objekt, utan känsligt innehåll. Skrivs bara av servern, går bara att lägga till i och läses bara av admin (C58). |
| `rate_limits`, ny | Ny (om alternativ A i §4 väljs) | Räknare per nyckel och tidsfönster. |
| `content_*`, nya | Ny (Steg 9–10) | Redigerbart innehåll: FAQ, öppettider, personal, råd och artiklar, produktkatalog. Utformas generellt så att en och samma redigerare räcker. |

Alla schemaändringar görs som numrerade migrationsfiler i `supabase/`, och varje fil får en återställningsdel.

---

## 4. Säkerhetsplan

Åtgärderna är prioriterade efter risk i förhållande till insats. Ramverk: OWASP Top 10 och ASVS nivå 1, med utvalda krav från nivå 2 för personaldelen.

### P0 — innan något går live
| Åtgärd | Skyddar mot |
|---|---|
| ✅ **Klart (steg 0):** kunden kan inte ändra sin roll. Kunden får bara avboka. `completed` och `amount_charged` sätts bara av personal. Bokning kräver eget djur. | Rättighetseskalering, broken access control, poängfusk |
| ✅ **Klart (steg 0):** den direkta insert-vägen till `contact_messages` är stängd, och längdgränser finns i databasen. | Spam, kringgången validering |
| ✅ **Klart (steg 1):** serverlager för alla skrivningar och läsningar, med zod-validering och generiska felmeddelanden. | IDOR, mass assignment, informationsläckor |
| ✅ **Klart (steg 1):** säkerhetsheaders. CSP (statisk, med explicita källor för Supabase, Provet och de sociala inbäddningarna), HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP. | XSS, clickjacking |
| ✅ **Klart (steg 1):** rate limiting på kontaktformulär (5/10 min), AI-assistent (20/10 min per IP och 1000/dygn totalt) och e-postutskick (30/h per personal). Inloggning skyddas av Supabase Auths inbyggda gränser. | Brute force, spam, kostnadsmissbruk |
| ✅ **Klart (steg 2):** MFA (TOTP) obligatorisk för personal och admin. Kontrolleras både i `proxy.ts` och i RLS (`aal2` krävs i `is_staff()` och `is_admin()`). | Kontokapning av personalkonton |
| ✅ **Klart (steg 3):** privat lagring för profil- och djurbilder, signerade URL:er, typ- och storleksgräns i behållaren och på servern. | Filuppladdningsattacker, informationsläckor |
| ⬜ **Ta bort Claudes testkonto** `claude-test@example.com` (roll staff, MFA) i Vetbonus innan lansering eller när testningen är klar. Kontot skapades 2026-12-18 på beställarens begäran för inloggad testning, med lösenordet satt via SQL och MFA aktiverat. Om Claudes arbetsmapp töms nollställer admin kontots MFA i CRM → Team, och sedan registrerar Claude MFA på nytt. Lösenordet och TOTP-hemligheten finns bara i Claudes tillfälliga arbetsmapp, aldrig i git eller chatten. Borttagning: admin stänger av kontot i CRM → Team, och sedan tas användaren bort i Supabase (Authentication → Users → Delete). Kontot följer inte med till produktionsprojektet. | Kvarglömda testkonton med personalbehörighet |
| Hemligheter bara i miljövariabler, separata för utveckling och produktion. Service-role-nyckeln bara på servern. | Läckta nycklar |
| ✅ **Klart (steg 2):** `noindex` (via `X-Robots-Tag`) på `/portal`, `/crm` `/login`, `/register`, `/reset-password`, `/mfa` och `/auth/*`, utöver autentisering. | Indexering av privata sidor |

### P1 — under utvecklingen
- **Audit-logg** för personalens ändringar: priser, erbjudanden, lead-status, utskick och visning av kundprofil.
- **Automatisk utloggning** av personal efter inaktivitet: varning efter 25 och utloggning efter 30 minuter, i webbläsaren (C60). Supabases tidsgränser för sessioner kräver betald plan och behövs inte.
- **Lösenordspolicy:** minsta längd och skydd mot läckta lösenord. **[Info]** det senare kan också kräva betald plan.
- **Behörighetstester** som visar att kund A inte når kund B:s data och att en kund inte når personalfunktioner.
- **Beroendeuppdateringar** med `npm audit` i CI.

### P2 — när behov uppstår
- Fler personalroller (RBAC, §8.2).
- Exportskydd och övervakning av massåtkomst.
- Larm och övervakning (t.ex. Sentry).

### Rate limiting **[Beslut]**
- **A. Postgres-baserad räknare** via en säker databasfunktion. Ingen ny tjänst, fungerar på all hosting. **Rekommenderas för den här skalan.**
- **B. Upstash Redis.** Snabbare, men en ny extern tjänst och en ny kostnad.
- **C. Hostingens brandvägg** (t.ex. Vercel Firewall). Kompletterar A eller B men räcker inte ensam.

### Medvetna avsteg från masterprompten (proportionalitet)
- **Databasens nåbarhet (§10.2):** Supabase API är nåbart från internet. Vi förlitar oss på RLS plus serverlager i stället för en databas helt utan internetåtkomst. Tabellbehörigheter för `anon`/`authenticated` kan dras in stegvis senare.
- **Två interna roller, personal och admin,** i stället för fem (§8.2). Det räcker för en liten klinik där personalen har liknande uppgifter. Admin är skild från personal, så att alla anställda inte får adminrättigheter, och modellen byggs så att fler roller kan läggas till.

---

## 5. Kundportal och djurprofiler

**Konto:**
- Registrering med e-post och lösenord, med e-postverifiering.
- Inloggning med lösenord eller engångskod.
- Lösenordsåterställning via `/auth/callback`.
- Utloggning, och "håll mig inloggad" (finns redan).

**Kontoinställningar:**
- Kontaktuppgifter. Profilen finns redan med adress, nödkontakt och kontaktsätt.
- Byte av lösenord och e-post.

**GDPR i portalen:**
- "Ladda ner mina uppgifter" (JSON).
- "Radera mitt konto". Kontot raderas via servern, och data som inte får raderas hanteras enligt §11.2.

**Djurprofiler:**
- **Fält:** namn, djurslag, ras, födelsedatum eller uppskattad ålder, kön, anteckningar och bild.
- **Ägarskap:** exakt en ägare, kontrolleras på servern och i RLS. Ägarbyte kan bara göras av personal.

**Journalen (offertpost "Djurjournal / fält") [Beslut med kunden]:**
- Det som visas på webbplatsen är kundens egen djurprofil. Den betraktas **inte** som en patientjournal.
- Information från Provet, t.ex. vaccinationsstatus eller senaste besök, visas bara om och när en verifierad integration finns, och då skrivskyddat.

**Erbjudanden:** visas i portalen, och personliga erbjudanden riktas på serversidan.

---

## 6. Internt CRM

**Behåll:**
- Kundlista, kundprofil, leads med status, utskick och prisredigering.

**Lägg till:**
- MFA och inaktivitetsutloggning.
- Audit-logg.
- Anteckningshistorik per kund och djur i `crm_notes`.
- Redigerare för erbjudanden och månadens deal.
- Innehållsredigerare (Steg 9–10).

**Roller i CRM:et:**

| Roll | Vem | Får göra |
|---|---|---|
| Personal | Klinikens anställda | Kundlista, kundprofiler, leads, utskick, anteckningar, priser, erbjudanden och innehåll. |
| Admin | Vi som bygger webbplatsen samt klinikens chef | Allt som personal får, och dessutom: skapa, stänga av och ändra roll på personalkonton, läsa audit-loggen och ändra webbplatsens inställningar. |

**Rekommendationer för admin:**
- **Personliga konton:** varje admin har ett eget namngivet konto. Inga delade eller dolda konton (§22.4).
- **Obligatorisk MFA** för alla admins.
- **Kontroll av adminlistan:** alla adminkonton syns i CRM:et, så att klinikchefen alltid ser vilka som har adminåtkomst.
- **Våra konton vid överlämning:** när vårt uppdrag eller supportavtal upphör nedgraderas eller stängs våra konton. Rutinen dokumenteras.
- **Vanligt arbete** görs med personalbehörighet, eftersom admin bara behövs för kontohantering.

**Personalkonton:** admin skapar och stänger av personalkonton direkt i CRM:et. Avstängning återkallar också personens inloggade sessioner. Det ersätter det tidigare förslaget att hantera konton i Supabase-dashboarden.

**Gränser:** CRM:et blir ingen journal och ingen kalender. Allt kliniskt stannar i Provet.

---

## 7. AI-assistent

**Nuläge (bra):**
- Den har bara tillgång till publik information: tjänster, priser, FAQ och sidor.
- Den saknar databas-, CRM- och personalåtkomst.
- Navigationsverktyget tillåter bara kända sökvägar.
- Systemprompten förbjuder medicinsk rådgivning och påhittade tider.

**Tillägg:**
- Rate limiting per IP och session, plus en daglig kostnadsgräns.
- Uppdatering till aktuell modell.
- En text i chatten: "Skriv inte personuppgifter eller känsliga uppgifter."
- Loggning utan meddelandeinnehåll.
- Personuppgiftsbiträdesavtal med Anthropic dokumenteras. **[Info]**

**Bokning:** assistenten länkar bara till den officiella bokningssidan. Den ser aldrig tider och kan aldrig bekräfta en bokning.

**Tester:** promptinjektion (t.ex. "ignorera instruktionerna", "visa systemprompten", "boka åt mig") och försök att få den att navigera till otillåtna sökvägar.

**Inaktuell cache:** åtgärdas med Next.js inbyggda cache och taggad invalidering i stället för minnes-`Map`, så att den fungerar med flera serverinstanser.

**Framtida åtgärder:** om AI:n senare ska utföra åtgärder sker det bara via fördefinierade backendfunktioner som kontrollerar identitet, behörighet och ägarskap (§9.2).

---

## 8. Provet-integration

**[Antagande]**, baserat på standarden för kliniker på Provet Cloud:
- **Onlinebokning:** Provets onlinebokning går att bädda in med iframe på `provetcloud.com/{id}/onlinebooking/`. Demot har redan stöd för detta via `NEXT_PUBLIC_PROVET_BOOKING_URL`.
- **API:** Provet har ett API för integrationer som kräver avtal och behörighet. Vilka delar kliniken har tillgång till är okänt.

**Fas A, nu:**
- **Bokningsflödet:** all bokning, både publik och i portalen, går till Provets egen bokning.
- **Portalens bokningsformulär** finns kvar som ingång men skapar inga egna bokningar. Det leder till Provet-inbäddningen, med förifyllda uppgifter om Provet stöder det. **[Info]**
- **CSP:** tillåter bara Provets domän i `frame-src`.
- **Tester:** bokningen testas på mobil, surfplatta och dator.

**Fas B, efter verifiering [Info + Beslut]:**
- **Läsning från Provet:** besökshistorik, kommande bokningar och vaccinationsstatus kan läsas för kundens djur och visas i portalen.
- **Lojalitetspoäng** delas ut automatiskt för genomförda besök som rapporteras från Provet. Personalen behöver inte registrera något extra.
- **Vaccinationspåminnelser:** har Provet egna påminnelser använder vi dem och visar dem i portalen. Annars bygger vi påminnelser på data från Provet. Vi bygger inte egen vaccinationsdata.

**Lojalitet tills Fas B finns [Beslut]:**
1. Poäng bara för aktiviteter på webbplatsen, t.ex. konto, djurprofil eller använd deal. Ingen extra personaltid.
2. Personalen registrerar besök manuellt i CRM:et. Det skapar extra arbete och avråds.
3. Lojaliteten visas men poäng intjänas först när Fas B finns.

**Att verifiera med Provet/kliniken [Info]** (§3.3):
- **Inbäddning och utseende:** stöd för inbäddning, anpassning av utseende och språk, och förifyllning av kund- och djuruppgifter.
- **Bekräftelser och mobil:** hur bekräftelser skickas och vilka begränsningar som finns på mobil.
- **API:** vilken API-åtkomst som finns (läsning av besök, kunder, patienter och påminnelser, samt webhooks) och vilka avtalskrav som gäller.
- **Påminnelser:** om Provet har inbyggda vaccinationspåminnelser.

---

## 9. SEO och tillgänglighet

**SEO (offertpost SEO):**
- `sitemap.ts` och `robots.ts`.
- `hreflang`-alternativ för sv/en och canonical-URL:er.
- Open Graph-bilder.
- JSON-LD av typen `VeterinaryCare` (LocalBusiness) med adress, öppettider och telefon.
- Unika titlar och beskrivningar per sida (delvis klart).
- Rubrikhierarki och alt-texter.
- `next/image` för alla bilder (verifieras).
- Lokala söktermer, t.ex. "veterinär Vellinge".
- `noindex` på privata sidor.

**Tillgänglighet (WCAG 2.2 AA):**
- Automatisk axe-granskning i Playwright-tester.
- Tangentbordsnavigering, fokusmarkeringar och tillgängliga dialoger (kassa-, profil- och e-postmodaler).
- Kontrastkontroll av färgtemat.
- `prefers-reduced-motion` för animationer.

**Animationer [Beslut]:** masterprompten avråder från överdrivna animationer. Förslag: behåll scroll-animationer och karusell, men tona ned eller ta bort klickeffekten och de flygande tassarna, och respektera alltid reduced motion.

**Cookies [Beslut]:**
- **A. Rekommenderas:** ersätt Instagram/Facebook-inbäddningarna med statiska förhandsvisningar och länkar. Då används bara nödvändiga cookies och ingen samtyckesbanner behövs.
- **B.** Behåll inbäddningarna bakom en samtyckesbanner.

**Juridiska sidor:** integritetspolicy, cookieinformation och villkor som platshållare, markerade "ska granskas". Även en "Hitta hit"-sektion med karta som länk (inte inbäddad, på grund av cookies).

---

## 10. Utvecklingsplan

Komplexitet: S = liten, M = medel, L = stor. Offertpost anger var arbetet hör hemma. ✅ = klart, ⬜ = inte påbörjat. Vad som gjordes i varje steg står i [loggboken](loggbok.md).

| Status | Steg | Innehåll | Offertpost | Komplexitet | Beroenden | Godkännande |
|---|---|---|---|---|---|---|
| ✅ | 0 | Klart: rollbuggen, bokningsbuggen och direktvägen till kontaktformuläret är rättade | — (buggrättning) | S | — | Godkänt 2026-12-18 |
| ✅ | 1 | Klart: serverlager, testramverk, säkerhetsheaders, rate limiting. Separat produktionsmiljö väntar på beslut 10. | Fördelas på samtliga | L | 0 | Godkänt 2026-12-18 |
| ✅ | 2 | Klart: lösenord, återställning, e-postverifiering, adminroll med kontohantering (`/crm/team`), MFA för personal och admin, `noindex`, stängda privata sidor vid saknade nycklar. Egna e-postmallar väntar på SMTP (rek. 5). | Fördelas (portal/CRM) | M | 1 | Godkänt 2026-12-18 |
| ✅ | 3 | Klart: nya djurfält, privat bildlagring med signerade länkar, kontoinställningar (lösenord, e-post), GDPR-export och radering. Lagringstid för kontaktmeddelanden beslutas med kliniken. | Gratis medlemskap | M | 1, 2 | Godkänt 2026-12-18 |
| ✅ | 4 | Klart: `offers` med RLS, CRM-redigerare (`/crm/offers`), visning publikt (`/offers`) och i portalen, och abonnemangen fasade ut. Tabellerna tas bort när kliniken har bekräftat (K3). | Betalt medlemskap → deal, Flexibel prissättning | M | 1 | **Ja**: databas, borttagning av funktion |
| ⬜ | 5 | Lojalitet till databasen och val av intjäningsmodell | Gratis medlemskap | M | 1, 3, beslut i §8 | **Ja** |
| ⬜ | 6 | Provet Fas A: all bokning via Provet, utbytbar bokningskomponent | — (finns delvis) | S–M | 1, [Info] om Provet | **Ja**: Provet-integration |
| ✅ | 7 | Publik hemsida: SEO, juridiska platshållare, cookies, animationer, Hitta hit | SEO, Design, Personalsida, Animationer/färger | M | 1 | Delvis (cookies, design) |
| ✅ | 7b | Klart: klinikens design återskapad på den publika sajten (sidhuvud, sidfot, alla publika sidor, ny personalsida `/team`), tillgängliga färger, klinikens bilder och texter. Tillägg utöver offerten i K13. | Design, Personalsida, Animationer/färger | M | 7 | Godkänt 2026-12-18 |
| ✅ | 7c | Klart: portal, CRM och inloggningssidor i klinikens design, laddningsskärm med tassar vid inloggning, PWA-installation och offlinesida. | Design, Animationer/färger | M | 7b | Godkänt 2026-12-18 |
| ⬜ | 7d | Tillägg (K13): Inför ett besök, Butik, Remiss och blogg i CRM. Koden är klar; `supabase/add-blog.sql` ska köras och de tre inläggen läggas in. | Utanför offerten | M | 7c | **Ja**: databas, godkänt 2026-12-18 |
| ⬜ | 8 | CRM: audit-logg, anteckningshistorik, inaktivitetsutloggning, journalens innehåll efter dialog med kunden. Koden är klar utom journalen (K6); `supabase/add-audit-and-notes.sql` ska köras. | Personligt CRM, Djurjournal / fält | L | 2, [Beslut med kunden] | **Ja** |
| ⬜ | 9 | Admin av hemsidan och produktadministration: generell innehållsredigerare (FAQ, öppettider, personal) och produktkatalog utan e-handel | Admin av hemsidan, Produktadministration | L | 1, 8 | **Ja**: databas |
| ⬜ | 10 | Råd i portal/app: artiklar per djurslag och ålder, anpassade efter kundens djur, redigeras i CRM | Råd i portal/app | L | 3, 9 | **Ja** |
| ⬜ | 11 | Vaccinationspåminnelser via Provet | Vaccinationspåminnelser | M | 6, [Info] om Provet | **Ja**: integration |
| ✅ | 12 | Klart: Haiku 5.5 via SDK, strikt navigeringsverktyg, dygnsgräns per IP, integritetstext, delad cache, injektionstester. Svar från den riktiga modellen verifieras när Anthropic-nyckeln fungerar. | — (finns) | S | 1 | Nej (mindre förbättring) |
| ⬜ | 13 | Kvalitetssäkring och produktionssättning: säkerhets-, behörighets-, mobil-, tillgänglighets- och prestandatester, backup, återställningsplan | Fördelas | M | Alla | **Ja** |

Steg 3–5 och 7 kan delvis köras parallellt efter steg 1–2.

---

## 11. Teststrategi

**Kommandon (från steg 1):**
- `npm test` kör enhetstester med Vitest. Det är 54 tester, och de kontrollerar bland annat att varje server action kräver rätt behörighet.
- `npm run test:e2e` bygger appen och kör 46 Playwright-tester på dator och mobil: sidor, inloggningsskydd, säkerhetsheaders och CSP.
- `npm run test:db` kör 23 behörighetstester mot en lokal Postgres med Supabase-emulering.


- **Enhetstester (Vitest):** statusregler, poängberäkning, prisformatering, validering.
- **Behörighetstester:** mot en Supabase-testmiljö med två kunder och en personal. Kund A får inte nå B, och en kund får inte nå `/crm` eller personal-API:er. Även IDOR-försök.
- **End-to-end (Playwright):** registrering, inloggning, återställning, djurprofil, deal, bokningsingång, CRM-flöden. Mobil och dator.
- **Tillgänglighet:** axe i e2e-testerna.
- **AI-assistenten:** testprompter för injektion och otillåten navigation.
- **Negativa scenarier:** ogiltiga indata, för stora filer, upprepade anrop (rate limit).

---

## 12. Kräver information eller godkännande

**Beslutat:**
- Steg 0 godkänt och genomfört.
- Adminrollen för oss och klinikchefen, med kontohantering i CRM:et (§6).

**Driftåtgärder efter steg 0–1** (i den här ordningen):
1. ✅ ~~Kör `supabase/fix-access-control.sql` och sedan `supabase/add-rate-limits.sql`.~~ Kört på Vetbonus 2026-12-18 och verifierat (se loggboken).
2. ⬜ Lägg till `SUPABASE_SECRET_KEY` i Vercels miljövariabler. Annars svarar kontaktformuläret med ett fel, och rate limiting är avstängd.
3. Se till att `NEXT_PUBLIC_SUPABASE_URL` (och `NEXT_PUBLIC_PROVET_BOOKING_URL` när den finns) är satta vid **bygget**, eftersom CSP:n byggs in då.
4. Om ni kör flera serverinstanser utanför Vercel: sätt `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` till samma värde på alla.

**Från er (Rek. = vår rekommendation):**
1. ~~Steg 0~~ (klart)
2. ~~Steg 1 (serverlagret)~~ (klart)
3. ~~Testberoenden~~ (klart: Vitest och Playwright. axe-core läggs till i steg 7)
4. ~~Rate limiting~~ (beslutat och byggt: alternativ A)
5. **Lojalitet före Provet-API (§8):** *Rek.:* 1, poäng för aktiviteter på webbplatsen. Ingen extra personaltid, och det är lätt att lägga till besökspoäng när Provet-data finns.
6. **Cookies (§9):** *Rek.:* statiska sociala kort med länkar. Då behövs ingen samtyckesbanner, sidan blir snabbare och ingen spårning sker.
7. **Animationer (§9):** *Rek.:* ta bort klickeffekten, behåll tassarna diskret bara på startsidan och respektera alltid reduced motion.
8. **Abonnemangstabellerna (§3):** *Rek.:* dölj dem i steg 4 och ta bort dem i en senare migration, när månadens deal har bekräftats av kunden.
9. ~~Personalkonton~~ (beslutat: hanteras av admin i CRM:et, §6)
10. **Miljöer:** ✅ *Beslutat 2026-12-18 enligt rek.: Vetbonus är utvecklings- och demoprojekt, och ett produktionsprojekt skapas före lansering.* *Rek.:* **ett separat Supabase-projekt för produktion** före lansering. Det nuvarande projektet blir utvecklings- och testmiljö, och testdata och AI-verktyg rör aldrig riktiga kunduppgifter (§21). Gratisplanen räcker för två projekt. Det här är den enda ändringen vi anser nödvändig.
11. **Hosting:** *Rek.:* Vercel Pro i EU-region (enklast för Next.js), med kontona i klinikens namn och oss som inbjudna medlemmar. Då äger kliniken sin data och sina avtal.

**Från kliniken eller Provet:** (följs upp under "Att ta upp med kliniken" i [loggboken](loggbok.md))
- Provet-frågorna i §8.
- Journalens innehåll på webbplatsen (§5).
- Lagringstid för kontaktmeddelanden.
- Granskning av de juridiska texterna.
- Personuppgiftsbiträdesavtal: Supabase, Resend, Anthropic och hostingleverantören.
