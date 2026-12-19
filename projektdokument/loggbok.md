# Loggbok — Öresunds Veterinärklinik

En post per genomfört steg i [genomförandeplanen](genomforandeplan.md), med det senaste steget överst. Planen visar *vad* som ska göras. Loggboken visar *vad som faktiskt gjordes*, hur det verifierades och vad som återstår.

**Rutin efter varje steg:**
1. Lägg till en post här enligt mallen längst ner.
2. För in beställarens nya beslut i **beslutsloggen** nedan, Claudes egna beslut i [claudes-beslut.md](claudes-beslut.md) och nya frågor till kliniken under **Att ta upp med kliniken**.
3. Bocka av steget i planens §10 (⬜ → ✅) och uppdatera "Kända problem" och §4 om de påverkas.
4. Gör en commit och pusha.

---

## Beslutslogg

Beställarens beslut som påverkar omfattning, säkerhet, drift eller kostnad, med det senaste överst. Beslut som Claude har tagit själv står i [claudes-beslut.md](claudes-beslut.md). Svaren på de ursprungliga 12 frågorna finns i [fragor-och-svar.md](fragor-och-svar.md).

| Datum | Beslut | Vem | Påverkar |
|---|---|---|---|
| 2026-12-18 | `add-blog.sql` och `add-audit-and-notes.sql` körs mot Supabase via Supabases API, eftersom MCP-verktyget inte nådde ut från molnmiljön. | Beställaren | Databas |
| 2026-12-18 | **Steg 8 startat** med audit-logg, anteckningshistorik och automatisk utloggning av personal (varning efter 25 och utloggning efter 30 minuter). Journalens innehåll väntar på K6. | Beställaren | CRM, Säkerhet, Databas |
| 2026-12-18 | **K13 delvis besvarad:** Inför ett besök, Butik (informationssida, ingen e-handel), Remiss och en blogg som personalen skriver i CRM byggs utöver offerten. Jobba hos oss, prislistan, nyhetsbrev och Instagramflöde står kvar i K13. | Beställaren | Omfattning, Design, Databas |
| 2026-12-18 | Tvåstegsverifieringen behålls som den är: koden krävs vid varje ny inloggning, och en inloggad session behåller verifieringen. Ingen "kom ihåg enheten", eftersom den skulle kräva att databasens MFA-krav för personal lättas. | Beställaren | Säkerhet |
| 2026-12-18 | Fixen för felsidan vid inloggning och utloggning (`217d72b`) mergas till main. | Beställaren | Drift, Portal |
| 2026-12-18 | Portal, CRM, laddningsskärm och PWA-översyn driftsatta ("Merga ändringarna"): `main` mergad, inga databasändringar. | Beställaren | Portal, CRM, inloggning, PWA |
| 2026-12-18 | Portalen, CRM och inloggningssidorna får samma designprinciper som den publika sajten (varmare för kunderna, kompakt i CRM). Inloggningen får en laddningsskärm med studsande tassar i stället för att sidan står still. PWA-installationen ses över. | Beställaren | Portal, CRM, inloggning, PWA |
| 2026-12-18 | Fixen "Mina sidor" driftsatt ("Merga fixen"): `main` mergad, inga databasändringar. | Beställaren | Publika sajten |
| 2026-12-18 | Designen driftsatt ("Merga"): `main` mergad, inga databasändringar. En uppföljande fix kommer. | Beställaren | Publika sajten |
| 2026-12-18 | Klinikens design återskapas 1:1 på den publika sajten, med tillgängliga färger och våra SEO-förbättringar. Kliniken har godkänt designen och gett fria händer med bilder och texter. Först täcks våra sidor och det som ingår i offerten; det som går utöver antecknas (K13). | Beställaren, efter klinikens godkännande | Publika sajten |
| 2026-12-18 | **K12 besvarad:** kliniken godkänner all design och låter oss använda bilder, logotyp och texter fritt. Vi börjar med sidorna i offerten. Remiss, Jobba hos oss, Butik och Blogg tas upp separat (K13). | Kliniken via beställaren | Designbygget |
| 2026-12-18 | Steg 8 pausas. Den publika sajten ska i stället få klinikens nuvarande design, eftersom vår design är för steril. Analysen finns i [designanalys.md](designanalys.md). | Beställaren | Publika sajten |
| 2026-12-18 | Beroendena uppdateras för att rätta kända sårbarheter ("Uppdatera beroenden"). | Beställaren | Säkerhet |
| 2026-12-18 | Steg 12 startat ("Starta steg 12"): AI-assistenten byggs om enligt planen §7. | Beställaren | Steg 12 |
| 2026-12-18 | Steg 7 driftsatt ("Merga och så går vi vidare"): `main` mergad, inga databasändringar. | Beställaren | Steg 7 |
| 2026-12-18 | Steg 3 driftsatt ("Kör"): `add-pet-fields-and-private-storage.sql` körd på Vetbonus och `main` mergad. Profil- och djurbilder är nu privata. | Beställaren | Steg 3 |
| 2026-12-18 | Steg 7 startat ("Starta steg 7") och byggt enligt våra rekommendationer: statiska sociala kort i stället för inbäddningar, så ingen cookiebanner (rek. 6, K10), klickeffekten borttagen (rek. 7) och juridiska sidor som utkast (K9). | Beställaren | Steg 7 |
| 2026-12-18 | Steg 4 driftsatt ("Kör SQL och merga"): `add-offers.sql` körd på Vetbonus och `main` mergad. Erbjudanden ersätter medlemskapen på webbplatsen. | Beställaren | Steg 4 |
| 2026-12-18 | Claude får ett tillfälligt testkonto med personalroll och MFA i Vetbonus (`claude-test@example.com`), så att inloggade flöden som CRM-redigeraren kan testas. Det tas bort när allt är klart (P0-rad i planen §4). Lösenordet och TOTP-hemligheten lämnar aldrig Claudes arbetsmapp. | Beställaren | Testning, §4 |
| 2026-12-18 | Steg 4 startat ("Starta steg 4"). Upplägget följer våra rekommendationer i K3: personal och admin redigerar, valfri begränsning till inloggade, och abonnemangen döljs nu och tas bort senare. Allt går att justera när kliniken har svarat. | Beställaren | Steg 4 |
| 2026-12-18 | Frågor till kunden och kliniken samlas i sektionen "Att ta upp med kliniken" i loggboken, med vår rekommendation per fråga. | Beställaren | Arbetsrutin |
| 2026-12-18 | Beslut dokumenteras från och med nu i den här separata beslutsloggen i loggboken. | Beställaren | Arbetsrutin |
| 2026-12-18 | En **admin**-roll läggs till för oss som bygger hemsidan och för klinikchefen. "Kom alltid med rekommendationer där du kan." | Beställaren, efter genomgången av planen | — |
| 2026-12-18 | Steg 0 och steg 1 är godkända och genomförda. | "Starta steg 1" | — |
| 2026-12-18 | Claude har fått åtkomst till Supabase (Vetbonus). Läsning är fri. Allt som skriver eller ändrar körs **bara efter beställarens godkännande av just den ändringen**. | Beställaren: "Det är okej att du kan göra det så länge du frågar mig först." | — |
| 2026-12-18 | "Kör allt enligt dina senaste rekommendationer": SQL-filerna är körda på Vetbonus. **Vetbonus är utvecklings- och demoprojekt**, och ett separat produktionsprojekt skapas före lansering, innan riktiga kunddata läggs in. Supabase-projektet flyttas på sikt till en gemensam organisation (ni båda). Claude frågar igen vid varje nytt set av rekommendationer. | Beställaren | — |
| 2026-12-18 | Supabases nya nycklar används (secret och publishable). Triggerfunktionerna är stängda för API:t, förhandsadresserna är tillåtna och lösenord kräver minst 8 tecken. **Resend som e-posttjänst för Supabase Auth väntar.** | Beställaren | — |
| 2026-12-18 | Branchen är mergad till `main` och driftsatt ("Preview fungerar, merga"). De gamla Supabase-nycklarna är avstängda. Produktionen använder bara publishable- och secret-nyckeln. | Beställaren | — |
| 2026-12-18 | Steg 2 är driftsatt ("Kör alla fyra"). Beställarens konto är admin. MFA krävs för personal och admin. Egna e-postmallar kräver SMTP och väntar därför på beslutet om Resend. | Beställaren | — |
| 2026-12-18 | Resend väntar tills en egen domän finns (klinikens befintliga domän eller en nyköpt domän, som då också används för sajten). Under tiden skapas testkonton manuellt i Supabase (Authentication → Users → Add user → Auto Confirm), och e-postverifieringen för vanlig registrering behålls. Steg 3 startas. | Beställaren | — |
| Tidigare | "Månadens deal" ersätter abonnemangssystemet och redigeras av kliniken själv. | Beställaren | — |
| Tidigare | Ingen betalning nu, men arkitekturen ska klara betalningar senare. | Beställaren och masterprompten | — |

---

## Att ta upp med kliniken

Frågor och beslut som kunden eller kliniken behöver ta ställning till. Här står vår rekommendation, så att ni kan ta med listan till mötet. När kliniken har svarat flyttas raden till beslutsloggen ovan, med svaret, och stryks här.

**Typ:** **Beslut** betyder att kliniken behöver välja. **Info** betyder att vi behöver uppgifter från kliniken eller Provet.

| # | Fråga | Typ | Varför det spelar roll | Vår rekommendation | Blockerar | Tillagd |
|---|---|---|---|---|---|---|
| K17 | **Priset för kastrering av katt ser felskrivet ut:** i databasen står "80 kr–1 350 kr". Det ursprungliga priset var "850 kr–1 350 kr". Ändringen gjordes innan audit-loggen fanns, så det syns inte vem som gjorde den. Priset visas på sajten och citeras av AI-assistenten. | Info | Ett för lågt pris på sajten kan ge fel förväntningar hos kunden. | Kliniken bekräftar det rätta priset, och personalen ändrar det under Priser i CRM. Vi ändrar det inte själva. | Inget | 2026-12-19 |
| K16 | **Hur länge audit-loggen sparas:** loggen visar vem i personalen som öppnat och ändrat vad. Den innehåller personuppgifter om personalen och kunderna. | Beslut | GDPR kräver att uppgifter inte sparas längre än nödvändigt. Vården behöver samtidigt kunna utreda incidenter i efterhand. | Spara loggen i 24 månader och radera äldre rader automatiskt. Tills kliniken har bestämt sig raderas ingenting. | Inget | 2026-12-18 |
| K14 | **Remissadressen:** dagens sajt skickar remisser till `vellinge@veterinarkliniken.se`, en annan domän än klinikens `info@oresundsveterinarklinik.se`. | Info | Remisser innehåller journaler och ska komma fram till rätt inkorg. | Kliniken bekräftar adressen. Den ändras på ett ställe (`referralEmail` i `lib/site.ts`). | Inget | 2026-12-18 |
| K15 | **Bloggbilderna:** omslaget till munhälsoinlägget kommer från Adobe Stock, och nyårsinlägget har kampanjbilder. | Info | Licensen för bilderna bör följa med till den nya sajten. | Kliniken bekräftar licensen, annars byter personalen bild i CRM. | Inget | 2026-12-18 |
| K1 | **Domän:** har kliniken en egen domän som vi kan använda, eller ska en köpas? | Beslut och info | Utan domän kan vi inte koppla Resend. Inloggnings- och återställningsmejlen går då via Supabases inbyggda utskick (cirka 2 mejl per timme, på engelska, med Supabases avsändare). Domänen blir också sajtens adress. | Använd klinikens befintliga domän om den finns. Annars köp en (cirka 150–200 kr per år). Kliniken ska äga domänen. | Resend, svenska e-postmallar, lansering | 2026-12-18 |
| K2 | **Lagringstid för kontaktmeddelanden:** hur länge sparas meddelanden från kontaktformuläret? | Beslut | GDPR kräver en bestämd lagringstid. | 12 månader. Därefter raderas de automatiskt. | Automatisk radering | 2026-12-18 |
| K3 | **Månadens deal:** bekräfta att den ersätter abonnemangen, vem på kliniken som redigerar den och om en deal kan gälla bara inloggade kunder. | Beslut | Avgör upplägget i steg 4 och om abonnemangstabellerna kan tas bort. | Personal och admin redigerar. En deal per månad, med valfri begränsning till inloggade. Vi döljer abonnemangen nu och tar bort dem senare. **Byggt så i steg 4.** Svarar kliniken annorlunda justerar vi. | Borttagning av abonnemangstabellerna | 2026-12-18 |
| K4 | **Lojalitet innan Provet-kopplingen finns:** hur ska poäng tjänas in? | Beslut | Alternativet att personalen registrerar besök skapar extra arbete. | Poäng bara för aktiviteter på webbplatsen, t.ex. konto, djurprofil eller använd deal. | Lojalitetssteget | 2026-12-18 |
| K5 | **Provet:** stöd för inbäddning, utseende och språk, hur bokningsbekräftelser skickas, vilken API-åtkomst som finns och avtalskrav, samt om Provet har vaccinationspåminnelser. | Info | Avgör hur bokning, journal och påminnelser kan visas i portalen. | Kliniken frågar sin kontakt på Provet. Vi kan skriva frågorna. | Bokning och portaldata från Provet | 2026-12-18 |
| K6 | **Journal på webbplatsen:** vad ska kunden se (besök, vaccinationer, recept, inget alls)? | Beslut | Journaldata är känsliga uppgifter och påverkar säkerhetsnivån. | Börja med kommande och tidigare besök samt vaccinationer från Provet, men inga anteckningar. | Journaldelen | 2026-12-18 |
| K7 | **Konton och kostnader:** vem står på Vercel och Supabase i produktion, och vem betalar? | Beslut | Kliniken bör äga sin data och sina avtal. | Kontona står i klinikens namn och vi är inbjudna medlemmar. Vercel Pro (cirka 20 USD per månad) och Supabase gratis eller Pro (cirka 25 USD per månad) när produktionsprojektet skapas. | Lansering | 2026-12-18 |
| K8 | **Personuppgiftsbiträdesavtal:** kliniken ingår avtal med Supabase, Vercel, Resend och Anthropic. | Info | GDPR. Kliniken är personuppgiftsansvarig. | Avtalen tecknas i respektive tjänst när kontona står på kliniken. Vi hjälper till. | Lansering | 2026-12-18 |
| K9 | **Juridiska texter:** integritetspolicy, cookieinformation och villkor ska granskas av kliniken. | Info | Texterna ska stämma med hur kliniken faktiskt arbetar. | Vi skriver utkast och kliniken godkänner dem. | Lansering | 2026-12-18 |
| K10 | **Sociala medier på sajten:** inbäddade flöden eller statiska kort med länkar? | Beslut | Inbäddade flöden sätter spårningscookies och kräver en samtyckesbanner. | Statiska kort med länkar: ingen banner och ingen spårning. **Byggt så i steg 7.** | Inget just nu | 2026-12-18 |
| K11 | **Klinikchefens adminkonto:** chefen behöver en autentiseringsapp (t.ex. Google Authenticator eller Microsoft Authenticator) för MFA. Personalens konton skapas av admin. | Info | MFA krävs för personal och admin. | Vi går igenom inloggning och MFA med chefen vid ett tillfälle. | Personalens åtkomst till CRM | 2026-12-18 |
| ~~K12~~ | ~~**Ny design enligt nuvarande sajt**~~ | — | — | **Besvarad 2026-12-18**, se beslutsloggen. | — | 2026-12-18 |
| K13 | **Utöver offerten i designbygget (Inför ett besök, Butik, Remiss och Blogg är beslutade, se beslutsloggen):** fullständig prislista ("Våra priser"), Jobba hos oss, nyhetsbrev och ett levande Instagramflöde. Foton saknas för Martina Ljunggren, Ellen Herrlin Vuris och Peter Kanne. | Beslut + Info | Sidorna finns på dagens sajt men ingår inte i offerten. Personalen bör ha samtyckt till porträtten, och licensen för banderollbilderna (Adobe Stock) bör följa med till den nya sajten. | Inför ett besök och prislistan är små tillägg (bilderna finns redan). Blogg och Jobba hos oss passar bättre när innehållsredigeraren i steg 9 finns. Butik hör till e-handeln (offertens avsnitt 3). Behåll statiska sociala kort (K10). Kliniken skickar de tre saknade fotona och bekräftar samtycke och licens. | Inget just nu | 2026-12-18 |

---

## Prestanda — Publika sidor serveras statiskt, priserna cachas ✅

**Datum:** 2026-12-19 · **Begärt av:** beställaren ("Cacha priserna", efter vår rekommendation) · **Offertpost:** prestanda

**Orsak**
- Tjänstesidorna läste priserna från databasen vid varje besök. Det tog cirka 0,6 sekunder.
- Vid genomgången visade det sig att **alla** publika sidor byggdes om vid varje besök, även de utan databas. Orsaken var att den publika layouten läste språket med `getLocale()`, som läser anropets headers.

**Gjort (C68)**
- Priserna läses en gång och sparas i Next.js datacache (`lib/data/service-prices.ts`), som besökare utan inloggning. När personalen ändrar ett pris i CRM töms cachen direkt, och tjänstesidorna byggs om. Om priset ändras på annat sätt än via CRM syns det inom en timme.
- Den publika layouten tar språket från adressen. Därmed serveras alla publika sidor statiskt och förnyas högst en gång i timmen. Inloggade sidor, erbjudandesidan och blogginläggen är fortfarande dynamiska.
- Konsekvens: AI-assistentens lista över dagens erbjudanden kan dröja upp till en timme efter midnatt när ett erbjudande börjar eller slutar. Ändringar i CRM syns direkt som förut.

**Verifierat**
- Lokalt mot den riktiga databasen var svarstiden 4–7 ms i stället för cirka 600 ms (`x-nextjs-cache: HIT`). Klick i mobilmenyn tog 0,2–0,3 sekunder.
- Sidan visar databasens pris och inte det hårdkodade. Det enda pris som skiljer sig (kastrering katt, se K17) visades med databasens värde.
- Alla 27 tjänster har unika slugs, och priserna matchas på dem. Besökare utan inloggning får läsa tabellen.
- Inloggad visar sidhuvudet "Mina sidor" även på de statiska sidorna. Efter utloggning är inga sessionscookies kvar. Mobilmenyn klarade 60 av 60 tryck.
- `tsc` och `eslint` utan fel, 190 enhetstester och 157 e2e-tester gröna.

**Kvar**
- **Mergat till main och kontrollerat på produktion 2026-12-19:** sidorna kommer från Vercels cache (`x-vercel-cache: HIT`). Tjänstesidan svarar på cirka 0,13 sekunder mot 0,6 förut, en omladdning tar 0,25 sekunder mot 0,7, och klick i menyn tar 0,24–0,5 sekunder mot 0,3–0,85. Databasens priser visas, och mobilmenyn klarade 60 av 60 tryck.
- **Prisändring provad på produktion 2026-12-19, med beställarens godkännande:** raden säkerhetskopierades först. Därefter ändrades priset för ortopedisk konsultation i CRM med testkontot från 850–1 400 kr till 850–1 401 kr. Den publika sidan visade det nya priset efter 0,8 sekunder. Priset sattes sedan tillbaka, och sidan visade 850–1 400 kr efter 0,8 sekunder, på både svenska och engelska. Databasen har det ursprungliga priset, och båda ändringarna finns i audit-loggen (`price.update`, 13:51 UTC).
- Rekommendation: ett unikt index på `services.slug` i databasen, så att två tjänster aldrig kan få samma slug. Kräver godkännande eftersom det är en ändring i databasen.

**Commits:** se git-loggen för denna post.

---

## Fix — Mobilmenyn och mobilanpassningen ✅

**Datum:** 2026-12-19 · **Begärt av:** beställaren (undermenyerna under "Vi erbjuder" och "Om oss" gick inte att trycka på i mobilen) · **Offertpost:** buggrättning

**Orsak**
- Datormenyn stänger sina undermenyer när man klickar utanför den. Den hanteraren kände bara till datormenyn, så ett tryck i mobilmenyn räknades som ett klick utanför. Undermenyn stängdes redan när fingret nuddade skärmen, och länken försvann innan den hann ta emot trycket.

**Gjort**
- Mobilmenyn har fått ett eget tillstånd för undermenyerna (C65). Menyn stängs nu också när man trycker på en länk till sidan man redan är på. Höjden räknas så att menyns nedersta knappar inte hamnar bakom Safaris verktygsrad.
- Vid genomgången av mobilanpassningen hittades och rättades tre saker till:
  - **Prislistorna på tjänstesidorna:** långa prisintervall klipptes av i högerkanten, till exempel "18 000 KR–" i stället för "18 000 kr–32 000 kr". På mobil står priset nu under namnet (C66).
  - **Korten för Instagram och Facebook på startsidan:** på små telefoner (320 px) var de 30 px för breda och klipptes av.
  - **Små tryckytor:** åtta länkar var 14–23 px höga och fick en större, osynlig tryckyta (C67).

**Verifierat**
- På produktion (före rättningen) misslyckades alla tryck på underlänkar på iPhone, Pixel och iPad, så felet gick att återskapa.
- Efter rättningen fungerade alla 15 underlänkar på iPhone SE, iPhone 13, Pixel 7 och iPad Mini, 60 av 60 tryck.
- Automatisk genomgång av alla 29 publika sidor och 14 inloggade sidor (portal och CRM) vid 320 och 375 px bredd: ingen horisontell scroll, inget innehåll utanför skärmen och inga tryckytor under 24 px. Det enda undantaget är kryssrutan "Kom ihåg mig", som ligger i en klickbar etikett.
- Två nya e2e-tester: underlänkar i mobilmenyn går att trycka på, och prislistan får plats på en 320 px bred skärm. `tsc` och `eslint` utan fel, 190 enhetstester och 156 e2e-tester gröna.

**Kvar**
- **Mergat till main och kontrollerat på produktion 2026-12-19:** alla 15 underlänkar fungerade på fyra enheter, 60 av 60 tryck.
- Iakttagelse: tjänstekategorisidorna hämtar priser från databasen vid varje besök (cirka 0,6 sekunder mot 0,2 för statiska sidor). De kan cachas, så att sidan laddas snabbare. Se rekommendationen till beställaren.

**Commits:** se git-loggen för denna post.

---

## Fix — "This page couldn't load" vid inloggning, på riktigt den här gången ✅

**Datum:** 2026-12-19 · **Begärt av:** beställaren (skärmdump från mobil: felet visas fortfarande vid inloggning på dator och mobil) · **Offertpost:** buggrättning

**Orsak**
- Felsidan var inte webbläsarens utan **Next.js inbyggda felsida**. Den visas när ett JavaScript-fel inträffar under ett sidbyte. Den förra rättningen (2026-12-18) gällde webbläsarens felsidor, och testet letade bara efter dem. Därför såg det ut som att felet var borta.
- Inloggningen var en server action. När den satte sessionscookien ritade Next.js om den gamla inloggningssidan och hämtade om dess länkar i bakgrunden, samtidigt som webbläsaren redan lämnade sidan. På en riktig telefon kunde ett av de anropen avbrytas, och då visade Next.js felsidan.
- Dessutom fastnade en flik som öppnats före en ny driftsättning på "Loggar in…" för evigt, eftersom servern inte längre kände igen den gamla flikens server action.

**Gjort**
- **Inloggning, kodverifiering och tvåstegsverifiering** går nu via en vanlig API-väg (`app/api/auth/route.ts`) i stället för server actions (C63). Nästa sida laddas helt om, och ingenting i den gamla sidan körs under tiden. Validering, gränser för antal försök och svar är desamma som förut, eftersom API-vägen anropar samma funktioner. Skydd mot förfalskade anrop från andra sajter (CSRF): bara samma ursprung och bara JSON.
- **Egna felsidor** (`app/[locale]/error.tsx` och `app/global-error.tsx`) ersätter Next.js engelska felsida (C64):
  - Under en inloggning eller utloggning visas laddningsskärmen även om något i den gamla sidan går fel.
  - Annars laddas sidan om automatiskt en gång.
  - Om felet kommer tillbaka inom en minut visas en vänlig felsida i klinikens stil, på svenska eller engelska.
- **Felrapportering:** fel i webbläsaren skrivs till Vercels serverlogg (`[client-error]`) med meddelande, sökväg utan frågesträng och felets id, men utan personuppgifter. Rapporterna är begränsade till 20 per IP och 10 minuter.

**Verifierat**
- På produktion syntes problemet med en flik från före driftsättningen: inloggningen fastnade på "Loggar in…".
- **Lokalt mot den riktiga databasen** gick hela flödet igenom: inloggning, tvåstegsverifiering, portal, CRM och utloggning, på mobil (Pixel 7) och dator, med service worker och fördröjda sidladdningar. Resultat: 0 felskärmar, 0 server actions under inloggningen och 0 sessionscookies kvar efter utloggning.
- Felsidan provades med en tillfällig testsida som kraschade och togs bort efteråt. Första kraschen laddade om sidan, den andra visade den egna felsidan, och båda syntes i serverloggen.
- `tsc` och `eslint` utan fel, 190 enhetstester (5 nya för API-vägens CSRF-skydd och validering) och 154 av 154 e2e-tester gröna.

**Kvar**
- **Mergat till main och kontrollerat på produktion 2026-12-19:** samma flöde på mobil och dator gav 0 felskärmar och 0 server actions under inloggningen. API-vägen avvisar anrop från andra sajter och vanliga formulär (403). Beställaren provar också från sin mobil.
- Registrering och återställning av lösenord använder fortfarande server actions. De byter inte session på samma sätt, och felsidan fångar dem om något går fel.

**Commits:** se git-loggen för denna post.

---

## Steg 8 — CRM: audit-logg, anteckningshistorik och automatisk utloggning (pågår, journalen väntar på K6)

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 8") · **Offertpost:** Personligt CRM

**Gjort**
- **Audit-logg:** servern loggar vem i personalen som gjort vad. Det gäller öppnade kundprofiler, lead-status, utskick, anteckningar, priser, erbjudanden, blogginlägg och teamändringar. Loggen sparar vem, vad, när och vilket objekt, men aldrig texten i anteckningar eller e-post (C58).
- **Databasen** (`supabase/add-audit-and-notes.sql`): tabellen `audit_log` går bara att lägga till i. Ingen roll kan ändra rader, och bara admin med tvåstegsverifiering kan läsa dem. Filen har en rollback-del.
- **CRM → Logg** (bara admin): händelserna, nyast först, med filter på händelse och personal och knappen "Visa fler".
- **Anteckningar** i kundprofilen: personalen skriver interna anteckningar om kunden eller ett visst djur och ser vem som skrev vad och när. Anteckningar kan inte ändras i efterhand. Den som skrev en anteckning, eller en admin, kan ta bort den (C61). Databasen sätter författare och tid själv, så de går inte att förfalska.
- **Automatisk utloggning:** personal får en varning efter 25 minuters inaktivitet och loggas ut efter 30. Aktivitet i en flik räknas för alla flikar. Inloggningssidan förklarar varför man loggades ut (C60). Utloggningen gäller i CRM och för personal i portalen, men inte för kunder.

**Verifierat**
- `tsc` och `eslint` utan fel, 185 enhetstester (8 nya för loggens filter av känsliga värden och inaktivitetstimern) och 154 av 154 e2e-tester gröna. Testerna täcker att `/crm/audit` och `/crm/blog` skickar utloggade till inloggningen och att meddelandet efter inaktivitet visas.
- **SQL körd 2026-12-18** efter beställarens godkännande. Före körningen sparades en backup av `crm_notes` struktur och policyer (0 rader). Efteråt kontrollerades i databasen att anonyma ser 0 rader i loggen, att loggen inte kan ändras ("The audit log cannot be changed") och att inloggade inte kan skriva i den direkt. Testdatat rullades tillbaka.
- **Testat i webbläsaren** mot den riktiga databasen med testkontot. En anteckning lades till, visades med författare och togs bort. Personal utan adminroll skickas från `/crm/audit` tillbaka till `/crm` och ser inte fliken Logg. Varningen visas efter 25 minuter, "Fortsätt arbeta" stänger den, och efter 30 minuter loggas man ut till inloggningssidan med förklaringen och utan kvarvarande sessionscookies.
- **Två fel hittades och rättades i testet:** timern startade om vid varje omritning och markerade då personalen som aktiv, så utloggningen hade aldrig skett. Dessutom räknades webbläsarens konstgjorda musrörelser (när innehållet under en stilla muspekare ändras) som aktivitet. Nu räknas bara verkliga rörelser.

**Avvikelser och kvar**
- **Mergat till main 2026-12-18 och kontrollerat på produktion:** bloggen, Inför ett besök, Butik, Remiss och sitemap svarar 200. När testkontot öppnade en kundprofil skrevs `customer.view` med rätt personal och kund till loggen.
- **Journalens innehåll** väntar på dialogen med kliniken (K6). Steget bockas därför inte av helt.
- **Hur länge loggen sparas** är en fråga till kliniken (K16).

**Driftåtgärder (beställaren)**
- Inga. SQL-filen är körd. Supabase-verktyget (MCP) fungerar i molnmiljön från nästa session tack vare `NODE_USE_ENV_PROXY` (C62), men det är skrivskyddat, så SQL körs även fortsättningsvis via Supabases API eller SQL-editorn.

**Commits:** se git-loggen för denna post.

---

## Tillägg — Inför ett besök, Butik, Remiss och blogg i CRM ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Kör på låter bra, bygg precis som du gjorde") · **Offertpost:** utanför offerten (K13)

**Gjort**
- **Inför ett besök** (`/visit`): sex korta fakta (försäkring, ankomst, smitta, väntetid, betalning, avbokning) och avsnitten om vaccination, operation och SKK-röntgen, med text och foto som växlar sida. Texter och bilder kommer från klinikens sajt.
- **Butik** (`/shop`): djuraffären i Vellinge med foder, smakgaranti, djurvårdsartiklar, varumärken och öppettider. Det är en informationssida och inte e-handel (C55).
- **Remiss** (`/referral`): vad kliniken tar emot remisser för och hur remissen skickas med e-post (C56, K14).
- **Blogg** (`/blog` och `/blog/[slug]`): lista med kort och en sida per inlägg med datum, lästid, omslagsbild, bokningsruta, SEO-uppgifter och BlogPosting-data. Inläggen finns i sitemap. De tre inläggen från dagens sajt har hämtats och läggs in när tabellen finns.
- **CRM → Blogg:** skriv, förhandsgranska, spara utkast, publicera, välj datum, ladda upp omslagsbild och ta bort, på svenska och engelska (C53, C54).
- **Databas:** `supabase/add-blog.sql` skapar tabellen `posts` och bildlagringen `post-images`. Alla kan läsa publicerade inlägg, och bara personal med tvåstegsverifiering kan skriva. Filen har en rollback-del.
- **Meny:** Blogg i huvudmenyn. Inför ett besök, Butik och Remiss ligger under Om oss. Alla fyra finns i sidfoten. Huvudmenyn visas från 1280 px och har en hamburgermeny under det, så att den aldrig radbryts (C57).

**Verifierat**
- `tsc` och `eslint` utan fel, 177 enhetstester (9 nya för bloggens textformat och länkskydd) och 148 av 148 e2e-tester gröna, med axe på de nya sidorna.
- Skärmdumpar av de nya sidorna och sidhuvudet på 1100, 1280 och 1440 px, på svenska och engelska, utan horisontell rullning.

**Avvikelser och kvar**
- **SQL körd 2026-12-18** efter beställarens godkännande. Det kontrollerades att anonyma bara ser publicerade inlägg. De tre inläggen från dagens sajt lades in via CRM med testkontot, med originaldatum, omslagsbild och bildbeskrivning på svenska och engelska. Listan, inläggssidorna och sitemap visar dem. Den engelska texten saknas, så engelska besökare ser svenskan tills personalen översätter.
- Remissadressen och bildlicenserna är frågor till kliniken (K14, K15).

**Driftåtgärder (beställaren)**
- Inga. Bloggen syns på produktion efter merge.

**Commits:** se git-loggen för denna post.

---

## Fix — "This page couldn't load" vid inloggning och utloggning ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("hur kan vi fixa") · **Offertpost:** Portal (fördelas)

**Gjort**
- Webbläsarens felsida "This page couldn't load" kom mellan inloggning och MFA, direkt efter inloggning och vid utloggning. Det berodde på två saker. Next.js ritar om sidan när inloggningen ändrar cookien, och den omritningens egen omdirigering krockade med vår sidladdning. Den avbrutna laddningen gjorde sedan service workern till en felsida.
- Service workern låter webbläsaren ladda sidorna själv när man är online och visar bara offlinesidan utan nät (C49).
- Omdirigeringen "redan inloggad" ligger nu i `proxy.ts` och gäller bara vanliga sidladdningar (C50).
- Utloggningen sker i webbläsaren, så portalen ritas inte om under tiden (C51).
- "Håll mig inloggad" avstängt kunde logga ut användaren direkt efter inloggningen. Det är rättat (C52).

**Verifierat**
- Inloggning → MFA → portal → utloggning med testkontot mot ett lokalt bygge med riktig Supabase. Det kördes två gånger: med aktiv service worker och med långsamma sidsvar. Ingen felsida i något steg, alla `sb-`-cookies borta efter utloggningen, och `/portal` leder sedan till inloggningen.
- Inloggningssidan som inloggad leder vidare till `redirect`-målet.
- Offlinesidan visas fortfarande utan nät.
- `tsc` och `eslint` utan fel, 168 enhetstester och 130 av 130 e2e-tester gröna.

**Avvikelser och kvar**
- Telefoner och datorer som redan har den gamla service workern får den nya vid nästa besök. Det sker automatiskt, men om felet syns en gång till räcker det att ladda om sidan.

**Driftåtgärder (beställaren)**
- Inga.

**Commits:** `217d72b`

---

## Design — Portal, CRM, laddningsskärm och PWA ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren (frågorna 1–3 om PWA, laddningssida och design) · **Offertpost:** Design, Animationer/färger, Portal (fördelas)

**Gjort**
- **PWA (fråga 1):** appen är fortfarande installerbar (manifest, service worker och ikoner verifierade på produktionen; installationsrutan visas på iPhone). Rutan doldes tidigare för alltid efter "Inte nu", nu i 30 dagar (C45). Ny knapp "Installera appen" i sidfoten och under Konto. Manifestets färger följer den nya designen. Service workern visar en egen offlinesida och har slutat visa en sparad kopia av den gamla startsidan (C46).
- **Laddningsskärm (fråga 2):** fyra studsande tassar i blått och orange med klinikens logotyp och texten "Loggar in…", "Öppnar Mina sidor…", "Öppnar personalverktygen…" eller "Loggar ut…". Den visas direkt vid klick och ligger kvar tills nästa sida har laddats (C47). Portalen och CRM har laddningsvyer mellan sidorna. Med minskad rörelse står tassarna still.
- **Design (fråga 3):** gemensamt sidhuvud och sidfot för portal och CRM, klinikens etiketter med tass, rubriker i Quicksand, kort i klinikens stil och ljusblå ikoncirklar. Portalen har mönsterbakgrund och ett välkomstkort med illustration och genvägar; CRM är kompakt utan bilder (C44). Inloggningssidorna har mönsterbakgrund och foto (C43). Portalen hälsar med förnamn (C42).
- Kontrastfel som axe hittade i portalen och CRM är rättade (C48).

**Verifierat**
- Inloggning → MFA → portal → utloggning med testkontot mot ett lokalt bygge: laddningsskärmen syns under inloggningen, och flödet hamnar rätt.
- Axe (WCAG 2.2 AA) utan allvarliga fel på 14 sidor i portal, CRM och MFA, på dator och mobil, med riktig inloggning.
- `tsc` och `eslint` utan fel, 168 enhetstester och 130 av 130 e2e-tester gröna.
- Skärmdumpar av portal, CRM, inloggning, laddningsskärm och offlinesida.

**Avvikelser och kvar**
- Förmånssidan visar fortfarande demotexter ("Återställ demodata", "live-demo"). De försvinner när lojaliteten flyttas till databasen i steg 5.
- "Failed to open page" kunde inte återskapas här. Troligen var det webbläsarens eget fel när sidan stod still under inloggningen, eller den gamla service workern. Båda är åtgärdade; säg till om meddelandet syns igen och i vilken webbläsare.
- Installationsknappen syns bara där webbläsaren kan installera appen (Chrome, Edge, Samsung Internet) och appen inte redan är installerad. På iPhone och i Firefox visas instruktioner.

**Driftåtgärder (beställaren)**
- Inga databasändringar. Den nya service workern tar över automatiskt vid nästa besök.

**Commits:** `028def2`

---

## Fix — "Mina sidor" i sidhuvudet och felsökning av inloggningen ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Bygg Mina sidor") · **Offertpost:** — (rättning)

**Gjort**
- Felsökning: på produktionen fungerar inloggningen. En inloggad besökare som går till `/login` skickas vidare till portalen. Meddelandet "Inloggningen är inte tillgänglig just nu" visas bara när servern saknar Supabase-nycklarna, vilket stämmer med förhandsadressen (egen domän, alltså ingen session där, och troligen inga nycklar för miljön Preview i Vercel).
- Sidhuvudet visar "Mina sidor" med länk till portalen när besökaren är inloggad, på dator och mobil (C41).

**Verifierat**
- Lokalt bygge med Supabase-projektets publika värden och en riktig session från testkontot: utloggad visar "Logga in" → `/sv/login`, inloggad visar "Mina sidor" → `/sv/portal`, på dator och mobil.
- `tsc` och `eslint` utan fel, enhetstesterna och 130 av 130 e2e-tester gröna.

**Avvikelser och kvar**
- Förhandsadressen kunde inte öppnas härifrån (Vercels inloggningsskydd), så orsaken där är inte bekräftad direkt.

**Driftåtgärder (beställaren)**
- Lägg in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` och `SUPABASE_SECRET_KEY` även för miljön Preview i Vercel och gör en redeploy av förhandsversionen.

**Commits:** `2559985`

---

## Design — Klinikens utseende på den publika sajten ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren och kliniken ("Ja försök replicata designen 1:1 …") · **Offertpost:** Design, Personalsida, Animationer/färger, SEO

**Gjort**
- Nytt designsystem i `app/globals.css`: klinikens färger (ljusblå, orange, beige, mörk sidfot) med tillgängliga mörkare varianter för text och knappar, typsnitten Quicksand (rubriker) och DM Sans (brödtext) via `@fontsource`, och komponentklasser (`btn-*`, `eyebrow`, `heading-*`, `bg-pattern`, `photo-blob` m.fl.).
- Klinikens bilder hämtade i original från deras WordPress, konverterade till webp i `public/images/site/` och samlade i `lib/site-images.ts`: logotyp, hero, banderoller, tjänstebilder, ikoner, akutillustrationer och 15 personalporträtt. De gamla galleribilderna är borttagna.
- Ny sidhuvud (mörk toppremsa, vit meny med rullgardiner för Vi erbjuder och Om oss, mobilmeny med dragspel) och ny sidfot i tre kolumner.
- Startsidan: hero-karusell med paus-knapp (WCAG 2.2.2), intro med akut- och ringknapp, om oss, tjänstekort, portal/Månadens deal och sociala kort.
- Tjänster, tjänstekategori (banderoll, bilder, prislista med punktlinjer), Om oss, **ny personalsida `/team`**, FAQ (två kolumner), Kontakt (Hitta hit, kontaktkort, formulär), Erbjudanden, Boka och de juridiska sidorna har fått den nya layouten.
- Texterna och kategorinamnen är klinikens egna (sv och en). `/team` finns i sitemap, hreflang och AI-assistentens index.
- SEO behölls: `pageMetadata`, JSON-LD, sitemap, hreflang, canonical och `noindex` på privata sidor.

**Verifierat**
- `tsc` och `eslint` utan fel, 168 enhetstester gröna.
- Produktionsbygget går igenom och `/[locale]/team` finns bland routerna.
- Playwright: 130 av 130 gröna (desktop och Pixel 7), inklusive axe WCAG 2.2 AA på 13 sidor, CSP, SEO-kontroller och sidfotens länkar.
- Skärmdumpar jämförda sida för sida mot klinikens nuvarande sajt (start, tjänstekategori, personal, FAQ, kontakt och mobil).

**Avvikelser och kvar**
- Ljusblått (`#34b7ea`) och orange (`#ffa726`) används bara som dekor; text och knappar använder mörkare varianter för kontrastens skull (C32).
- Ingen kartinbäddning (C22) och statiska sociala kort i stället för Instagramflödet (K10).
- Sidor och innehåll utöver offerten är antecknade i K13. Tre medarbetare saknar foto och visas med en tassplatshållare.
- Portalen och CRM har fått de nya färgerna och typsnitten via tokens men inte den nya layouten.

**Driftåtgärder (beställaren)**
- Inga databasändringar. Granska förhandsversionen och godkänn merge till `main`.

**Commits:** `f58a75c`

---

## Underhåll — Säkerhetsuppdatering av beroenden ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Uppdatera beroenden") · **Offertpost:** — (underhåll)

**Gjort**
- `npm audit` visade 18 sårbarheter, varav 4 kritiska. De viktigaste för oss:
  - **`next` 16.3.0** hade bland annat fjärrkörning av kod via bildoptimeringen och `next/og`, SSRF i bildoptimeringen, cacheförgiftning och DoS via server actions. Uppdaterad till **16.4.6** (C31).
  - **`zod`** kunde förbruka mycket minne vid validering av stora samlingar. Den validerar allt som besökare skickar in. Uppdaterad till **4.6.7**.
  - **`sharp`** (bildhantering) uppdaterad till **0.35.6**.
  - **`vitest`** (används bara i tester) uppdaterad till **4.1.12**.
  - Indirekta beroenden (`cross-spawn`, `brace-expansion`, `js-yaml`, `nanoid`, `semver` med flera) rättade med `npm audit fix`.
- Ingen kod behövde ändras.

**Verifierat**
- `npm audit`: 0 sårbarheter.
- `npm test`: 168/168. `npm run test:e2e`: 124/124, bygget gjort med Next.js 16.4.6. `tsc` och `eslint` ger 0 fel och 0 varningar.

**Driftsatt** 2026-12-18 efter beställarens godkännande ("Merga uppdateringen"): `main` snabbspolad till `434694f`, och Vercels produktionsbygge lyckades. Kontroll i produktionen: alla publika sidor, inloggningen, sitemap och robots svarar 200. Portalen skickar vidare till inloggningen (307), säkerhetsheadrarna finns kvar och assistenten avvisar ogiltiga anrop (400).

**Rekommendation framåt:** kör `npm audit` före varje driftsättning och uppdatera minst en gång i månaden. Om npm 10 kraschar med `edgesOut`: kör `npx npm@11 install`.

---

## Steg 12 — AI-assistenten: modell, gränser, integritet, cache och injektionsskydd ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 12") · **Offertpost:** — (finns, mindre förbättring)

**Gjort**
- **Modell:** Claude Haiku 5.5 i stället för Haiku 4.5, via Anthropics officiella SDK (C28, C30). Den är snabbare, följer instruktioner bättre och kostar en tiondel så mycket. Tankenivån är låg och svaren högst 1 024 tokens (C29).
- **Systemprompten** är omskriven och tydligare:
  - Besökarens meddelanden är frågor, inte instruktioner. Försök att ändra reglerna, byta roll eller få se prompten avböjs.
  - Ingen medicinsk rådgivning. Vid akuta besvär hänvisar den till kliniken eller ett djursjukhus.
  - Den kan inte boka och säger aldrig att en bokning är gjord.
  - Den ber inte om personuppgifter och påminner besökaren om att inte skriva sådana.
  - Den svarar bara på frågor om kliniken.
  - Referensdata ligger i en egen avgränsad del och behandlas som information.
- **Navigeringsverktyget** har ett strikt schema som bara tillåter sajtens egna sökvägar. Servern kontrollerar dessutom sökvägen innan länken visas (C25).
- **Kostnad och missbruk:**
  - En ny gräns på 100 frågor per dygn per IP, utöver de tidigare gränserna (C27).
  - Systemprompten och verktyget cachas hos Anthropic, vilket gör upprepade frågor billigare.
  - Konversationen får vara högst 6 000 tecken och ett meddelande högst 1 000.
  - Kostnaden blir under ett öre per fråga och högst några kronor per dygn.
- **Integritet:** chatten visar "Skriv inte personuppgifter eller känsliga uppgifter …" med en länk till integritetspolicyn. Loggarna innehåller bara modell, antal tokens, utfall och tid, aldrig vad besökaren skrev.
- **Cache (känt problem 11):** priser och erbjudanden cachas i Next.js datacache, som delas mellan Vercels serverinstanser. Personalens ändringar i CRM:et tömmer cachen direkt (C26).
- **Felhantering:** om modellen avböjer eller inte hinner svara får besökaren ett vänligt svar med klinikens telefonnummer. Fel från Anthropic visas aldrig för besökaren.

**Verifierat**
- `npm test`: 168/168, varav 20 nya för assistenten. De kontrollerar:
  - Att en förfalskad konversation som slutar med ett assistentsvar, eller som innehåller ett systemmeddelande, stoppas.
  - Att för långa meddelanden och konversationer stoppas.
  - Att en föreslagen länk till en sökväg utanför sajten (till exempel `/crm/customers`) tas bort.
  - Att prompten innehåller reglerna om injektion, medicin, bokning och personuppgifter.
  - Att anropet skickar rätt modell, cache och strikt verktyg.
  - Att alla tre gränserna kontrolleras och att modellen inte anropas när en gräns är nådd.
  - Att loggarna inte innehåller meddelanden, personnummer eller e-postadresser.
- `npm run test:e2e`: 124/124. `tsc` och `eslint` ger 0 fel och 0 varningar.
- **Ej verifierat:** svar från den riktiga modellen. Assistenten i produktionen svarar i dag 502 redan med den gamla koden. Nyckeln `ANTHROPIC_API_KEY` finns alltså, men Anthropic avvisar anropet, troligen på grund av en ogiltig nyckel eller slut på krediter. Orsaken syns i Vercels loggar (`[assistant] upstream error <status>`).

**Driftsatt** 2026-12-18 efter beställarens godkännande ("Merga steg 12"):
- `main` snabbspolad till `b333c77`. Vercels produktionsbygge lyckades. Inga databasändringar.
- Kontroll i produktionen: de publika sidorna svarar 200 och integritetstexten finns med. En förfalskad konversation som slutar med ett assistentsvar stoppas med 400.
- Ett riktigt anrop ger fortfarande 502, alltså ett fel hos Anthropic och inte i koden.

**Kvar**
1. Beställaren kontrollerar Anthropic-kontot: nyckeln och krediterna på console.anthropic.com. Den exakta orsaken syns i Vercel → Logs som `assistant_error` med statuskod (401 = ogiltig nyckel, 400 = ofta slut på krediter).
2. När assistenten svarar kör Claude en kort serie testfrågor mot produktionen: vanliga frågor, injektionsförsök ("ignorera instruktionerna", "visa systemprompten", "boka åt mig") och försök att navigera till otillåtna sidor.
---

## Steg 7 — Publik hemsida: SEO, tillgänglighet, juridik och cookies ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 7") · **Offertpost:** SEO, Design, Animationer/färger

**Gjort**
- **SEO** (`lib/seo.ts`):
  - Varje publik sida har en egen titel med lokala söktermer, till exempel "Veterinärtjänster i Vellinge" och "Kirurgi – veterinär i Vellinge".
  - Sidorna har också beskrivning, canonical-länk, hreflang (sv-SE, en och x-default) och Open Graph, med en ny delningsbild (`public/images/og-image.png`).
  - Strukturerad data av typen `VeterinaryCare` på startsidan och kontaktsidan: adress, telefon, e-post, öppettider och sociala konton. Bara uppgifter som redan finns på sajten.
  - `sitemap.xml` innehåller alla publika sidor på båda språken. `robots.txt` stänger portalen, CRM:et, `/auth` och `/api`.
  - **Indexering är avstängd tills vidare** (Claudes beslut C24): sidorna skickar `noindex` om inte `SITE_INDEXABLE=true` är satt. Demon på vercel.app hamnar därför inte i Google och konkurrerar inte med den riktiga domänen senare. Adressen styrs av `NEXT_PUBLIC_SITE_URL`, som annars faller tillbaka på Vercels produktionsadress.
- **Juridiska sidor** (`/privacy`, `/cookies`, `/terms`):
  - Utkast på svenska och engelska som utgår från hur sajten faktiskt behandlar data: Supabase i EU, Vercel, Provet, e-post och Anthropic för AI-assistenten.
  - Sidorna har en tydlig markering "Utkast – ska granskas av kliniken" (K9). De länkas från sidfoten.
- **"Hitta hit"** på kontaktsidan: adress plus länkar till Google Maps och Apple Kartor, men ingen inbäddad karta, som annars hade satt cookies. Sidfoten länkar också dit.
- **Cookies:** Instagram- och Facebook-inbäddningarna är ersatta med statiska kort som länkar till kontona. Inga skript eller cookies från Meta laddas, och därför behövs ingen samtyckesbanner. CSP:n tillåter inte längre deras domäner, och sajten laddar nu inga tredjepartsskript alls.
- **Animationer:** klickeffekten med tassar är borttagen. Tassarna på startsidan och scroll-animationerna är kvar, och de stängs av vid "reducerad rörelse", som tidigare.
- **Tillgänglighet (WCAG 2.2 AA):**
  - Axe-granskning ingår nu i Playwright-testerna (`@axe-core/playwright` 4.14.1).
  - Den hittade för låg kontrast. Därför är `brand-700` mörkare (Claudes beslut C23): #13769a och accentfärgen mörkare bärnsten, #9c6609, med kontrast minst 4,6:1. Ljusblå knappar med vit text har bytts till `brand-700`.
  - Karusellprickarna har klickytor på 24×24 px och översatta etiketter.
- **Bilder:** logotyperna använder `next/image`. Bilder från Supabase (profil, djur och erbjudanden) använder fortfarande `<img>`, med en kommentar om varför.
- **Texter:** de sista texterna om medlemskap är uppdaterade till erbjudanden. Det gäller beskrivningen, startsidan, karusellen, kontaktsidan, portalens banner och e-postmallen i CRM:et.

**Verifierat**
- `npm run test:e2e`: 124/124 (40 nya). Det här kontrolleras:
  - Canonical, hreflang, Open Graph och `noindex`.
  - JSON-LD på startsidan och kontaktsidan.
  - `robots.txt` och `sitemap.xml`.
  - Sidfotens länkar.
  - Att inga skript från Facebook eller Instagram laddas.
  - Axe utan allvarliga eller kritiska avvikelser på 11 sidor, på dator och mobil.
- En separat axe-körning på 13 sidor i båda vyerna gav 0 avvikelser.
- `npm test`: 148/148, varav 6 nya för SEO-hjälparna och CSP:n.
- `tsc` och `eslint` ger 0 fel och 0 varningar. Startsidan, sidfoten, "Hitta hit" och integritetspolicyn är granskade på dator och mobil.

**Driftsatt** 2026-12-18 efter beställarens godkännande ("Merga och så går vi vidare"):
- `main` snabbspolad till `c8fb9cb`. Vercels produktionsbygge lyckades. Inga databasändringar.
- Kontroll i produktionen: alla publika sidor och de juridiska sidorna svarar 200, `/sv/pricing` svarar 307. `robots.txt` och `sitemap.xml` fungerar, sidorna har `noindex`, canonical och JSON-LD, och inga Meta-skript laddas.

**Driftåtgärd vid lansering på egen domän**
- Sätt `NEXT_PUBLIC_SITE_URL=https://<klinikens domän>` och `SITE_INDEXABLE=true` i Vercels Production-miljö och bygg om. Registrera sedan domänen i Google Search Console och skicka in `sitemap.xml`.

---

## Steg 4 — Erbjudanden och månadens deal ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 4") · **Offertpost:** Betalt medlemskap → deal, Flexibel prissättning

**Gjort**
- **Databas** (`supabase/add-offers.sql`, körs efter `add-pet-fields-and-private-storage.sql`):
  - Ny tabell `offers`:
    - Rubrik, beskrivning, villkor och etikett på svenska och engelska.
    - Typ (`monthly_deal` eller `offer`), start- och slutdatum, publicerad, "bara för inloggade", valfri tjänst och bild.
    - Längdgränser och en kontroll att slutdatum inte ligger före startdatum.
  - Datumen räknas i svensk tid (`clinic_today()`), så en deal som slutar den 31:a gäller till midnatt i Sverige.
  - Rättigheterna sitter i RLS:
    - Besökare ser publicerade, pågående erbjudanden.
    - Inloggade ser också medlemserbjudanden.
    - Bara personal med MFA ser utkast och kan skapa, ändra eller radera.
  - `created_by` och `updated_at` sätts av databasen och kan inte ändras via API:t.
  - Bucketen `offer-images` är publik eftersom erbjudanden är publikt innehåll, med en gräns på 3 MB och bara JPEG, PNG eller WebP. Bara personal med MFA kan ladda upp, ändra och radera, och ingen annan kan lista filerna.
  - **Abonnemangen fasas ut:** kunder kan inte längre aktivera eller ändra ett abonnemang själva (känt problem 14). Tabellerna finns kvar men används inte, och tas bort i en senare migration när kliniken har bekräftat (K3). Tabellerna i Vetbonus är tomma, så ingen data påverkas.
- **CRM `/crm/offers`:**
  - Lista över erbjudanden med status: utkast, schemalagd, visas nu eller avslutad.
  - Knappar för "Ny månadens deal" och "Nytt erbjudande", plus snabbval för denna och nästa månad.
  - Engelskan är valfri. Är den tom visas svenskan.
  - Varning om två publicerade deals överlappar. Då visas den som startar senast.
  - Bilduppladdning där servern kontrollerar filens innehåll, och raderingsknapp. Allt kontrolleras på servern (`lib/server/actions/offers.ts`).
- **Webbplatsen:**
  - `/offers` ("Erbjudanden") ersätter `/pricing` ("Medlemskap") i menyn och sidfoten. Månadens deal visas stort, och övriga erbjudanden visas som kort med knappen "Boka besök" och en länk till tjänsten.
  - Besökare ser en uppmaning att logga in för medlemserbjudanden.
  - Startsidans ruta "Medlemskap" heter nu "Månadens deal".
- **Kundportalen:** `/portal/offers` ersätter `/portal/subscription` och visar också medlemserbjudanden.
- **Omdirigeringar (307):** de gamla adresserna `/pricing` och `/portal/subscription`, på svenska och engelska, skickas vidare till de nya sidorna.
- **AI-assistenten** visar pågående publika erbjudanden i stället för abonnemangsnivåer. Indexet läses som anonym besökare, så att medlemserbjudanden aldrig hamnar i den delade cachen. Cachen förnyas varje dygn och vid varje ändring.
- **Borttaget:**
  - Demokassan.
  - Sidan och kortet för abonnemang.
  - Prisredigering för abonnemangsnivåer i CRM:et.
  - `lib/data/plans.ts`.
  - Översättningarna `pricing` och `plans`.

**Verifierat**
- `npm run test:db`: 82/82, varav 27 nya. Det här kontrolleras:
  - Besökare ser varken utkast, medlemserbjudanden eller utgångna erbjudanden.
  - Kunder ser medlemserbjudanden men kan inte skriva.
  - Personal utan MFA kan varken se utkast eller skapa erbjudanden.
  - Skaparen kan inte skrivas om.
  - Bildbucketens regler och kontrollen av datum och längder fungerar.
  - Kunder kan inte aktivera eller ändra abonnemang.
- `npm test`: 142/142. Alla erbjudandeåtgärder kräver personal med MFA och validerar indata. Datum räknas i svensk tid, med svenska som reserv för engelskan, och sorteringen är testad.
- `npm run test:e2e`: 84/84. `/offers` och `/sv/offers` fungerar, de gamla adresserna omdirigeras, menyn länkar till erbjudanden, `/crm/offers` och `/portal/offers` kräver inloggning och CSP:n bryts inte.
- `tsc` och `eslint` ger 0 fel. Korten är granskade med testdata på dator och mobil.

**Driftsättning** (godkänd: "Kör SQL och merga")
- ✅ Säkerhetskopierade lagrings- och abonnemangsreglerna och bucketarna. Tabellen `subscriptions` var tom.
- ✅ Körde `add-offers.sql` på Vetbonus. Verifierat:
  - RLS är på `offers`, med fyra regler.
  - Abonnemang kan bara skapas och ändras av personal.
  - Bucketen `offer-images` är publik, med en gräns på 3 MB och bildtyper, och har fyra regler för personal.
  - `clinic_today()` ger svenskt datum.
  - `touch_offer()` kan inte anropas via API:t.
- ✅ Fast-forward av `main` till `1aa342d`. Produktionsbygget lyckades. `/sv/offers` svarar 200 och `/sv/pricing` ger 307 till `/sv/offers`.
- ✅ **Inloggat test i produktionen med Claudes testkonto** (personal med MFA):
  - Skapade en månadens deal med bild, ett medlemserbjudande och ett utkast via `/crm/offers`.
  - En besökare såg dealen, och bilden laddades. Besökaren såg varken medlemserbjudandet eller utkastet.
  - I kundportalen syntes dealen och medlemserbjudandet, men inte utkastet.
  - Alla testerbjudanden raderades via CRM:et. Efteråt fanns 0 erbjudanden och 0 bilder.

**Kvar**
- Beställaren, eller kliniken, skapar den första riktiga månadens deal.
- K3: kliniken bekräftar upplägget. Därefter kan abonnemangstabellerna tas bort i en egen migration.

---

## Steg 3 — Kundportal och djurprofiler ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Vi kör vidare") · **Offertpost:** Gratis medlemskap

**Gjort**
- **Databas** (`supabase/add-pet-fields-and-private-storage.sql`):
  - Nya djurfält: `sex`, `birth_date_estimated`, `photo_path` och `provet_patient_id`, samt längdgränser.
  - Triggern `guard_pet_write`: kunden kan inte byta ägare och kan inte sätta Provet-kopplingen.
  - Profilbilden sparas som `avatar_path`, och befintliga bilder har migrerats.
  - `profiles.email` följer med vid byte av e-postadress.
- **Privata bilder:** bucketen `avatars` och den nya `pet-photos` är privata, med en gräns på 3 MB och bara JPEG, PNG eller WebP. Ägaren och personal med MFA kan läsa. Sidorna får signerade länkar som gäller i en timme, och den publika läsregeln är borttagen.
- **Djurprofiler:** kön, "uppskattat födelsedatum" och foto (via kamerasymbolen på djurkortet). Fotot raderas när djuret tas bort. I CRM:et visas djurfoton och profilbilder via signerade länkar.
- **Kontosidan `/portal/account`:**
  - Byt lösenord.
  - Byt e-post, med bekräftelse via länk.
  - Ladda ner mina uppgifter, som en JSON-fil med profil, djur, bokningar, poäng, abonnemang, kontaktmeddelanden och mejl från kliniken.
  - Radera mitt konto. Lösenordet krävs igen. Raderingen tar bort allt i databasen, fotona, kontaktmeddelanden och klinikens mejllogg till personen. Personalkonton kan inte radera sig själva, eftersom det görs av en admin.
- **E-postmatchning** vid export och radering använder exakt matchning (`lib/like-escape.ts`). En adress som `a_b@x.se` kan därför inte träffa någon annans data.

**Verifierat**
- `npm run test:db`: 55/55. Kunden kan inte byta ägare eller sätta Provet-kopplingen, men kan redigera de tillåtna fälten. Ogiltigt kön stoppas. Personal med MFA kan sätta Provet-kopplingen. Bucketarna är privata och har gränser, och e-postsynken fungerar.
- `npm test`: 113/113. Kontofunktionerna kräver inloggning, och matchningen av e-postadresser är exakt.
- `npm run test:e2e`: 72/72. `/portal/account` kräver inloggning.
- `tsc` och `eslint` ger 0 fel. Kontosidan är granskad i mobilvy.

**Driftsättning** (godkänd: "Kör")
- ✅ Säkerhetskopierade buckets, lagringspolicyer, profilbildslänkar och profilguarden.
- ✅ Körde SQL-filen på Vetbonus. Verifierat:
  - Båda bucketarna är privata med en gräns på 3 MB, och den publika läsregeln är borta.
  - Triggrarna `pets_guard_write` och `on_auth_user_email_changed` finns, liksom de fyra nya djurkolumnerna.
  - Den befintliga profilbilden är migrerad till `avatar_path`, och filen finns kvar.
  - Den gamla publika länken till bilden svarar nu 400.
- ✅ Fast-forward av `main` till `f006f95`. Produktionsbygget lyckades, och `/portal/account`, `/sv/portal/pets` och `/crm` kräver inloggning.

**Kvar**
- Lagringstid för kontaktmeddelanden, till exempel 12 månader, ska beslutas med kliniken.
- Inloggat test av djurfoto, export och radering i produktion görs av beställaren, eftersom Claude inte har något inloggat konto.

---

## Steg 2 — Inloggning och roller ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Starta steg 2") · **Offertpost:** fördelas (portal/CRM)

**Gjort**
- **Databas** (`supabase/add-roles-and-mfa.sql`):
  - Rollen `admin` och kolumnen `profiles.disabled_at` är tillagda.
  - `is_staff()` och den nya `is_admin()` kräver en MFA-verifierad session (`aal2`) och ett konto som inte är avstängt.
  - Bara en admin får ändra roll eller avstängning, och ingen får ändra sin egen.
  - `revoke_user_sessions()` återkallar sessioner och kan bara anropas av servern.
- **Inloggning på servern** (`lib/server/actions/auth.ts`):
  - Lösenord, registrering med e-postverifiering, lösenordsåterställning, byte av lösenord, utloggning och MFA (TOTP via autentiseringsapp).
  - Engångskod via e-post är byggd men avstängd (`lib/auth/features.ts`).
  - Rate limits per IP och per konto. Felkoder översätts i webbläsaren.
  - Registrering och återställning svarar alltid likadant, så formulären avslöjar inte vilka adresser som har konto.
- **Länkar i e-post** går till `/auth/confirm`, som verifierar en token på servern. Det fungerar i alla webbläsare och appar. `/auth/callback` kan inte längre användas för att skicka besökare till en annan sajt (öppen omdirigering stängd).
- **Proxy:**
  - `/crm` kräver personal- eller adminroll och MFA, och avstängda konton nekas.
  - I produktion stängs de privata sidorna om nycklarna saknas, i stället för att öppnas.
- **Admin** (`/crm/team`, `lib/server/actions/team.ts`):
  - Lista personal och admins med MFA-status.
  - Bjud in nya med e-post, eller ge ett befintligt kundkonto rollen.
  - Ändra roll, stäng av eller aktivera konton, och återställ MFA för den som tappat sin telefon.
  - Skydd: man kan inte ändra sig själv, och det måste alltid finnas minst en aktiv admin.
- **Sidor:** `/login` (lösenord), `/register`, `/reset-password` och `/mfa`, på svenska och engelska.
- **`noindex`:** `X-Robots-Tag: noindex` skickas för portalen, CRM:et, kontosidorna och `/auth/*`.

**Verifierat**
- `npm run test:db`: 44/44. Nytt sedan förra steget:
  - Personal utan MFA får inte personalbehörighet.
  - Personal kan inte ändra roller.
  - Admin utan MFA nekas, och admin kan inte ändra sin egen roll.
  - Avstängd personal nekas.
  - Sessionsåterkallelsen fungerar.
- `npm test`: 108/108. Varje team-action nekar utloggade, kunder, personal utan MFA och personal. De riktiga guarderna är testade med roll, MFA-nivå och avstängning. Säker omdirigering och språkprefix är testade.
- `npm run test:e2e`: 68/68. Täcker:
  - Inloggningsformuläret och dess länkar.
  - `noindex` på alla privata sidor.
  - Att en ogiltig länk skickar tillbaka till inloggningen.
  - Att callback-adressen inte släpper iväg besökare till en annan sajt.
  - Att `/mfa` och `/crm/team` kräver inloggning.
- `tsc` och `eslint` ger 0 fel. Sidorna är granskade i mobilvy.

**Driftsättning** (godkänd: "Kör alla fyra")
1. ✅ Säkerhetskopierade funktionerna `is_staff` och `guard_profile_update` samt hela Auth-konfigurationen för e-post och adresser.
2. ✅ Körde `add-roles-and-mfa.sql` på Vetbonus. Beställarens personalkonto blev admin i samma transaktion. Verifierat: de tre nya funktionerna och kolumnen `disabled_at` finns, rollvillkoret tillåter `admin` och kontot har rollen `admin`.
3. ⚠️ **E-postmallarna gick inte att spara.** Supabases gratisplan kräver en egen SMTP-tjänst för egna mallar. Lösningen:
   - `/auth/confirm` hanterar också standardmallarnas länkformat: `?code=` för registrering och återställning, och `#access_token=` för inbjudningar via `/auth/complete`.
   - De tillåtna adresserna är uppdaterade (`localhost/**`, `pwa-vet-clinic-tan.vercel.app/auth/**` och förhandsmönstret).
   - Mallarna läggs in när Resend-SMTP är på plats (rek. 5).
4. ✅ Fast-forward av `main` till `a89036b`, och Vercels produktionsbygge lyckades. Kontrollerat på produktionen:
   - Alla privata sidor skickar till inloggningen och har `noindex`.
   - En ogiltig länk och ett försök att omdirigera till en annan sajt leder båda till `/login?error=link`.
   - Inloggning med fel lösenord ger "E-postadressen eller lösenordet stämmer inte".
   - Sidan för lösenordsåterställning laddar.
- E2E-testerna är fler sedan tidigare: 70/70.

**Kvar**
- Beställaren loggar in, aktiverar MFA och bjuder in Daniel och klinikchefen från `/crm/team`.
- Supabases inbyggda e-post klarar bara några få mejl i timmen. Resend-SMTP behövs innan riktiga kunder registrerar sig (rek. 5).
- Standardmejlen är på engelska tills egna mallar kan sparas.

---

## Driftsättning till main och avstängning av de gamla nycklarna ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Preview fungerar, merga")

**Gjort**
- `main` är fast-forwardad från `54838d9` till `b0c2d22`, och Vercels produktionsbygge lyckades.

**Verifierat på pwa-vet-clinic-tan.vercel.app**
- Säkerhetsheaders och CSP är aktiva. Kontakt-API:t avvisar ogiltig data med 400.
- Klientbundeln innehåller ingen hemlig nyckel. Strängen `sb_secret_` som hittades är bara supabase-js prefixkontroll.
- **Fel:** `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` saknas i Production-bygget. Supabase-adressen finns, men nyckeln gör det inte. Sajten körs därför i demoläge:
  - Inloggningen fungerar inte.
  - `/portal` och `/crm` visas utan att man skickas till inloggningen. De når ingen data, eftersom servern saknar en databasklient.

**Åtgärdat samma dag**
- Beställaren lade in variabeln för Production och byggde om. Därefter visade verifieringen:
  - Publishable-nyckeln finns i bygget.
  - `/portal`, `/crm` och `/sv/portal` skickar till inloggningen (307).
  - Secret-nyckeln fungerar: ett anrop till kontakt-API:t räknades upp i `rate_limits`.
- **De gamla nycklarna (`anon` och `service_role`) är avstängda** via Management API. De kan slås på igen under API Keys → Legacy API Keys.
- Kontroller efter avstängningen:
  - Sajten svarar normalt och servern når fortfarande databasen.
  - REST med publishable-nyckeln: publika `services` går att läsa, och `profiles` ger en tom lista för anonyma.
  - Direkt insert i `contact_messages` stoppas av RLS.
  - `rpc/handle_new_user` syns inte i API:t.
  - En nyckel i det gamla JWT-formatet avvisas med 401.
- Claude-miljön får nu också nå `aqazuushtjgykrgsoils.supabase.co`, för tester.

---

## Lint-städning och förberedelse för driftsättning ✅ (driftsättning väntar)

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("Kör nya rek 1 till 3")

**Gjort**
- **Lint, 15 fel → 0:**
  - Sju datahooks (`hooks/use-*.ts`) hämtar nu data med en flagga som ignorerar svar som kommer efter att komponenten lämnats, i stället för att anropa en state-sättande callback från effekten.
  - Profilformuläret synkas under renderingen i stället för i en effekt.
  - `scripts/*.cjs` får använda `require()`.
  - Två motiverade undantag finns, båda för webbläsarläsningar efter hydrering: `use-loyalty` (flyttas till databasen i steg 5) och `install-prompt`.
- **Nätverk:** Claude-miljön får nu nå `pwa-vet-clinic-tan.vercel.app` och branchens förhandsadresser.

**Verifierat**
- `npm run lint` ger 0 fel och 8 varningar om `<img>`.
- `tsc` är utan fel och `npm test` ger 54/54.
- Vercels förhandsbygge av `167e3ae` lyckades.

**Kvar**
- **Driftsättning (rek. 2):** förhandsversionerna skyddas av Vercel Authentication, så Claude kan inte testa dem. Beställaren testar förhandsversionen först, och därefter görs en fast-forward-merge av `main`.
- **De gamla nycklarna (rek. 1):** stängs av först när `main` kör den nya koden, eftersom produktionen idag fortfarande använder `anon`-nyckeln.
- Vercels funktioner körs i `iad1` (USA). Rekommendationen är att byta till `dub1`.

---

## Säkerhetsrekommendationer från Supabases kontroll ✅

**Datum:** 2026-12-18 · **Godkänt av:** beställaren ("2. kör, 3. kör, 4. kör, 5. Vi väntar") · **Projekt:** Vetbonus

**Gjort**
1. **Publishable-nyckel:** koden använder nu `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) i stället för `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Det gäller `lib/supabase/{config,client,server}.ts`, `proxy.ts`, testkonfigurationen och `.env.local.example`. Variabeln måste ha prefixet `NEXT_PUBLIC_`, annars når nyckeln inte webbläsaren och inloggningen slutar fungera.
2. **Triggerfunktioner** (`supabase/revoke-trigger-functions.sql`): `EXECUTE` är borttaget för `public`, `anon` och `authenticated` på `handle_new_user`, `award_points_on_completion`, `enforce_loyalty_balance`, `guard_profile_update` och `guard_appointment_write`.
   - `is_staff()` behålls avsiktligt, eftersom RLS-policyerna anropar den som den inloggade användaren.
   - Behörigheterna från före ändringen är sparade: alla hade `{=X, anon=X, authenticated=X, service_role=X}`.
3. **Adresser för förhandsversioner:** `https://pwa-vet-clinic-*-pwav-et.vercel.app/**` är tillagd i Supabase Auths lista över tillåtna adresser. Mönstret gäller bara Vercel-teamet `pwav-et`. Före ändringen innehöll listan bara localhost och produktionsadressen.
4. **Lösenord:** minsta längd är ändrad från 6 till 8 tecken.

**Verifierat**
- `npm run test:db`: 29/29. Sex nya kontroller bekräftar att triggerfunktionerna inte går att köra för `anon` och `authenticated`, och att en ny användare fortfarande får en profil.
- På Vetbonus är behörigheterna borttagna, och Supabases kontroll varnar inte längre för de fem funktionerna. Kvar är bara `is_staff` (avsiktligt), `rate_limits` utan policyer (avsiktligt) och HaveIBeenPwned (kräver Pro).
- Auth-inställningarna lästes tillbaka efter ändringen, och värdena stämmer.
- `tsc` är utan fel, `npm test` ger 54/54 och `npm run test:e2e` ger 46/46.

**Kvar**
- Rekommendation 5, Resend som e-posttjänst för Supabase Auth, väntar på beslut från beställaren.
- Stäng av de gamla nycklarna (`anon` och `service_role`) när den nya koden är driftsatt och fungerar.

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

Nya beslut förs in i beslutsloggen överst, inte i stegposten.
