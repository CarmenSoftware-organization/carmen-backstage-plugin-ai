# carmen-backstage-plugin-ai

**AI Operations** for [Carmen Blue Backstage](https://github.com/CarmenSoftware-organization/carmen-backstage).
Run AI across Carmen: usage and cost per business unit, AI credit rates, and the micro-ai request log.

ดูแล AI ทั้งระบบ: การใช้และต้นทุนราย BU อัตรา AI credit และ request log ของ micro-ai

For platform admins only: every page needs its permission at backstage-wide scope. AI features that business
units use (such as the Purchase Request price finder) live in their own plugins.

Works like a WordPress plugin: production Backstage installs it from a signed `.zip` uploaded on
**/backstage/plugins** (no host rebuild). For development the host mounts this repo as a git submodule.

## Routes

| Route | Permission (backstage-wide) | Shows |
|---|---|---|
| `/ai-usage` | `ai_usage.read` | micro-ai status, AI credit rates and the enforce switch (edit needs `ai_credit.manage`), usage per day × BU × endpoint × model |
| `/ai-requests` | `ai_request_log.read` | request log with filters, one request's model calls and file hashes |

Nav rows sit in `navGroup.ai` after the Purchase Request price finder (order 20, 30).

## Backend this plugin needs

All calls go to the gateway's `api-system/ai/*` (carmen-turborepo-backend, `apps/backend-gateway/src/backstage/backstage_ai`),
which proxies micro-ai's read API (`/v1/usage`, `/v1/requests`, `/v1/status`) and the `ai_credit` config.
Ship order: micro-ai read API → gateway/business/cluster (lockstep) with the three permissions seeded
(`db:seed.permission`) → this plugin. Uploaded earlier, every page answers 404 or 403.

- `PATCH /api-system/ai/credit-rates` takes `{ rates?, enforce? }` and changes only what it receives. The card sends
  only the fields the user changed, so two admins editing different rates do not overwrite each other.
- micro-ai returns no total count for the request log: a page with fewer than 50 rows is the last one.
- A feature added to `enum_ai_credit_feature` after this release still shows, under its raw key, until its name is
  added to `i18n/*.ts` (`pages.aiFeature`).

## Host contract

- Import the host **only** through `@carmen/backstage-plugin-sdk/*` (`ui`, `hooks`, `api`, `utils`). ESLint
  `carmen/plugin-sdk-only` and `plugin:build` refuse anything else. `plugin.ts` may only `import type` from the SDK root.
- Strings live in `i18n/en.ts` and `i18n/th.ts` (`th` is typed as `en`, so a missing Thai key fails the build). Keys
  `nav.aiUsage`, `nav.aiRequests`, `pages.aiUsage.*`, `pages.aiRequests.*`, `pages.aiFeature.*` belong to this plugin.
  A key also defined in core or another plugin throws at load.
- Pages are `lazy()`, so the plugin adds nothing to the host's first bundle.

## Develop in the host (submodule)

```bash
git submodule add https://github.com/CarmenSoftware-organization/carmen-backstage-plugin-ai.git src/plugins/ai
```

The host registers it in `src/plugins/bundled.ts`, its strings in `bundledCatalogs.ts`, its catalog type in
`translations.ts`, and its nav rows in `registry.test.ts`. From the host root:

```bash
bun run typecheck && npx eslint src/plugins/ai && npx vitest run src/plugins/ai src/plugins/registry.test.ts
bun run plugin:build ai     # checks SDK-only imports without signing
```

Commit and push **in this repo first**, then commit the new submodule pointer in the host.

## Release (production)

1. Bump `version` in `plugin.ts` and push this repo. The same version cannot be uploaded twice.
2. From the host: `bun run plugin:pack ai` → `dist/plugins/carmen-backstage-plugin-ai-<version>.zip`, signed with the
   private key in `~/.carmen/` (keyId `carmen-2026`, or your own from `bun run plugin:keygen <keyId>`). Setup and key
   handling: the host's `docs/plugin-signing-setup.md`. The private key never goes into git or chat.
3. The gateway accepts the zip only if `BACKSTAGE_PLUGIN_PUBLIC_KEYS` holds the public key for that keyId.
4. Upload on **/backstage/plugins** as a super admin, turn it on, reload. Turn it off there to remove the pages.
