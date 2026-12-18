@AGENTS.md

## Referensdokument

- `projektdokument/genomforandeplan.md`: plan och status per steg.
- `projektdokument/loggbok.md`: vad som gjorts i varje steg, **beslutsloggen** (alla beslut, det senaste överst) och **Att ta upp med kliniken** (öppna frågor till kunden).
- `projektdokument/claudes-beslut.md`: beslut som Claude har tagit själv, med skäl, alternativ och hur de ändras.
- `projektdokument/masterprompt.md`: masterprompten (riktlinje, se fråga 2 i frågor och svar).
- `projektdokument/fragor-och-svar.md`: beställarens svar på frågorna om masterprompten, och senare beslut. Läs det innan större beslut och uppdatera det när ett nytt beslut tas.

## Arbetsrutin

Efter varje genomfört steg i `projektdokument/genomforandeplan.md`:
1. Lägg till en post överst i `projektdokument/loggbok.md` enligt mallen där. Ange vad som gjordes, hur det verifierades, vad som återstår och vilka driftåtgärder som behövs.
2. För in nya beslut i beslutsloggen överst i `projektdokument/loggbok.md`. Det gäller också beslut som tas mellan stegen. Frågor som kunden eller kliniken behöver ta ställning till förs in under "Att ta upp med kliniken" i loggboken, med vår rekommendation. När kliniken har svarat flyttas frågan till beslutsloggen. Beslut som Claude tar själv, även små tekniska val, förs in i `projektdokument/claudes-beslut.md` med skäl, alternativ och hur de ändras. De förs in i samma commit som ändringen.
3. Bocka av steget i planens §10 (⬜ → ✅) och uppdatera "Kända problem" och §4 om de påverkas.
4. Gör en commit och pusha.
