#!/bin/bash
# Access-control tests for the Supabase schema, run on a throwaway local
# Postgres (never a real Supabase project). Creates a fresh database, applies
# every migration in order, then attacks it as customers, staff, anonymous
# visitors and the server.
#
# Usage (from the repo root, with a local Postgres you can create DBs on):
#   PGHOST=/path/to/socket PGPORT=5432 PGUSER=postgres supabase/tests/access-control.sh
set -uo pipefail
export PGOPTIONS="-c client_min_messages=warning"
cd "$(dirname "$0")/../.."
DB=access_control_test
MIGRATIONS="supabase/tests/supabase-shim.sql supabase/schema.sql supabase/rls.sql
  supabase/add-service-slug.sql supabase/add-crm.sql supabase/add-profile-details.sql
  supabase/seed.sql supabase/fix-access-control.sql supabase/add-rate-limits.sql
  supabase/revoke-trigger-functions.sql supabase/add-roles-and-mfa.sql supabase/add-pet-fields-and-private-storage.sql supabase/add-offers.sql"

psql -qX -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB" >/dev/null || exit 1
for f in $MIGRATIONS; do
  psql -qX -v ON_ERROR_STOP=1 -d $DB -f "$f" >/dev/null || { echo "Migration failed: $f"; exit 1; }
done

P="psql -X -d $DB -qtA -v ON_ERROR_STOP=1"
A=00000000-0000-0000-0000-00000000000a; B=00000000-0000-0000-0000-00000000000b; ST=00000000-0000-0000-0000-00000000005f; AD=00000000-0000-0000-0000-0000000000ad; DS=00000000-0000-0000-0000-0000000000d5
$P >/dev/null <<SQL
insert into auth.users (id, email) values ('$A','a@x.se'),('$B','b@x.se'),('$ST','s@x.se'),('$AD','ad@x.se'),('$DS','ds@x.se') on conflict do nothing;
update public.profiles set role='staff' where id in ('$ST','$DS');
update public.profiles set role='admin' where id='$AD';
update public.profiles set disabled_at=now() where id='$DS';
insert into auth.sessions (user_id) values ('$DS'),('$DS');
insert into public.pets (id, owner_id, name, species) values ('10000000-0000-0000-0000-00000000000a','$A','Fido','dog'),('10000000-0000-0000-0000-00000000000b','$B','Misse','cat') on conflict do nothing;
SQL
SVC=$($P -c "select id from public.services limit 1")
$P -c "select 1" >/dev/null || { echo "DB not reachable"; exit 1; }
pass=0; fail=0
check() { # check <expect ok|deny> <role> <uid> <label> <sql>
  local expect=$1 role=${2%%:*} aal=aal1 uid=$3 label=$4 sql=$5
  [ "$2" != "$role" ] && aal=${2#*:}
  out=$($P 2>&1 <<SQL
begin; set local role $role; select set_config('request.jwt.claim.sub', '$uid', true);
select set_config('request.jwt.claims', '{"sub":"$uid","aal":"$aal"}', true);
$sql;
commit;
SQL
)
  if echo "$out" | grep -qiE "error|UPDATE 0"; then got=deny; else got=ok; fi
  # an UPDATE matching 0 rows means RLS hid it: count as deny
  [ "$(echo "$out" | tail -1)" = "0" ] && got=deny
  if [ "$got" = "$expect" ]; then pass=$((pass+1)); echo "PASS  $label"; else fail=$((fail+1)); echo "FAIL  $label (expected $expect, got $got) :: $(echo "$out" | grep -i error | head -1)"; fi
}
cnt() { echo "with r as ($1 returning 1) select count(*) from r"; }
check deny authenticated $A "kund gör sig själv till personal" "$(cnt "update public.profiles set role='staff' where id='$A'")"
check ok   authenticated $A "kund ändrar sitt namn"            "$(cnt "update public.profiles set full_name='Anna' where id='$A'")"
check deny authenticated $A "kund ändrar sin lead_status"      "$(cnt "update public.profiles set lead_status='converted' where id='$A'")"
check deny authenticated $A "kund ändrar B:s profil"            "$(cnt "update public.profiles set full_name='x' where id='$B'")"
check deny authenticated $A "kund skapar klar bokning med belopp" "insert into public.appointments (owner_id,pet_id,service_id,requested_at,status,amount_charged) values ('$A','10000000-0000-0000-0000-00000000000a','$SVC',now(),'completed',9999)"
check deny authenticated $A "kund bokar med annans djur"       "insert into public.appointments (owner_id,pet_id,service_id,requested_at,status) values ('$A','10000000-0000-0000-0000-00000000000b','$SVC',now(),'pending')"
check ok   authenticated $A "kund bokar med eget djur"          "insert into public.appointments (id,owner_id,pet_id,service_id,requested_at,status) values ('20000000-0000-0000-0000-00000000000a','$A','10000000-0000-0000-0000-00000000000a','$SVC',now(),'pending')"
check deny authenticated $A "kund markerar bokning klar + belopp" "$(cnt "update public.appointments set status='completed', amount_charged=9999 where id='20000000-0000-0000-0000-00000000000a'")"
check deny authenticated $A "kund ändrar belopp"                "$(cnt "update public.appointments set amount_charged=5 where id='20000000-0000-0000-0000-00000000000a'")"
check ok   authenticated $A "kund avbokar"                      "$(cnt "update public.appointments set status='cancelled' where id='20000000-0000-0000-0000-00000000000a'")"
check ok   authenticated $A "kund bokar igen"                   "insert into public.appointments (id,owner_id,pet_id,service_id,requested_at,status) values ('20000000-0000-0000-0000-00000000000b','$A','10000000-0000-0000-0000-00000000000a','$SVC',now(),'pending')"
check deny authenticated $ST "personal utan MFA markerar klar + belopp"  "$(cnt "update public.appointments set status='completed', amount_charged=500 where id='20000000-0000-0000-0000-00000000000b'")"
check ok   authenticated:aal2 $ST "personal (MFA) markerar klar + belopp"  "$(cnt "update public.appointments set status='completed', amount_charged=500 where id='20000000-0000-0000-0000-00000000000b'")"
check deny authenticated $A "kund avbokar redan genomfört besök" "$(cnt "update public.appointments set status='cancelled' where id='20000000-0000-0000-0000-00000000000b'")"
check ok   authenticated:aal2 $ST "personal (MFA) ändrar kunds lead_status" "$(cnt "update public.profiles set lead_status='contacted' where id='$A'")"
check deny authenticated $ST "personal utan MFA läser annan kunds profil" "select 1/count(*)::int from public.profiles where id='$A'"
check ok   authenticated:aal2 $ST "personal (MFA) läser kundprofil" "select 1/count(*)::int from public.profiles where id='$A'"
check deny authenticated:aal2 $ST "personal gör kund till personal" "$(cnt "update public.profiles set role='staff' where id='$A'")"
check deny authenticated:aal2 $ST "personal gör sig själv till admin" "$(cnt "update public.profiles set role='admin' where id='$ST'")"
check deny authenticated:aal2 $ST "personal stänger av annan personal" "$(cnt "update public.profiles set disabled_at=now() where id='$AD'")"
check deny authenticated $AD "admin utan MFA ändrar roll" "$(cnt "update public.profiles set role='staff' where id='$B'")"
check deny authenticated:aal2 $AD "admin ändrar sin egen roll" "$(cnt "update public.profiles set role='client' where id='$AD'")"
check ok   authenticated:aal2 $AD "admin (MFA) gör kund till personal" "$(cnt "update public.profiles set role='staff' where id='$B'")"
check ok   authenticated:aal2 $AD "admin (MFA) gör personal till kund igen" "$(cnt "update public.profiles set role='client' where id='$B'")"
check deny authenticated:aal2 $DS "avstängd personal (MFA) läser kundprofil" "select 1/count(*)::int from public.profiles where id='$A'"
check deny anon ""         "anonym anropar revoke_user_sessions" "select public.revoke_user_sessions('$DS')"
check deny authenticated:aal2 $AD "admin anropar revoke_user_sessions direkt" "select public.revoke_user_sessions('$DS')"
check ok   service_role "" "servern återkallar sessioner" "select public.revoke_user_sessions('$DS')"
check ok   postgres ""     "den avstängdas sessioner är borta" "select 1/(count(*)=0)::int from auth.sessions where user_id='$DS'"
check deny authenticated $A "kund flyttar sitt djur till annan ägare" "$(cnt "update public.pets set owner_id='$B' where id='10000000-0000-0000-0000-00000000000a'")"
check deny authenticated $A "kund sätter Provet-koppling" "$(cnt "update public.pets set provet_patient_id='P1' where id='10000000-0000-0000-0000-00000000000a'")"
check deny authenticated $A "kund skapar djur med Provet-koppling" "insert into public.pets (owner_id,name,species,provet_patient_id) values ('$A','X','dog','P1')"
check ok   authenticated $A "kund ändrar sitt djurs kön, foto och ålder" "$(cnt "update public.pets set sex='female', birth_date_estimated=true, photo_path='$A/x.jpg' where id='10000000-0000-0000-0000-00000000000a'")"
check deny authenticated $A "kund ändrar B:s djur" "$(cnt "update public.pets set name='x' where id='10000000-0000-0000-0000-00000000000b'")"
check deny authenticated $A "ogiltigt kön stoppas" "$(cnt "update public.pets set sex='robot' where id='10000000-0000-0000-0000-00000000000a'")"
check ok   authenticated:aal2 $ST "personal (MFA) sätter Provet-koppling" "$(cnt "update public.pets set provet_patient_id='P1' where id='10000000-0000-0000-0000-00000000000a'")"
check ok   authenticated $A "kund sätter sin avatar_path" "$(cnt "update public.profiles set avatar_path='$A/avatar.jpg' where id='$A'")"
check ok   postgres ""     "bucketarna är privata med storleks- och typgräns" "select 1/(count(*)=2)::int from storage.buckets where id in ('avatars','pet-photos') and not public and file_size_limit=3145728"
check ok   postgres ""     "den publika läsregeln för avatars är borta" "select 1/(count(*)=0)::int from pg_policies where policyname='avatars_public_read'"
check ok   postgres ""     "byte av e-post uppdaterar profilen" "update auth.users set email='ny@x.se' where id='$B'; select 1/(count(*)=1)::int from public.profiles where id='$B' and email='ny@x.se'"
check deny anon ""         "anonym skriver direkt i contact_messages" "insert into public.contact_messages (name,email,message) values ('spam','s@s.se','spam')"
check ok   service_role "" "servern (service role) sparar kontaktmeddelande" "insert into public.contact_messages (name,email,message) values ('Anna','a@x.se','Hej')"
check deny service_role "" "för långt kontaktmeddelande stoppas i databasen" "insert into public.contact_messages (name,email,message) values ('Anna','a@x.se',repeat('x',4001))"
check deny anon ""         "anonym anropar rate limit-funktionen" "select public.check_rate_limit('x', 100, 60)"
check deny authenticated $A "kund anropar rate limit-funktionen" "select public.check_rate_limit('x', 100, 60)"
check deny authenticated $A "kund läser rate_limits" "select * from public.rate_limits"
check deny authenticated $A "kund nollställer sin räknare" "delete from public.rate_limits"
for fn in handle_new_user award_points_on_completion enforce_loyalty_balance guard_profile_update guard_appointment_write; do
  check ok postgres "" "triggerfunktionen $fn är inte körbar för anon/authenticated" "do \$\$ begin if has_function_privilege('anon','public.$fn()','execute') or has_function_privilege('authenticated','public.$fn()','execute') then raise exception 'exposed'; end if; end \$\$"
done
check ok   postgres ""     "ny användare får fortfarande en profil (trigger körs)" "insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1','c@x.se'); do \$\$ begin if not exists (select 1 from public.profiles where id='00000000-0000-0000-0000-0000000000c1') then raise exception 'no profile'; end if; end \$\$"
# Steg 4: erbjudanden och utfasning av abonnemang
OFR="insert into public.offers (id,kind,title_sv,title_en,starts_on,ends_on,published,members_only) values"
check deny authenticated $A "kund skapar erbjudande" "$OFR (gen_random_uuid(),'offer','x','x',current_date,current_date,true,false)"
check deny authenticated $ST "personal utan MFA skapar erbjudande" "$OFR (gen_random_uuid(),'offer','x','x',current_date,current_date,true,false)"
check ok   authenticated:aal2 $ST "personal (MFA) skapar erbjudanden" "$OFR ('30000000-0000-0000-0000-000000000001','monthly_deal','Deal','Deal',public.clinic_today()-1,public.clinic_today()+1,true,false),('30000000-0000-0000-0000-000000000002','offer','Utkast','Draft',public.clinic_today(),public.clinic_today(),false,false),('30000000-0000-0000-0000-000000000003','offer','Medlem','Member',public.clinic_today(),public.clinic_today(),true,true),('30000000-0000-0000-0000-000000000004','offer','Gammal','Old',public.clinic_today()-30,public.clinic_today()-1,true,false)"
check ok   postgres ""     "skaparen sätts av databasen" "select 1/(count(*)=4)::int from public.offers where created_by='$ST'"
check ok   anon ""         "anonym ser pågående publicerad deal" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000001'"
check deny anon ""         "anonym ser inte utkast" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000002'"
check deny anon ""         "anonym ser inte medlemserbjudande" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000003'"
check deny anon ""         "anonym ser inte utgånget erbjudande" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000004'"
check ok   authenticated $A "kund ser medlemserbjudande" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000003'"
check deny authenticated $A "kund ser inte utkast" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000002'"
check deny authenticated $A "kund ändrar erbjudande" "$(cnt "update public.offers set title_sv='hack' where id='30000000-0000-0000-0000-000000000001'")"
check deny authenticated $A "kund raderar erbjudande" "$(cnt "delete from public.offers where id='30000000-0000-0000-0000-000000000001'")"
check deny authenticated $ST "personal utan MFA ser utkast" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000002'"
check ok   authenticated:aal2 $ST "personal (MFA) ser utkast" "select 1/count(*)::int from public.offers where id='30000000-0000-0000-0000-000000000002'"
check ok   authenticated:aal2 $ST "personal (MFA) publicerar utkast" "$(cnt "update public.offers set published=true where id='30000000-0000-0000-0000-000000000002'")"
check deny authenticated:aal2 $AD "skaparen kan inte skrivas om" "update public.offers set created_by='$AD' where id='30000000-0000-0000-0000-000000000002'; select 1/count(*)::int from public.offers where created_by='$AD'"
check deny authenticated:aal2 $ST "slutdatum före startdatum stoppas" "$OFR (gen_random_uuid(),'offer','x','x',current_date,current_date-1,false,false)"
check deny authenticated:aal2 $ST "för lång rubrik stoppas" "$OFR (gen_random_uuid(),'offer',repeat('x',121),'x',current_date,current_date,false,false)"
check ok   authenticated:aal2 $AD "admin (MFA) raderar erbjudande" "$(cnt "delete from public.offers where id='30000000-0000-0000-0000-000000000004'")"
check deny authenticated $A "kund laddar upp erbjudandebild" "insert into storage.objects (bucket_id,name) values ('offer-images','x.jpg')"
check ok   authenticated:aal2 $ST "personal (MFA) laddar upp erbjudandebild" "insert into storage.objects (bucket_id,name) values ('offer-images','x.jpg')"
check deny anon ""         "anonym listar erbjudandebilder" "select 1/count(*)::int from storage.objects where bucket_id='offer-images'"
check ok   postgres ""     "bildbucketen är publik med storleks- och typgräns" "select 1/(count(*)=1)::int from storage.buckets where id='offer-images' and public and file_size_limit=3145728"
TIER=$($P -c "select id from public.subscription_tiers limit 1")
check deny authenticated $A "kund aktiverar abonnemang själv" "insert into public.subscriptions (owner_id,tier_id,status) values ('$A','$TIER','active')"
check ok   authenticated:aal2 $ST "personal (MFA) kan registrera abonnemang" "insert into public.subscriptions (id,owner_id,tier_id,status) values ('40000000-0000-0000-0000-000000000001','$A','$TIER','active')"
check deny authenticated $A "kund ändrar abonnemang" "$(cnt "update public.subscriptions set status='cancelled' where id='40000000-0000-0000-0000-000000000001'")"
check ok   postgres ""     "touch_offer är inte körbar för anon/authenticated" "do \$\$ begin if has_function_privilege('authenticated','public.touch_offer()','execute') then raise exception 'exposed'; end if; end \$\$"
rl=$($P <<'RL'
begin; set local role service_role;
select string_agg(public.check_rate_limit('t:key', 2, 3600)::text, ',') from generate_series(1, 3);
commit;
RL
)
rl=$(echo "$rl" | grep -E '^(true|false)' | tail -1)
[ "$rl" = "true,true,false" ] && { pass=$((pass+1)); echo "PASS  servern: gränsen 2 släpper igenom 2 och stoppar den 3:e"; } || { fail=$((fail+1)); echo "FAIL  rate limit-sekvens = $rl (väntat true,true,false)"; }
pts=$($P -c "select coalesce(sum(points),0) from public.loyalty_transactions where owner_id='$A'")
[ "$pts" = "500" ] && { pass=$((pass+1)); echo "PASS  poäng delas bara ut för personalens klarmarkering (500)"; } || { fail=$((fail+1)); echo "FAIL  poängsaldo = $pts (väntat 500)"; }
echo "== $pass godkända, $fail underkända"
[ "$fail" -eq 0 ]
