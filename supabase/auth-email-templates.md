# Supabase Auth: e-postmallar och adresser (steg 2)

Länkarna i inloggningsmejlen går till `/auth/confirm`, där servern verifierar en engångstoken och sätter sessionen. Det fungerar oavsett vilken webbläsare eller app som öppnar länken. Det gör inte Supabases standardlänk, som bara fungerar i den webbläsare som begärde mejlet och inte alls för inbjudningar.

**Status 2026-12-18:** mallarna går inte att spara ännu. Supabases gratisplan tillåter egna mallar först när en egen SMTP-tjänst är inkopplad (rekommendation 5, Resend). Tills dess används standardmallarna (engelska), och `/auth/confirm` hanterar även deras länkformat:
- `?code=` vid registrering och återställning. Det fungerar i den webbläsare som begärde mejlet.
- `#access_token=` vid inbjudningar. Det slutförs på `/auth/complete`.

Lägg in mallarna nedan direkt när SMTP är på plats.

Var mallarna ställs in: Supabase → **Authentication → Emails → Templates**. De kan också sättas via Management API (`PATCH /v1/projects/{ref}/config/auth`, fälten `mailer_subjects_*` och `mailer_templates_*_content`).

`{{ .RedirectTo }}` är den adress som appen skickar med, till exempel `https://<sajt>/auth/confirm?next=/portal`. Den måste finnas i listan över tillåtna adresser (se nedan). Annars ersätter Supabase den med Site URL och länken slutar fungera.

## Tillåtna adresser (Authentication → URL Configuration → Redirect URLs)

Inlagt 2026-12-18:
```
http://localhost:3000/**
https://pwa-vet-clinic-tan.vercel.app/auth/**
https://pwa-vet-clinic-*-pwav-et.vercel.app/**
```

Byt produktionsadressen när kliniken får en egen domän.

## Mallar

### Confirm signup: ämne "Bekräfta ditt konto hos Öresunds Veterinärklinik"
```html
<h2>Välkommen till Öresunds Veterinärklinik</h2>
<p>Bekräfta din e-postadress för att aktivera ditt konto:</p>
<p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=signup">Bekräfta mitt konto</a></p>
<p>Har du inte skapat ett konto kan du bortse från det här mejlet.</p>
```

### Reset password: ämne "Återställ ditt lösenord"
```html
<h2>Återställ lösenordet</h2>
<p>Klicka på länken för att välja ett nytt lösenord. Länken gäller en gång och går ut efter en timme.</p>
<p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Välj nytt lösenord</a></p>
<p>Har du inte bett om det här kan du bortse från mejlet. Ditt lösenord ändras inte.</p>
```

### Invite user: ämne "Du har bjudits in till Öresunds Veterinärkliniks personalverktyg"
```html
<h2>Inbjudan till personalverktyget</h2>
<p>Du har fått ett personalkonto. Klicka på länken för att välja lösenord. Vid första inloggningen aktiverar du tvåstegsverifiering med en autentiseringsapp.</p>
<p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=invite">Välj lösenord</a></p>
```

### Magic link: ämne "Din inloggningskod" (används bara om inloggning med kod slås på)
```html
<h2>Logga in</h2>
<p>Din kod: <strong>{{ .Token }}</strong></p>
<p>Eller klicka här: <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=magiclink">Logga in</a></p>
```

## E-postleverans

Supabases inbyggda e-post klarar bara några få mejl i timmen och är tänkt för test. Innan riktiga kunder registrerar sig behövs en egen SMTP-tjänst, till exempel Resend (Authentication → Emails → SMTP Settings). Det är rekommendation 5, som väntar på beslut.
