# Designanalys — klinikens nuvarande webbplats

**Datum:** 2026-12-18 · **Källa:** oresundsveterinarklinik.se (WordPress/Elementor), alla 25 sidor genomgångna på dator och 5 på mobil.

**Bakgrund:** kliniken vill ha samma design på den nya sajten. Vår nuvarande design upplevs som för steril. Dokumentet beskriver designen så att den kan återskapas i Next.js, och vad som behöver beslutas först.

**Status:** byggt 2026-12-18, se loggboken ("Design — Klinikens utseende på den publika sajten").

---

## 1. Helhetsintryck

Varm, mjuk och personlig. Det som skiljer den från vår design:

- **Riktiga foton överallt:** personal med djur, kliniken och djur i vården. Vår sajt har nästan inga bilder.
- **Varm beige bakgrund med ett mönster av djur och tassar**, ritat som tunna linjer. Den används i tjänstekort, kontaktkort och formulärsektioner.
- **Mjuka former:** knappar som piller, kort och bilder med stora rundade hörn, och en "blobb"-formad bild på startsidan.
- **Rund, vänlig rubrikfont** (Quicksand) mot en lugn brödtext (DM Sans).
- **Klarblått och orange** som accenter mot mörkgrå text, och en mörk sidfot.
- **Fotobanderoller utan text** överst på varje undersida: rapsfält, Öresundsbron och strandäng, alltså lokala Skånemotiv.

## 2. Designsystem

### Typsnitt

| Användning | Typsnitt | Storlek / vikt | Övrigt |
|---|---|---|---|
| H1 på startsidans hero | Quicksand | 64 px / 700 | vit, radavstånd 1,1 |
| H1 på undersidor, H2 på startsidan | Quicksand | 42 px / 700 | `#2D2E33`, radavstånd 1,2 |
| H2 på undersidor | Quicksand | 28–36 px / 700 | ibland blå `#34B7EA` (prislistans underrubriker) |
| H3 på kort | Quicksand | 17–20 px / 700 | |
| Brödtext | DM Sans | 16 px / 400, radavstånd 26 px | grå `#6C6D74` |
| Meny | Quicksand | ca 15 px / 500 | mörkgrå, aktiv sida mörkare |
| Etiketter ovanför rubriker ("eyebrow") | DM Sans | ca 12 px / 700, VERSALER, spärrad 2 px | orange eller blå, ofta med en tassikon |
| Namn och titlar (medarbetare) | DM Sans | 13 / 11 px, VERSALER, spärrad | |

Båda typsnitten är fria (Google Fonts, SIL OFL) och kan laddas lokalt med `@fontsource`, utan anrop till Google.

### Färger

| Roll | Färg | Kommentar |
|---|---|---|
| Primär: knappar, ikoner, länkar | `#34B7EA` (klarblå) | **Vit text på den här blå klarar inte WCAG AA (2,3:1).** Se §5. |
| Mörkare blå | `#0068A0` | Används i Instagram-knappen och vissa länkar. Vit text ger 6,0:1. |
| Accent: etiketter och priser | `#FFA726` (orange) | **1,9:1 mot vitt** och därför oläslig som text. Se §5. |
| Rubriker | `#2D2E33` | 13,6:1 |
| Brödtext | `#6C6D74` | 5,2:1 mot vitt och 4,6:1 mot beige |
| Beige sektionsbakgrund | ca `#F9F1E9`, med linjemönster av djur | |
| Topprad och sidfot | ca `#222222`, med vit och grå text | |
| Ljusblå yta | `#E2F5FF` | |

### Former och komponenter

- **Knappar:** pillerform (helt rundade), klarblå med vit text, ca 14 px fet text och generös luft. En sekundär variant är mörkgrå eller svart, som "Ring oss".
- **Bilder:** rundade hörn (ca 20–24 px) och mjuk skugga. Startsidans porträtt har en organisk "blobb"-form.
- **Tjänstekort:** beige med djurmönster, stora rundade hörn, en tunn linjeikon i en vit cirkel, rubrik och kort text. Fyra kolumner på dator och en på mobil.
- **Topprad:** mörk, med öppettider och e-post till vänster och runda ikoner för Instagram och Facebook till höger.
- **Huvudmeny:** vit, logotyp till vänster, sedan Hem, Vi erbjuder (rullgardin), Om oss (rullgardin), Våra priser, Blogg, Kontakt & öppettider och Remiss, och en blå knapp "Online bokning" till höger.
- **Sidfot:** mörk med tre kolumner: logotyp och sociala ikoner, länkar, och kontaktuppgifter med blå linjeikoner.
- **Prislista:** rubrik per avsnitt, blå underrubriker (Katt, Hund, Kanin), prickade ledlinjer mellan tjänst och pris, och priser i orange versaler.
- **Vanliga frågor:** dragspel i två kolumner med tunna linjer mellan frågorna och ett "+" till höger.
- **Medarbetare:** frilagda porträtt (ofta med eget djur) på vitt, i ett rutnät med fyra kolumner. Namn och titel står i spärrade versaler.
- **Kontakt:** karta till vänster och ett kort med djurmönster, kontaktuppgifter och en illustration av hund och katter till höger. Under dem finns en beige formulärsektion med rundade fält och en pillerknapp.

### Sidmallar

1. **Startsida:**
   - hero med helbild och centrerad rubrik och knapp,
   - presentation med text och blobb-bild, öppettider, knapparna Akut och Ring oss,
   - textsektion om kliniken,
   - åtta tjänstekort,
   - Instagram-flöde,
   - blogg och nyhetsbrev,
   - sidfot.
2. **Undersida:** fotobanderoll utan text, sedan innehåll i två kolumner med text till vänster och en rundad bild till höger. Ibland växlar text och bild sida (zigzag), som på "Inför ett besök".
3. **Listsidor:** priser, medarbetare och vanliga frågor, som beskrivs ovan.

## 3. Sidor: deras och våra

| Klinikens sida | Vår motsvarighet | Kommentar |
|---|---|---|
| Hem | `/` | Byggs om enligt startsidemallen. |
| Vi erbjuder → 8 tjänster (Operation, Primärvård, Tandvård, Laboratorium, Röntgen & ultraljud, Ortopedi, Bronkoskopi & gastroskopi, Akutmottagning) | `/services` och `/services/[category]` | Våra kategorier matchar inte deras åtta. Deras texter är rikare. |
| Om oss, Inför ett besök, Vanliga frågor, Våra medarbetare, Butik, Jobba hos oss | `/about`, `/faq` | "Inför ett besök", "Medarbetare", "Butik" och "Jobba hos oss" saknas hos oss. |
| Våra priser | `/services` (priser per tjänst) och CRM-redigerbara priser | Deras fullständiga prislista har fler poster än vår. |
| Blogg (3 inlägg) | saknas | Planens steg 10 ("Råd i portal/app") ligger nära. |
| Kontakt & öppettider | `/contact` | |
| Remiss (formulär för andra kliniker) | saknas | Nytt. |
| Online bokning | `/book` (Provet) | Samma flöde. |
| — | `/offers`, kundportal, AI-assistent, engelska | Finns bara hos oss och behålls. |

## 4. Förslag: så återskapar vi designen

Vi behåller vår teknik och våra funktioner: Next.js, erbjudanden, portal, assistent, två språk, SEO och tillgänglighet. Det vi byter är utseendet.

1. **Designsystem:** Quicksand och DM Sans via `@fontsource`, nya färger i `globals.css`, knapp-, kort- och etikettkomponenter, beige med djurmönster (som SVG) och rundade bilder.
2. **Ram:** topprad, huvudmeny med rullgardiner (även i mobilmenyn) och mörk sidfot.
3. **Startsidan** enligt mallen ovan. Instagram-flödet ersätts av våra statiska kort tills vidare (C22 och K10: inga tredjepartsskript utan samtycke).
4. **Tjänstesidor:** banderoll, text och bild för de åtta tjänsterna, med klinikens egna texter.
5. **Övriga sidor:** Om oss, Inför ett besök, Medarbetare, Priser, Vanliga frågor (två kolumner) och Kontakt.
6. **Nya sidor efter beslut:** Remiss, Jobba hos oss, Butik och Blogg.

Det är en stor ändring, så enligt §22 presenteras den och godkänns innan bygget börjar. Förslaget är att börja med punkt 1–3 och visa resultatet på en preview innan resten byggs.

## 5. Tillgänglighet: samma utseende, läsbara färger

Två av klinikens färger klarar inte kontrastkravet (WCAG 2.2 AA, 4,5:1), och våra axe-tester stoppar dem.

- **Knappar:** vit text på `#34B7EA` ger 2,3:1. Två sätt att lösa det:
  - **(a)** Behåll den klarblå knappen men med mörk text (`#2D2E33`, 5,9:1).
  - **(b)** Använd en något mörkare blå, `#0B78AD`, med vit text (4,9:1).
  - Den klarblå färgen används i båda fallen till ikoner, linjer och dekor, där kravet är lägre.
  - *Rek.:* (b) för knappar, eftersom den ligger närmast klinikens uttryck med vit text.
- **Orange text** (etiketter och priser) ger 1,9:1. *Rek.:* en mörkare bärnstensfärg, `#A86200` (4,8:1), för text. Den ljusa orangen behålls för dekor.

## 6. Att ta upp med kliniken innan bygget

- **Bilder:** originalfiler i hög upplösning, och tillstånd att använda personalens porträtt på den nya sajten. Personalbilderna är privata. Vi visar dem bara med medarbetarnas samtycke, och kliniken bör kunna ta bort en bild när någon slutar.
- **Banderollbilderna** (rapsfält, Öresundsbron, strandäng): är de klinikens egna eller köpta bildbanksbilder med licens för webben? Licensen måste gälla även den nya sajten.
- **Logotypen:** originalfil (SVG eller stor PNG) av den nuvarande logotypen med korset och djuren.
- **Sidor:** ska Remiss, Jobba hos oss, Butik och Blogg följa med? De ingår inte uttryckligen i offertens avsnitt 2.
- **Texter:** får vi återanvända sajtens texter (tjänster, inför besök, priser, frågor)? Prislistan synkas med CRM:ets priser.
