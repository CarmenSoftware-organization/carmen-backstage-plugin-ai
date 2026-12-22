# carmen-backstage-plugin-ai

**AI Operations** for [Carmen Blue Backstage](https://github.com/CarmenSoftware-organization/carmen-backstage).
Manage the settings of the AI service (micro-ai): models, prompts, limits and rules.

จัดการค่าของบริการ AI (micro-ai): โมเดล prompt ขีดจำกัด และกฎ

For platform admins only: every page needs its permission at backstage-wide scope. AI features that business
units use (such as the Purchase Request price finder) live in their own plugins.

Works like a WordPress plugin: production Backstage installs it from a signed `.zip` uploaded on
**/backstage/plugins** (no host rebuild). For development the host mounts this repo as a git submodule.

## Routes

| Route | Permission (backstage-wide) | Shows |
|---|---|---|
| `/ai-config` | `ai_config.read` | the settings in use, one tab per feature; the draft; every past version |

Changing or testing anything (edit, test and discard the draft, publish, go back to a version) also needs `ai_config.manage` at
backstage-wide scope. Without it the page is read-only.

The nav row sits in `navGroup.ai` after the Purchase Request price finder (order 20).

## Backend this plugin needs

All calls go to the gateway's `api-system/ai/config` (carmen-turborepo-backend,
`apps/backend-gateway/src/backstage/backstage_ai_config`), which proxies micro-ai's `/v1/settings`; the contract is
micro-ai's `docs/api-settings.md`. Ship order: micro-ai → gateway/business/cluster (lockstep) with `ai_config.read` and
`ai_config.manage` seeded (`db:seed.permission`) → this plugin. Uploaded earlier, the page answers 404 or 403.

- The page draws tabs and fields from `GET /schema` and never names a setting, so a new setting in micro-ai needs no
  release here. Only the tab names live in `i18n/*.ts`; a tab without one shows its raw key.
- Every change sends back what the user last saw (`base_version`, `draft_updated_at`); a mismatch answers 409 and writes
  nothing. `draft_updated_at` is a token: pass the string on as it came, never through `Date`, which drops microseconds.
  On a 409 while saving, the page loads the newer document and puts the user's edits on top (`components/configForm.ts`).
- Publish and rollback answer the new version **without** `doc`, so the page loads the config again.
- **Test draft** sends one file and a JSON payload to `POST /test/:feature`; micro-ai runs it with the draft and with
  the version in use, so each run costs two AI calls. Allow 95 seconds in every proxy on the way. A feature that can be
  tested needs a sample payload in `components/testCases.ts` and a row in the gateway's `TEST_BODY`.
- `null` on a feature's setting means "use the General tab's value".

## Host contract

- Import the host **only** through `@carmen/backstage-plugin-sdk/*` (`ui`, `hooks`, `api`, `utils`). ESLint
  `carmen/plugin-sdk-only` and `plugin:build` refuse anything else. `plugin.ts` may only `import type` from the SDK root.
- Strings live in `i18n/en.ts` and `i18n/th.ts` (`th` is typed as `en`, so a missing Thai key fails the build). Keys
  `nav.aiConfig` and `pages.aiConfig.*` belong to this plugin.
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
