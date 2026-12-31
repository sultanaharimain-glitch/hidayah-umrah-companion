<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Architecture
- The product is the Expo phone app in `expo/`; the TanStack Start web app is only its backend (no pages of its own), so the editor keeps previewing the phone app.
- Phone data goes only through zod operations under `src/routes/api/public/`, with shared schemas in `src/lib/api-schemas/`; row-level security stays the access rule, checked again in admin operations.
- Roles live in `public.user_roles` (`has_role`, `is_team`); jamaah status (calon/jamaah/alumni) is derived from booking statuses, never stored, so it cannot drift from the bookings.
- Agent commission is derived, never stored on bookings: per-jamaah amount per package in `public.package_commissions` × pax, by booking status (`commissionState`); a booking belongs to an agent only via `bookings.agent_id`, set when the agent registers it.
- Prayer times and qibla are computed on the phone (`expo/lib/prayer.ts`, `adhan`), so they work offline and need no location permission.
- Departure reminders are local notifications scheduled on the phone from the user's confirmed bookings (`expo/lib/reminders.ts`, kinds in `expo/lib/notices.ts`), so they need no push service and fire offline; team announcements are rows in `public.notifications`.
