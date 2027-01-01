# Supabase migration ledger repair — Karin Hidayah Tour

This is an operator runbook. It changes migration history metadata only; it does not execute migration SQL.

## Preconditions

1. Work from the latest `main` branch of `sultanaharimain-glitch/hidayah-umrah-companion`.
2. Ensure the canonical SQL files under `supabase/migrations/` are present.
3. Authenticate the Supabase CLI with an account that can access both projects.
4. Confirm the current Staging and Production project references:
   - Staging: `xmtyifmyumhrnswofcmj`
   - Production: `zpvhdlgtooofsgrhelcv`
5. Do not use direct SQL UPDATE/DELETE/INSERT against `supabase_migrations.schema_migrations`.

## 1. Inspect local migration set and current ledgers

Run from the repository root:

```bash
git checkout main
git pull --ff-only origin main
npx supabase@latest --version
npx supabase@latest migration list --remote=xmtyifmyumhrnswofcmj
npx supabase@latest migration list --remote=zpvhdlgtooofsgrhelcv
```

The local migration folder should contain the ten original Production migrations plus `20270101132633_sync_production_security_baseline.sql`.

## 2. Normalize Staging ledger

Staging currently has alternate timestamps for the first nine migrations. The schema was already applied and verified; remove only the obsolete tracking rows, then record the canonical Production timestamps and the Staging reconciliation migration as applied.

```bash
npx supabase@latest migration repair \
  20270101010351 20270101010355 20270101010359 \
  20270101010402 20270101010406 20270101010410 \
  20270101020319 20270101020507 20270101132448 \
  --status reverted \
  --remote=xmtyifmyumhrnswofcmj
```

Then:

```bash
npx supabase@latest migration repair \
  20270101000028 20270101000033 20270101000038 \
  20270101000042 20270101000742 20270101002141 \
  20270101003501 20270101022723 20270101022727 \
  20270101115653 20270101132633 \
  --status applied \
  --remote=xmtyifmyumhrnswofcmj
```

The CLI prompts for confirmation on hosted databases. Review the target project carefully before confirming.

## 3. Align Production ledger with the additional reconciliation migration

Production already records the ten canonical migrations. The additional migration `20270101132633_sync_production_security_baseline.sql` was applied to Staging after those ten. During the audit, Production's `private.has_role`, `private.is_team`, `public.rls_auto_enable`, and enabled `ensure_rls` trigger were verified to already match this migration's intended end state.

After rechecking those four objects against the SQL file, mark only this already-satisfied migration as applied in Production:

```bash
npx supabase@latest migration repair 20270101132633 \
  --status applied \
  --remote=zpvhdlgtooofsgrhelcv
```

This is a ledger-only operation. Do not run it if the current Production definitions no longer match the migration.

## 4. Verify both environments

```bash
npx supabase@latest migration list --remote=xmtyifmyumhrnswofcmj
npx supabase@latest migration list --remote=zpvhdlgtooofsgrhelcv
```

Both should show the same 11 timestamps with no missing or extra versions:
- `20270101000028`
- `20270101000033`
- `20270101000038`
- `20270101000042`
- `20270101000742`
- `20270101002141`
- `20270101003501`
- `20270101022723`
- `20270101022727`
- `20270101115653`
- `20270101132633`

Then preview, but do not deploy:

```bash
npx supabase@latest db push --dry-run --remote=xmtyifmyumhrnswofcmj
npx supabase@latest db push --dry-run --remote=zpvhdlgtooofsgrhelcv
```

Expected: no pending migrations. If either dry-run lists a migration, stop and investigate; do not run `db push`.

## 5. Important safety notes

- `migration repair` changes only the migration history table. It does not run or roll back SQL.
- The SQL archive under `supabase/migration-archive/drizzle/` is historical reference only. In particular, `0000_migration.sql` includes an old hard-coded admin UUID and sample packages; never execute that archive.
- The canonical Production initial migration is `20270101000028_initial_schema_no_seed_data.sql`, recovered from Production's own migration ledger and contains no seed inserts.
- The Production migration named `add_jamaah_role_and_assign_initial_accounts` contains only the `app_role` enum alteration. No initial account assignment SQL was stored in that migration's statement array.
- This runbook does not authorize a Production schema deployment. Do not run `db push` against Production until both migration lists and dry-runs match and a separate production release approval is given.
