# Karin Hidayah Tour — Supabase migration and security audit

Audit date: 2027-01-01

## Authoritative Production migration source

The authoritative SQL was recovered directly from `supabase_migrations.schema_migrations.statements` in Production project `zpvhdlgtooofsgrhelcv`. The ten timestamped files in `supabase/migrations/` below contain the SQL statements stored by Production, with the original version identifiers and names. Each of the ten files was compared byte-for-byte against its Production `statements` entry after recovery:

1. `20270101000028_initial_schema_no_seed_data.sql`
2. `20270101000033_agent_dashboard.sql`
3. `20270101000038_package_commissions.sql`
4. `20270101000042_agent_registers_jamaah_only.sql`
5. `20270101000742_lock_down_role_helper_functions.sql`
6. `20270101002141_add_jamaah_role_and_assign_initial_accounts.sql`
7. `20270101003501_supabase_auth_defaults_and_private_role_helpers.sql`
8. `20270101022723_umrah_operations.sql`
9. `20270101022727_operations_policy_performance.sql`
10. `20270101115653_restrict_anon_public_schema_privileges.sql`

This includes the exact original SQL for the previously missing helper-lockdown migration. The Production ledger entry named `add_jamaah_role_and_assign_initial_accounts` contains only the enum alteration adding `jamaah`; it contains no account-assignment statements. The filename/name is retained exactly as recorded, and no account-assignment SQL has been invented.

## Drizzle source archive

The original Drizzle migration files `0000` through `0007` are preserved under `supabase/migration-archive/drizzle/` as historical source copies.

Important: the archived Drizzle `0000_migration.sql` contains a hard-coded admin UUID and sample package inserts. It is not the Production migration. The authoritative Production migration `20270101000028_initial_schema_no_seed_data.sql` is separately restored from the Production ledger and contains no such seed inserts. Never run the Drizzle archive as a deployment sequence.

## Additional reconciliation migration

`20270101132633_sync_production_security_baseline.sql` was created and applied to Staging after the Production migration set. It pins the private role helper functions to an empty `search_path` and installs the `ensure_rls` DDL event trigger. Production already had the same verified behavior during this audit. This file is therefore an additional post-ledger baseline migration; it is not one of the original ten Production ledger entries.

## Production migration ledger

Production project: `zpvhdlgtooofsgrhelcv`

The ten versions above are recorded in Production. No Production database migration was applied during this audit.

## Staging migration ledger before CLI repair

Staging project: `xmtyifmyumhrnswofcmj`

Before normalization, Staging recorded these alternate timestamps for its first nine equivalent migrations:

- `20270101010351`
- `20270101010355`
- `20270101010359`
- `20270101010402`
- `20270101010406`
- `20270101010410`
- `20270101020319`
- `20270101020507`
- `20270101132448`

It also records `20270101132633` for the additional reconciliation migration.

The database schemas were verified before ledger repair: 17/17 public tables had RLS enabled, 61 public policies existed, `anon` had SELECT on `public.packages` only and zero table write grants, both private role helpers had an empty `search_path`, and the `ensure_rls` event trigger was enabled.

## Safe migration ledger repair procedure

Do not edit `supabase_migrations.schema_migrations` directly with SQL. Use the Supabase CLI `migration repair` command, which changes migration tracking only and does not execute or roll back schema SQL.

The exact commands and target order are in `MIGRATION_LEDGER_REPAIR.md`. Run them only after pulling the latest `main` branch and checking `supabase migration list`.

## Deployment gate

Production deployment remains blocked until:
- the Staging migration repair is run and `supabase migration list --remote=xmtyifmyumhrnswofcmj` shows matching local and remote versions;
- the additional reconciliation migration is recorded as applied in Production only after its current function and event-trigger definitions are rechecked;
- the Production migration list is confirmed to match all local migration files;
- a dry-run of `supabase db push --dry-run --remote=zpvhdlgtooofsgrhelcv` shows no unexpected schema migrations.

Do not run `supabase db push` against Production as part of this archive/repair task.
