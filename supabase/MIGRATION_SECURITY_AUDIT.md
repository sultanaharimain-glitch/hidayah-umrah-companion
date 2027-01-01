# Security migration audit — Karin Hidayah Tour

Audit date: 2027-01-01

## Production migration ledger

Production project `zpvhdlgtooofsgrhelcv` reports these migration versions:

- `20270101000742_lock_down_role_helper_functions`
- `20270101003501_supabase_auth_defaults_and_private_role_helpers`
- `20270101022727_operations_policy_performance`
- `20270101115653_restrict_anon_public_schema_privileges`

The Production ledger also contains the application schema and feature migrations. This document does not claim that their original SQL source files have been recovered.

## Canonical SQL currently tracked on main

- `supabase/migrations/20270101115653_restrict_anon_public_schema_privileges.sql`
  - Filename now matches the Production migration version.
  - Revokes anonymous table/sequence/function access in `public`, then grants only SELECT on `public.packages`.
  - Hardens default privileges for objects created by `postgres`.
  - Does not attempt to alter Supabase-managed `supabase_admin` defaults.

- `supabase/migrations/20270101132633_sync_production_security_baseline.sql`
  - Reconciles Staging's `private.has_role` and `private.is_team` with the verified Production definitions and pins their `search_path` to empty.
  - Adds the Production `public.rls_auto_enable` event-trigger function and `ensure_rls` trigger.

## Staging deployment and verification

Staging project: `xmtyifmyumhrnswofcmj`

Applied through Supabase migration tooling:
- `restrict_anon_public_schema_privileges` — recorded in Staging as version `20270101132448`.
- `sync_production_security_baseline` — recorded in Staging as version `20270101132633`.

The anon migration version differs between environments: Production records `20270101115653`, while Staging's MCP-applied migration was assigned `20270101132448`. The SQL is idempotent and the Production-version file is tracked, but migration-ledger version normalization still requires a controlled Supabase CLI migration-repair workflow before relying on a single shared local migration history.

## Verified Staging security state

- 17/17 public tables have RLS enabled.
- 61 public RLS policies.
- `anon` has SELECT on one table only (`public.packages`).
- `anon` has zero table write grants.
- No `anon` default privileges for public tables, sequences, or functions created by `postgres`.
- `private.has_role` and `private.is_team` both use an empty `search_path`.
- The enabled `ensure_rls` event trigger is present.
- Supabase security advisor returned no findings for Staging at audit time.

## Historical source limitation

The Production migration ledger includes earlier security-relevant entries (`lock_down_role_helper_functions`, `supabase_auth_defaults_and_private_role_helpers`, and `operations_policy_performance`) whose original timestamped SQL files were not present in the inspected `main` migration directory. The current reconciliation migration records the verified final helper/trigger behavior for Staging, but it is not represented as a byte-for-byte recovery of those historical scripts. Do not mark the historical source archive as complete until those original SQL files are recovered or an explicitly approved canonical baseline replaces them.
