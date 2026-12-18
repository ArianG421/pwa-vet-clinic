# Workshop med Öresunds Veterinärklinik

Underlag för mötet med kliniken. Dokumentet visar vad som är klart, vad som återstår och vilka frågor kliniken behöver svara på för att arbetet ska kunna gå vidare. Varje fråga har ett förslag på hur den kan ställas, varför vi frågar och vad vi rekommenderar.

**Uppdaterat:** 2026-12-18. Numren inom parentes (K1, K2 …) hänvisar till listan "Att ta upp med kliniken" i [loggboken](loggbok.md), så att svaren kan föras in där efter mötet.

---

## 1. Inledning till mötet

Ett förslag på hur ni kan öppna mötet:

> "Vi har kommit långt med den nya hemsidan. Den har samma utseende som er nuvarande sida. Kunderna kan logga in och lägga in sina djur, och personalen har ett eget verktyg för kunder, erbjudanden, blogg och priser. För att komma vidare behöver vi ert besked i några frågor. De flesta handlar om vad ni vill erbjuda era kunder, och några om avtal och vem som äger vad. Vi har ett förslag på varje punkt, så ni behöver inte ha svaren förberedda."

## 2. Det här är klart

Det kan vara bra att visa detta först, gärna direkt på hemsidan.

- **Den publika hemsidan** med klinikens utseende, bilder och texter. Den har tjänster, om oss, personal, frågor och svar, kontakt, "Inför ett besök", butik, remiss och en blogg med de tre inläggen från dagens sida. Sidan fungerar på svenska och engelska och är byggd för att synas bra på Google.
- **Mina sidor för kunderna.** Kunden skapar ett konto, lägger in sina djur med bild och ser klinikens erbjudanden. Kunden kan också ladda ner eller radera sina uppgifter, som dataskyddsreglerna (GDPR) kräver.
- **Personalens verktyg (CRM).** Personalen ser kunder och förfrågningar från kontaktformuläret och kan skicka e-post. De skriver interna anteckningar om kunder och djur, ändrar priser och lägger in månadens erbjudande och blogginlägg.
- **Säkerhet.** Personalen loggar in med en kod från mobilen (tvåstegsverifiering) och loggas ut automatiskt efter 30 minuter utan aktivitet. En logg visar vem i personalen som gjort vad. Kunder ser bara sina egna uppgifter.
- **Installera som app.** Hemsidan kan läggas på mobilens hemskärm och fungerar då som en app.
- **AI-assistenten** på hemsidan hjälper besökare att hitta rätt sida.

## 3. Det här återstår

Sagt enkelt finns fyra saker kvar.

1. **Bokning, journal och påminnelser via Provet.** Kunden ska kunna boka, se sina besök och vaccinationer och få påminnelser. Allt detta hämtas från Provet, ert journalsystem, och vi behöver veta vad Provet tillåter.
2. **Att personalen själv kan ändra hemsidan.** Idag ändrar vi öppettider, frågor och svar och personalsidan åt er. Nästa steg ger personalen ett enkelt verktyg för det och en produktlista för butiken.
3. **Råd och poäng till kunderna.** Råd i Mina sidor anpassade efter kundens djur, och ett poängprogram för lojala kunder.
4. **Lansering.** Konton och avtal i klinikens namn, egen e-postavsändare, granskning av juridiska texter och en sista kontroll av säkerhet och prestanda.

---

## 4. Frågorna till kliniken

Frågorna är ordnade efter hur mycket de blockerar arbetet. De första behövs för att vi ska kunna fortsätta, de sista kan vänta.

### A. Bokning och journal via Provet (K5, K6)

**Varför:** bokning, besökshistorik och vaccinationspåminnelser bygger på Provet. Innan vi vet vad Provet tillåter kan vi inte bygga den delen.

**Så kan ni fråga:**

> "Kan ni be er kontakt på Provet om svar på några frågor? Vi skriver gärna ihop dem i ett mejl som ni kan vidarebefordra."

Frågorna till Provet, att skicka vidare:
1. Kan bokningen läggas in direkt på hemsidan, och kan den visas på svenska i klinikens färger?
2. Hur får kunden sin bokningsbekräftelse, via e-post eller sms?
3. Finns det ett sätt (API) för hemsidan att hämta en kunds kommande och tidigare besök och vaccinationer?
4. Har Provet egna vaccinationspåminnelser, eller ska hemsidan skicka dem?
5. Kostar kopplingen något extra, och behövs ett särskilt avtal?

**Fråga till kliniken själv (K6):**

> "När en kund loggar in, vad ska den kunna se om sitt djur? Bara bokade och tidigare besök, även vaccinationer, eller också recept och journalanteckningar?"

**Vår rekommendation:** börja med besök och vaccinationer, men inga journalanteckningar. Journalanteckningar är känsliga uppgifter. De kräver mer skydd och kan vara svåra att förstå utan veterinärens förklaring.

### B. Ägande, avtal och kostnader (K7, K8)

**Varför:** kliniken ska äga sin hemsida och sina kunduppgifter. Kontona för drift och databas ska stå på kliniken, inte på oss.

**Så kan ni fråga:**

> "Hemsidan behöver två tjänster för att fungera: en som visar hemsidan och en som sparar kunduppgifterna. Vi föreslår att kontona står i klinikens namn och att vi bjuds in för att sköta dem. Då äger ni allt, även om ni byter leverantör i framtiden. Går det bra, och vem på kliniken ska stå som ägare?"

**Kostnader att nämna:**
- Drift av hemsidan (Vercel Pro): cirka 20 USD per månad.
- Databas med dagliga säkerhetskopior och kontroll av läckta lösenord (Supabase Pro): cirka 25 USD per månad.

**Vår rekommendation:** båda betalplanerna från lanseringen. Gratisplanen har inga säkerhetskopior som vi själva kan återställa från. Det är den viktigaste skillnaden för en verksamhet med kunduppgifter.

**Avtal (K8):** kliniken behöver teckna personuppgiftsbiträdesavtal med tjänsterna som hanterar kunduppgifter. Det är ett standardavtal som godkänns med ett klick i varje tjänst.

> "Enligt dataskyddsreglerna ansvarar kliniken för kundernas uppgifter. Därför behöver kliniken godkänna ett standardavtal hos varje tjänst vi använder. Vi visar var och hjälper till, det tar några minuter."

### C. Domän och e-post (K1)

**Varför:** idag skickas inloggningsmejl från en allmän avsändare, på engelska och bara några få per timme. Med klinikens egen domän kan mejlen komma från till exempel `info@oresundsveterinarklinik.se`, på svenska.

**Så kan ni fråga:**

> "Vem har hand om er domän, oresundsveterinarklinik.se? Vi behöver lägga in några inställningar där så att mejlen från hemsidan kommer från er adress och inte hamnar i skräpposten. Den nya hemsidan ska också flyttas till samma adress när vi lanserar."

**Vi behöver:** namnet på den som sköter domänen (ofta webbhotellet eller den som byggde dagens sida) och tillgång till domänens inställningar vid ett tillfälle.

### D. Klinikchefens konto och personalens inloggning (K11)

**Varför:** någon på kliniken behöver ett administratörskonto. Admin kan skapa konton för personalen, stänga av konton och se loggen över vem som gjort vad.

**Så kan ni fråga:**

> "Vem ska vara administratör för personalens konton, du som chef eller någon annan? Personalen loggar in med ett lösenord och en kod från en app på mobilen. Vi går igenom det tillsammans vid ett tillfälle, det tar en kvart."

**Vi behöver:** namn och e-post på den som ska vara admin, och en lista över personal som ska ha konto.

### E. Poäng för lojala kunder (K4)

**Varför:** offerten innehåller ett medlems- och poängprogram. Innan bokningen är kopplad till Provet vet hemsidan inte när en kund har varit på besök.

**Så kan ni fråga:**

> "Vill ni att kunder samlar poäng? Tills bokningen är kopplad kan vi ge poäng för saker kunden gör på hemsidan, som att skapa konto, lägga in sitt djur eller använda månadens erbjudande. Senare kan poäng för besök läggas till. Vad ska poängen kunna bytas mot?"

**Vår rekommendation:** poäng för aktiviteter på hemsidan till att börja med. Det kräver inget extra arbete av personalen.

### F. Vad personalen ska kunna ändra själv

**Varför:** nästa byggsteg ger personalen möjlighet att ändra delar av hemsidan utan oss. Vi vill bygga det som faktiskt kommer att användas.

**Så kan ni fråga:**

> "Vilka delar av hemsidan ändrar ni oftast? Till exempel öppettider vid helger, frågor och svar, personalsidan eller produkterna i butiken? Och vem på kliniken kommer att göra ändringarna?"

**Vår rekommendation:** öppettider och avvikande helgtider, frågor och svar, personalsidan och en produktlista för butiken med bild och kategori. Inget köp på nätet, eftersom e-handel inte ingår i offerten.

### G. Månadens erbjudande (K3)

Den här frågan är redan byggd enligt vår rekommendation och behöver bara bekräftas.

> "Vi har ersatt de gamla abonnemangen med 'månadens erbjudande', som personalen lägger in själv. Ett erbjudande kan gälla alla eller bara inloggade kunder. Stämmer det med hur ni vill ha det, och får vi ta bort abonnemangen helt?"

### H. Hur länge uppgifter sparas (K2, K16)

**Varför:** dataskyddsreglerna kräver att uppgifter inte sparas längre än nödvändigt, och att kliniken har bestämt hur länge.

**Så kan ni fråga:**

> "Hur länge vill ni spara meddelanden från kontaktformuläret? Vi föreslår ett år, sedan raderas de automatiskt. Och loggen över vad personalen gjort i systemet, där föreslår vi två år. Den behövs om något behöver utredas i efterhand."

**Vår rekommendation:** kontaktmeddelanden i 12 månader och personalloggen i 24 månader.

### I. Juridiska texter (K9)

> "Vi har skrivit utkast till integritetspolicy, cookieinformation och användarvillkor. Kan någon på kliniken läsa igenom dem och se att de stämmer med hur ni arbetar? Vill ni att en jurist tittar på dem är det också bra."

### J. Uppgifter och bilder vi behöver (K13, K14, K15)

Korta frågor som kan tas i slutet av mötet eller via mejl efteråt.

- **Remisser (K14):**
  > "Remisser skickas idag till vellinge@veterinarkliniken.se. Är det fortfarande rätt adress?"
- **Bildlicenser (K15, K13):**
  > "Några bilder på dagens sida kommer från en bildbank (Adobe Stock). Har kliniken licens för dem, så att vi får använda dem på den nya sidan?"
- **Personalfoton (K13):**
  > "Vi saknar foton på Martina Ljunggren, Ellen Herrlin Vuris och Peter Kanne. Kan ni skicka dem? Är all personal på personalsidan okej med att deras bild visas?"
- **Fler sidor (K13):**
  > "Dagens sida har också en prislista, 'Jobba hos oss', nyhetsbrev och ett Instagramflöde. Vill ni ha dem på den nya sidan? De ingår inte i offerten, så vi gör en separat uppskattning."

### K. Lansering och tidplan

> "När vill ni helst att den nya sidan ska ersätta den gamla? Finns det en period då det passar sämre, till exempel kring helger? Och vill ni testa sidan några veckor med personalen först?"

**Vår rekommendation:** en testperiod på två till tre veckor där personalen använder systemet på riktigt innan kunderna bjuds in. Före lanseringen gör vi en sista kontroll av säkerhet, mobil, tillgänglighet och hastighet. Vi flyttar också sajten till en separat databas för riktiga kunder, skild från den vi testar i.

---

## 5. Efter mötet

Sammanfatta det som bestämts i ett mejl till kliniken, och för in svaren i loggboken. Använd den här checklistan.

| Vad | Från vem | Klart |
|---|---|---|
| Frågorna till Provet vidareskickade (A) | Kliniken | ⬜ |
| Vad kunden ska se om sitt djur (A, K6) | Kliniken | ⬜ |
| Ägare till konton och godkända kostnader (B) | Kliniken | ⬜ |
| Personuppgiftsbiträdesavtal godkända (B) | Kliniken, med vår hjälp | ⬜ |
| Kontaktperson för domänen (C) | Kliniken | ⬜ |
| Admin och lista över personal (D) | Kliniken | ⬜ |
| Poängprogrammet, ja eller nej och hur (E) | Kliniken | ⬜ |
| Vad personalen ska kunna ändra själv (F) | Kliniken | ⬜ |
| Månadens erbjudande bekräftat (G) | Kliniken | ⬜ |
| Lagringstider (H) | Kliniken | ⬜ |
| Juridiska texter genomlästa (I) | Kliniken | ⬜ |
| Remissadress, bildlicenser, foton, fler sidor (J) | Kliniken | ⬜ |
| Önskat lanseringsdatum och testperiod (K) | Kliniken | ⬜ |

## 6. Ordlista

Ord som kan dyka upp på mötet, förklarade enkelt.

- **CRM:** personalens verktyg för kunder, förfrågningar och utskick.
- **Mina sidor (portalen):** kundens inloggade del av hemsidan.
- **Provet:** klinikens journal- och bokningssystem.
- **Tvåstegsverifiering:** inloggning med både lösenord och en kod från mobilen.
- **Domän:** hemsidans adress, oresundsveterinarklinik.se.
- **Personuppgiftsbiträdesavtal:** ett standardavtal om att en tjänst hanterar kunduppgifter enligt dataskyddsreglerna.
- **Säkerhetskopia (backup):** en kopia av alla uppgifter, så att de kan återställas om något går fel.
