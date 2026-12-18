# Guide: Resend som e-posttjänst

Det här ger sajten en riktig e-posttjänst, både för inloggningsmejl från Supabase Auth (bekräftelse, återställning och inbjudan) och för CRM:ets utskick. Supabases inbyggda e-post klarar bara några få mejl i timmen och tillåter inte egna (svenska) mallar.

**Vem gör vad:** du gör steg 1–6, eftersom de kräver inloggningar och en hemlig nyckel som inte ska passera chatten. När du säger "klart" gör Claude steg 7.

## 1. Välj avsändardomän
- Använd en **underdomän** till klinikens domän, till exempel `mail.oresundsveterinarklinik.se`. Då påverkar utskicken inte ryktet för klinikens vanliga e-post.
- Du behöver kunna lägga till DNS-poster för domänen, hos domänleverantören eller den som sköter klinikens DNS.
- Har ni ännu ingen tillgång till klinikens DNS kan ni tillfälligt använda en domän ni själva äger och byta senare. Då ändras bara avsändaradressen.

## 2. Skapa ett konto i Resend
- Gå till resend.com och skapa ett konto. Använd gärna en gemensam adress för er två, och flytta senare kontot till kliniken.
- Aktivera tvåstegsverifiering på kontot.

## 3. Lägg till domänen
- **Domains → Add Domain**, ange underdomänen och välj region **Ireland (eu-west-1)**, så att mejlen skickas från EU.
- Resend visar några DNS-poster: MX och TXT för SPF, samt TXT för DKIM. Lägg in dem exakt som de visas hos er DNS-leverantör.
- Lägg också till en DMARC-post på huvuddomänen om den saknas:
  - Namn: `_dmarc`
  - Typ: TXT
  - Värde: `v=DMARC1; p=none; rua=mailto:<er adress>`
- Klicka **Verify**. Det kan ta från några minuter upp till några timmar innan DNS uppdateras.

## 4. Skapa två API-nycklar
Under **API Keys → Create API Key**:
- `supabase-auth`, med behörigheten **Sending access** och bara er domän.
- `vercel-crm`, med samma behörighet.

Två nycklar gör att den ena kan bytas utan att den andra påverkas. Kopiera varje nyckel direkt, eftersom den bara visas en gång. **Klistra inte in dem i chatten.**

## 5. Koppla Supabase till Resend
Supabase → **Authentication → Emails → SMTP Settings → Enable custom SMTP**:

| Fält | Värde |
|---|---|
| Sender email | `no-reply@mail.<domän>` |
| Sender name | `Öresunds Veterinärklinik` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | nyckeln `supabase-auth` |

Spara.

## 6. Lägg in nyckeln i Vercel (för CRM-utskick)
Vercel → **Settings → Environment Variables** (Production och Preview):
- `RESEND_API_KEY` = nyckeln `vercel-crm`. Markera den som **Sensitive**.
- `RESEND_FROM_EMAIL` = `Öresunds Veterinärklinik <kontakt@mail.<domän>>`. Den är inte hemlig och ska inte markeras som Sensitive.

Gå sedan till **Deployments → ⋯ → Redeploy**.

## 7. Claude gör sedan
- Lägger in de svenska e-postmallarna (`supabase/auth-email-templates.md`) via Supabase Management API.
- Höjer Supabase Auths gräns för antal mejl i timmen till en nivå som passar kliniken.
- Testar genom att skicka en lösenordsåterställning till din adress och kontrollera att länken fungerar.
- Loggar allt i `loggbok.md`.

## Kostnad
Resends gratisnivå räcker gott för en klinik: 3 000 mejl i månaden och 100 per dag, vid tidpunkten för guiden. Kontrollera aktuella villkor på resend.com/pricing.
