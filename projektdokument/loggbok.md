# Loggbok — Öresunds Veterinärklinik

En post per genomfört steg i [genomförandeplanen](genomforandeplan.md), med det senaste steget överst. Planen visar *vad* som ska göras. Loggboken visar *vad som faktiskt gjordes*, hur det verifierades och vad som återstår.

**Rutin efter varje steg:**
1. Lägg till en post här enligt mallen längst ner.
2. Bocka av steget i planens §10 (⬜ → ✅) och uppdatera "Kända problem" och §4 om de påverkas.
3. Gör en commit och pusha.

---

## Byte till Supabases nya secret-nyckel ✅

**Datum:** 2026-12-18 · **Initiativ:** beställaren ("service_role är en legacy-nyckel")

**Gjort**
- Servern använder nu `SUPABASE_SECRET_KEY` (`sb_secret_…`) i stället för den gamla JWT-nyckeln `SUPABASE_SERVICE_ROLE_KEY`. Det gäller `lib/supabase/admin.ts`, `lib/server/rate-limit.ts`, `app/api/contact/route.ts` och `.env.local.example`.
- Ingen reservlösning finns för den gamla variabeln, så det finns bara en nyckel att hantera.
- Kontrollerade att Vetbonus redan har både en publishable- och en secret-nyckel.

**Verifierat**
- `tsc` är utan fel och `npm test` ger 54/54.
- Bygget lyckas, och klientbundeln innehåller varken nyckelnamnet eller `createAdminClient`.

**Kvar**
- Lägg in `SUPABASE_SECRET_KEY` i Vercel.
- Stäng av de gamla nycklarna när allt använder de nya (se rekommendationerna).

---

## Driftåtgärd — SQL körd på Vetbonus ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Kör allt enligt dina senaste rekommendationer") · **Projekt:** Vetbonus (`aqazuushtjgykrgsoils`, EU)

**Gjort**
- Sparade en säkerhetskopia av alla RLS-policyer före ändringen. Den borttagna policyn var `contact_messages_insert_public`: INSERT för alla, `with check (true)`.
- Kontrollerade att allt som filerna förutsätter finns i databasen: `is_staff()`, profilkolumnerna och `contact_messages`.
- Körde `supabase/fix-access-control.sql` och sedan `supabase/add-rate-limits.sql`, var och en i en egen transaktion, via Supabase Management API.
- Lade in `SUPABASE_PROJECT_REF` i Claude-miljön. Det gör att Supabase-verktyget fungerar från nästa session.

**Verifierat**
- Triggrarna `profiles_guard_update` och `appointments_guard_write` finns.
- Den publika insert-policyn för `contact_messages` är borta, och villkoret `contact_messages_limits` finns.
- `rate_limits` finns. Bara `service_role` får köra `check_rate_limit`, och varken `anon` eller `authenticated` kan läsa tabellen.
- Ett försök att uppgradera en kund till personal stoppades med "Not allowed to change these profile fields". Testet kördes i en transaktion som rullades tillbaka.
- Datat är oförändrat: 1 kund och 1 personal.

**Kvar**
- Kontaktformuläret fungerar inte på den publicerade sajten förrän den nya koden är driftsatt och `SUPABASE_SECRET_KEY` finns i Vercel.
- Supabases säkerhetskontroll har gett nya rekommendationer. De ska godkännas innan något görs.

---

## Steg 1 — Grund: serverlager, tester, säkerhetsheaders, rate limiting ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 1") · **Offertpost:** fördelas på samtliga

**Gjort**
- **Lockfil:** `package-lock.json` är synkad med `package.json`, så `npm ci` fungerar.
- **Testramverk:** Vitest för enhetstester, Playwright för end-to-end-tester på dator och mobil, plus databastester mot en lokal Postgres som emulerar Supabase.
- **Säkerhetsheaders och CSP** (`lib/security-headers.ts`, `next.config.ts`):
  - CSP med explicita källor för Supabase, Provet och Instagram/Facebook.
  - HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` och COOP.
- **Rate limiting** (`supabase/add-rate-limits.sql`, `lib/server/rate-limit.ts`):
  - Kontaktformulär: 5 per 10 minuter och IP.
  - AI-assistent: 20 per 10 minuter och IP, 1000 per dygn totalt.
  - CRM-e-post: 30 per timme och anställd.
  - Nycklarna lagras HMAC-hashade, så inga IP-adresser sparas i klartext.
- **Serverlager** (`lib/server/`):
  - Alla databas- och lagringsanrop från portalen och CRM:et går via server actions, med inloggnings- och rollkontroll, zod-validering och generiska felmeddelanden.
  - Bilduppladdning kontrolleras på filinnehållet (JPEG, PNG och WebP, högst 3 MB).
- **Borttaget:** den oanvända routen `/api/assistant/invalidate`.

**Verifierat**
- `npm test`: 54/54. Bland annat körs varje exporterad server action både utloggad och som kund mot CRM, och alla nekas. Ett mutationstest bekräftade att testerna fångar en borttagen behörighetskontroll.
- `npm run test:e2e`: 46/46. Täcker sidor, inloggningsskydd, headers, att CSP:n blockerar främmande skript och att inga CSP-fel uppstår.
- `npm run test:db`: 23/23.
- `tsc` är utan fel, och bygget fungerar både med och utan Supabase-variabler.
- Klientbundeln innehåller ingen service-role-nyckel och ingen serverkod.

**Avvikelser och kvar**
- Inloggningen (Supabase Auth) körs fortfarande i webbläsaren. Den flyttas i steg 2.
- `npm run lint` hade 15 fel redan före steget. Inga nya fel tillkom, och resten rättas i ett separat städsteg.
- Ett separat Supabase-projekt för produktion väntar på beslut 10 i planen.

**Driftåtgärder (beställaren)**
1. Kör `supabase/add-rate-limits.sql` i Supabase, efter `fix-access-control.sql` från steg 0.
2. Lägg in `SUPABASE_SECRET_KEY` hos hostingen.
3. Se till att `NEXT_PUBLIC_SUPABASE_URL` finns när sidan byggs.

**Commits:** `67de2e0`, `0d4d16d`, `9985db6`, `3d7724c`, `d7bc640`, `4f336ae`

---

## Steg 0 — Akuta behörighetsbuggar ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren · **Offertpost:** — (buggrättning)

**Gjort** (`supabase/fix-access-control.sql`, `app/api/contact/route.ts`, `lib/supabase/admin.ts`)
- **Rollen:** en kund kunde göra sig själv till personal genom att ändra `role` på sin profil. En trigger tillåter nu bara en vitlista av fält.
- **Bokningar:** en kund kunde sätta status och belopp på bokningar och boka på andras djur. En trigger tillåter nu bara nya bokningar med status `pending`, och kunden får bara avboka.
- **Kontaktformuläret:** formuläret kunde skriva direkt till databasen. Den vägen är stängd, och det går nu via servern med validering och längdgränser.

**Verifierat**
- Databastester: 7 av 18 godkändes före rättningen och 18 av 18 efter.

**Driftåtgärder (beställaren)**
- Kör `supabase/fix-access-control.sql` i Supabase.
- Lägg in `SUPABASE_SECRET_KEY` hos hostingen.

**Commits:** `ea8c84d`

---

## Mall

```markdown
## Steg N — Rubrik ✅

**Datum:** ÅÅÅÅ-MM-DD · **Godkänt av:** … · **Offertpost:** …

**Gjort**
- …

**Verifierat**
- …

**Avvikelser och kvar**
- …

**Driftåtgärder (beställaren)**
- …

**Commits:** …
```
