# SMU Color — app-specifik CLAUDE.md

> **SMU Platform.** Dette repo er en del af SMU Platform. Fælles platform-sandhed og sandhedshierarki ligger i
> `smu-os-v2`'s Truth Reset-dokumenter (`PROJECT_OVERVIEW`/`DOMAIN_MODEL`/`DESIGNKATALOG`/`ROADMAP`/`NEXT_STEPS`/`PLANNING`),
> `SMU_APP_STANDARD.md` og det globale Claude Code-lag. Ved konflikt vinder platformens sandhedshierarki.
> Denne fil beskriver kun app-specifikke forhold.

Internt farveopslags- og verifikationsværktøj for Signmeups tegnestue. Følger
`SMU_APP_STANDARD.md` (roden) + `docs/SMU_DESIGN_SYSTEM.md`. Læs dem først.
Afvigelser fra standarden er dokumenteret nederst.

**Tabel-prefix:** `farve_`

## Kerneprincip
`SPOT (C) ≠ CP CMYK ≠ MATCH ≠ VERIFIKATION.` Tre referencelag + Signmeups sandhed:
- **PANTONE C (Solid Coated)** = spotfarve-**standarden/sandheds-ankeret** (målt Lab). Kundens mål.
- **PANTONE CP (Color Bridge)** = Pantones **CMYK-procesreference** af spotfarven — allerede en reference, ikke sandheden. Hænges på C-farven via nummeret.
- **SMU-viden = matches** oven på referencen (folie/print/RAL/…), med status.
- **Verifikation** er en menneskelig Signmeup-handling. **Siden TR-126 (14. dec. 2026) er der intet forslagstrin:** når en redaktør+ opretter et farvematch eller en printopskrift i Color, *er* oprettelsen verifikationen (status `verificeret`, metode "Oprettet i SMU Color", `verified_by` = den, der oprettede). Kun en ren `bruger` opretter fortsat forslag. Det verificerede produktionsmatch er Signmeups sandhed.

## Datamodel (se `supabase/migrations/`)
- `farve_reference_colors` — **anker = Solid Coated (C), 2.390 spotfarver** med målt Lab; CP-CMYK (Color Bridge, 2.359 joinede) hængt på som `cmyk_*` + `cp_name` + `cp_hex`. Read-only for brugere.
- `farve_materials` / `farve_material_colors` — folier/materialer (Oracal m.fl.).
- `farve_matches` — **selvstændigt domæneobjekt**: reference ↔ materiale, med
  `status` (forslag/under_test/verificeret/afvist) og `reference_antaget`.
- `farve_production_context` — printer/medie/printmode/profil/quick_set/output (Canon Colorado M-series / ONYX).
- `farve_verification_history` — append-only historik.
- `farve_import_issues` — tvetydige legacy-rækker til manuel gennemgang.
- **Referencelag (V1.4):** `farve_reference_biblioteker` (pantone · ral_classic) + `farve_reference_farver` (generisk referencefarve). Pantone = autoritativ backing via `pantone_color_id` → `farve_reference_colors` (materialiseres **lazy** via RPC `farve_reference_farve_for_pantone`); RAL Classic = 217 farver med inline kode/navn/hex (vejledende). `farve_noder.type` = `reference | source | lokal` (`reference_farve_id` for både Pantone og RAL). Reference-tabeller har kun `select`-RLS; skrivning via seed/RPC.
- **Fjern farvematch (v1.5.4, TR-125; udvidet v1.5.5, TR-126):** `farve_relationer` soft-slettes (`slettet = true`) — alt undtagen afviste (DB-vagt `farve_relation_slet_vagt`); verificerede kun af redaktør+. `farve_relation_log` logger `slettet`/`gendannet` automatisk. Gendannelse har ingen UI.

## Data-arkitektur
- Storage bag interface (`src/data/store.ts`) med to adaptere:
  - `supabaseStore.ts` — den rigtige, delte backend.
  - `localStore.ts` — dev-fallback (seed + localStorage), bruges når Supabase-keys mangler.
- Adaptervalg i `src/data/index.ts` via `hasSupabase`.

## Import (reproducerbar, sporbar)
- `npm run import:reference` — joiner `kilder/PantonePlusSolidCoated_V5.xml` (C-anker) + `kilder/PantonePlusColorBridgeCoated_V5.xml` (CP CMYK) på Pantone-nummer → `src/data/seed/reference-colors.json` + `supabase/seed/0001_reference_colors_seed.sql`. SHA-256 på begge kilder beregnes og gemmes pr. post.
- `npm run import:legacy` — `kilder/Tegnestueplan2023.xlsx` → materials/material-colors/matches/import-issues (JSON + `0002_legacy_seed.sql`).
- Legacy importeres **altid som `forslag`**, `reference_antaget=true`, med fil/ark/række/råværdi. Aldrig verificeret. Tvetydige rækker logges i stedet for at gættes.
- Kildefiler ligger i `kilder/` (write-once referencekilder + legacy). SHA-256 på XML bevaret i seed.

## Skærme (`src/pages/`)
Login · Home (søgning + forside) · ColorDetail (reference + matches) · MatchEdit (opret/rediger + produktion + verifikation) · Admin (status-overblik + legacy-issues).

## Kør
`npm run dev` · `npm run build` · `npm run lint` · `npm test` · `npm run import:all`

## Supabase-status: ANVENDT (2026-08-14)
Skema + RLS + begge seeds er kørt på det delte prod-projekt `smu-os-v2`
(ref `ggnnfzhhqhwmugubfxuj`) via `supabase db query --linked` (Management API,
ikke `db push`). 7 `farve_`-tabeller oprettet, ingen eksisterende tabeller ændret.
Data i DB: 2.390 reference · 18 materialer · 118 materialefarver · 111 forslag ·
0 verificeret · 10 issues. `.env.local` (gitignored) peger appen på projektet.
Netlify: sæt samme to `VITE_`-vars i UI før deploy.

**V1.4 (2026-10-07):** Generisk referencelag anvendt LIVE via canonical hub
(`smu-os-v2/supabase/migrations/20261007130000_farve_reference_generisk.sql`,
`supabase db push --linked` — uden om gaten og DEV; hændelsen bag TR-092, gentag den ikke). `farve_reference_biblioteker` (2) +
`farve_reference_farver` (Pantone-identitet lazy + 217 RAL Classic) oprettet;
`farve_noder` generaliseret til `type reference|source|lokal`. Pantone-backing
(2.390) urørt. Eksisterende pilot-knude migreret uden tab af relation/opskrift.

## Skemaændringer og nulstilling — kun via hubben (TR-092)
Color har **ingen egen migrationsvej** mod det delte projekt. Ændringer skrives som nye migrationer i
`smu-os/supabase/migrations_kladde/` og anvendes kun gennem hubbens gate, altid DEV → LIVE: `node scripts/db-apply.mjs --env dev --yes` → verificér → rapport → STOP → efter GO `--env live --yes --bekraeft-live` (se `smu-os/docs/SUPABASE_MIGRATIONS.md`, TR-092).

- **Kør aldrig `supabase link` eller `supabase db push`** fra dette repo (eller hubben) — et link fik
  7. okt. 2026 et råt push til at ramme LIVE uden om gaten og DEV.
- **Kør ikke SQL Editor mod prod** som normal vej; en akut manuel ændring skal straks reconciles i hubben.
- Filerne i `supabase/migrations/` og `supabase/seed/` her er historiske (pre-hub) og afventer reconciliation
  (`smu-os/NEXT_STEPS.md` → *Reconciliation: legacy-migrationsmapper i app-repoer*). De anvendes ikke.

Derefter:
5. Sæt `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (Netlify UI / `.env.local`). Så skifter appen automatisk fra lokal dev til Supabase.
6. Rolle-stram RLS er aktiv — se *Adgang og roller* nedenfor.

## Adgang og roller (verificeret på LIVE 14. dec. 2026)
Følger standarden: adgang via `app_adgange` + `app_roller` med app-key `color` (roller `observatoer` < `bruger` <
`redaktoer` < `admin`), håndhævet i databasen.
- **Læsning:** alle `farve_`-tabeller kræver `har_app_adgang('color')`.
- **Bruger+** (`har_app_rolle('color','bruger')`): opret/ret `farve_relationer` og `farve_printopskrift`, opret
  `farve_noder` og ONYX-opslag (`farve_onyx_*`, kun med `created_by = auth.uid()`).
- **Redaktør+:** materialer/materialefarver, produktionskontekst, legacy `farve_matches`, import-issues, test- og
  verifikationshistorik samt rettelse af noder og ONYX-opslag. Verificér/afvis og ændring af en verificeret eller
  afvist række håndhæves af DB-vagterne `farve_relation_verifikationsvagt`/`farve_opskrift_verifikationsvagt`.
- Ingen `delete`-politikker; fjernelse er soft-delete (`slettet`). Historiktabeller skrives kun af triggere.
- Frontend spejler reglerne (`src/lib/colorAccess.ts` → `AuthContext.erSkriver`/`erRedaktoer`, `RequireRedaktoer`)
  — det er UX, ikke autorisation.

## Dokumenterede afvigelser fra standarden
1. **Reference-tabel uden skrive-RLS.** `farve_reference_colors` har kun
   `select`-politik; skrivning sker via seed/service role. Beskytter ekstern
   reference mod overskrivning.
2. **Vite 6 (ikke 8).** Standarden nævner Vite 8; brugt Vite 6 (seneste stabile
   testet her). React 19 + TS strict + Tailwind 4 følger standarden.
3. **Ingen Netlify Functions endnu.** Ingen server-hemmeligheder nødvendige i V1.

## Ikke i V1 (bevidst)
ONYX-integration · måleinstrument-integration · komplet materialestyring · SMU OS-integration · farveberegningsmotor. Datamodellen er dog klar til måledata (measured_lab, delta_e, instrument, foto) og materialefelter.
