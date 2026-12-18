# Frågor och svar — masterprompten

Det här är referensdokumentet för de 12 frågor som ställdes efter genomgången av masterprompten (`Principer.md`), med beställarens svar ordagrant. Varje svar har också en kort tolkning av hur det tillämpas i [genomförandeplanen](genomforandeplan.md).

Om ett svar ändras: uppdatera det här, skriv det nya svaret och datumet under "Senare beslut och förtydliganden" och justera planen.

**Datum:** 2026-12-18 · **Gäller:** offertens avsnitt 2 (195 h). Avsnitt 3, tilläggsmatrisen för e-handel, ingår inte.

---

## Omfattning och prioritet

### 1. Demo eller riktig leverans?
*Gäller masterprompten redan nu, eller först när kliniken har skrivit på offerten?*

> Det ska bli en riktig leverans nu och vi ska bygga vidare på demot så gott det går.

**Tillämpning:** vi bygger vidare på den befintliga koden och skriver inte om från grunden. Masterpromptens krav gäller från och med nu.

### 2. Offerten eller masterprompten?
*Masterprompten kräver mycket som inte finns i offertens 195 timmar. Vilket dokument styr omfattningen, och ska offerten justeras?*

> Nej justera inte offerten, masterprompten är en generall sak. Du ska tänka på alla säkerhetsåtgärder den kräver om vi skulle hamna där. Vi ska dock göra det så säkert som möjligt för en hemsida av denna skalan. Det är inte världens mest seriösa och allvarliga hemsida men vi ska ändå få våran kund säkerstadgat samt deras kunder.

**Tillämpning:** offerten styr omfattningen. Masterprompten är en riktlinje för säkerhet och arkitektur, anpassad efter klinikens storlek. Säkerheten prioriteras i varje steg (se §4 i planen).

### 3. Teknisk genomförandeplan (§26)
*Ska jag ta fram den tekniska genomförandeplanen nu, och som ett delbart dokument?*

> Ja det kan du göra, tänk på att allt vi har pratat om fram tills nu också spelar roll men att vi gör viktiga justeringar.

**Tillämpning:** planen finns i `projektdokument/genomforandeplan.md`. Den tar också hänsyn till det vi bestämde tidigare: betalningsberedskap, månadens deal, möjligheten att flytta från Supabase och hosting.

## Provet

### 4. Djurjournalen i offerten (25 h)
*Den krockar med "bygg inte ett parallellt journalsystem". Vad ska posten innehålla?*

> Inget är helt 100 än men tanken är att vi vill vara sekundärt till provets primära. Veterinärerna använder ju provet för allt i deras arbete så vi vill inte ersätta det eller skapa extra jobb utan vi vill förenkla bokningen på ett hjälpsamt sätt inte skapa extra jobb. Men djurjournaler på hemsidan betraktas mer för kunderna till kunden skull vi får ta den diskussionen med kunden sen

**Tillämpning:**
- Provet är det primära systemet. Webbplatsen får inte skapa dubbelarbete för personalen.
- Djurprofilerna på webbplatsen är till för klinikens kunder, inte en medicinsk journal.
- Vad journalen ska innehålla bestäms med kliniken (steg 8, [Beslut med kunden]).

### 5. Vaccinationspåminnelser
*Skickar Provet egna påminnelser, och finns det tillgång till Provets API?*

> Om kunden vill ha det på det sättet absolut, ifall provet har automatiserade vaccinationspåminellser då vill vi integrera det.

**Tillämpning:** om Provet har automatiska påminnelser integrerar vi dem i stället för att bygga egna (steg 11, [Info] om Provet).

### 6. Klinikens Provet-avtal
*Onlinebokning, förifyllda uppgifter, API-åtkomst?*

> Inte just nu, men du kan anta standarden för veterinärer som använder sig av provet, jag tror inte det finns någon tydlig avvikelse.

**Tillämpning:** vi utgår från Provets standarduppsättning, och allt som bygger på det markeras [Antagande] i planen. Integrationen görs utbytbar, så att den kan justeras när avtalet är känt.

### 7. Portalens egen bokning och lojalitetspoäng
*Ska de tas bort, och hur tjänas poäng i så fall in?*

> Nej det är just detta jag menar, alla dessa ska finnas kvar, vi ska koppla så mycket vi kan till provet så gått det går. Men provet är ju det mer allvarliga för veterinärerna som arbetar på kliniken, vårt system ska sikta in sig mer på kunderna till kliniken. Vi vill ha samspel med provet.

**Tillämpning:** bokning och lojalitet behålls. De kopplas till Provet så långt det går, och webbplatsen fokuserar på kundupplevelsen (steg 5 och 6). Vilken modell som används för att tjäna poäng är ett öppet beslut i §8 i planen.

## Behörighet och inloggning

### 8. Inloggning
*Lösenord, engångskod via e-post eller båda?*

> Vi börjar med lösenord men bygger med integration för engångskod.

**Tillämpning:** steg 2 inför lösenord och lösenordsåterställning. Inloggningen byggs så att engångskod kan slås på senare.

### 9. Roller
*Masterpromptens fem roller eller färre?*

> Jag vet inte vilka roller dessa är, men såhär ser det ju ut. Du har anställda och kunder sedan gäster tänker jag. Det är en såpass liten klinik att jag tror inte man behöver fler roller än så för tillfället.

**Tillämpning:** rollerna är gäst (ej inloggad), kund och personal, plus admin (se senare beslut nedan).

## Innehåll

### 10. Erbjudanden (§7)
*Täcker de "månadens deal", eller ska det vara flera samtidiga erbjudanden med datum?*

> Är osäker på detta än så länge men vi ska arbeta främst med månadens deal.

**Tillämpning:** steg 4 bygger månadens deal, som kliniken själv redigerar i CRM. Datamodellen (`offers`) klarar flera erbjudanden med start- och slutdatum om det behövs senare. Deal-funktionen ersätter abonnemangssystemet.

### 11. Juridiska texter
*Vem skriver och granskar integritetspolicy, cookiepolicy och villkor?*

> Dessa kan generera placeholders än så länge som hade funkat bra. Vi kan ändra senare.

**Tillämpning:** steg 7 lägger in platshållare, tydligt markerade "ska granskas". De ska inte publiceras som färdiga texter.

## Miljöer och drift

### 12. Miljöer
*Finns det separata Supabase-projekt för utveckling och produktion?*

> Vi försöker hålla oss till det vi har, är det så att du känner att vi MÅSTE göra ändringar för att kunna utföra saker och ting då diskuterar vi det.

**Tillämpning:** vi använder det befintliga projektet, Vetbonus. Ett separat produktionsprojekt innan riktiga kunddata läggs in är det enda vi rekommenderar som ett måste (beslut 10 i planen).

---

## Senare beslut och förtydliganden

| Datum | Beslut | Källa |
|---|---|---|
| 2026-12-18 | En **admin**-roll läggs till för oss som bygger hemsidan och för klinikchefen. "Kom alltid med rekommendationer där du kan." | Beställaren, efter genomgången av planen |
| 2026-12-18 | Steg 0 och steg 1 är godkända och genomförda. | "Starta steg 1" |
| 2026-12-18 | Claude har fått åtkomst till Supabase (Vetbonus). Läsning är fri. Allt som skriver eller ändrar körs **bara efter beställarens godkännande av just den ändringen**. | Beställaren: "Det är okej att du kan göra det så länge du frågar mig först." |
| 2026-12-18 | "Kör allt enligt dina senaste rekommendationer": SQL-filerna är körda på Vetbonus. **Vetbonus är utvecklings- och demoprojekt**, och ett separat produktionsprojekt skapas före lansering, innan riktiga kunddata läggs in. Supabase-projektet flyttas på sikt till en gemensam organisation (ni båda). Claude frågar igen vid varje nytt set av rekommendationer. | Beställaren |
| 2026-12-18 | Supabases nya nycklar används (secret och publishable). Triggerfunktionerna är stängda för API:t, förhandsadresserna är tillåtna och lösenord kräver minst 8 tecken. **Resend som e-posttjänst för Supabase Auth väntar.** | Beställaren |
| 2026-12-18 | Branchen är mergad till `main` och driftsatt ("Preview fungerar, merga"). De gamla Supabase-nycklarna är avstängda. Produktionen använder bara publishable- och secret-nyckeln. | Beställaren |
| 2026-12-18 | Steg 2 är driftsatt ("Kör alla fyra"). Beställarens konto är admin. MFA krävs för personal och admin. Egna e-postmallar kräver SMTP och väntar därför på beslutet om Resend. | Beställaren |
| 2026-12-18 | Resend väntar tills en egen domän finns (klinikens befintliga domän eller en nyköpt domän, som då också används för sajten). Under tiden skapas testkonton manuellt i Supabase (Authentication → Users → Add user → Auto Confirm), och e-postverifieringen för vanlig registrering behålls. Steg 3 startas. | Beställaren |
| Tidigare | "Månadens deal" ersätter abonnemangssystemet och redigeras av kliniken själv. | Beställaren |
| Tidigare | Ingen betalning nu, men arkitekturen ska klara betalningar senare. | Beställaren och masterprompten |

## Bakgrund: krockar som frågorna utgick från

Här är de krockar mellan masterprompten och koden som jag hittade och som frågorna byggde på. Status gäller vid det senaste steget.

1. En egen bokningskalender bredvid Provet (§3). Hanteras i steg 6.
2. Webbläsaren skrev direkt till databasen (§10.2). Rättat i steg 1, förutom inloggningen som flyttas i steg 2.
3. Bara rollerna `client` och `staff`, och varken MFA eller audit-logg (§8.2). Hanteras i steg 2 och 8.
4. Bara engångskod för inloggning (§5.1). Hanteras i steg 2.
5. Profilbilderna ligger i en publik bucket (§12). Hanteras i steg 3.
6. Inbäddningar från Instagram och Facebook utan samtycke (§11.3). Hanteras i steg 7.
7. Animationerna (§4). Hanteras i steg 7.
8. Rate limiting och säkerhetsheaders saknades. Rättat i steg 1.
9. AI-åtkomst till databasen (§9.2 och §22.4). Läsning är fri, och skrivningar görs bara efter godkännande.
