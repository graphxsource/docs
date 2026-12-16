# GraphxServer.io docs app

A Next.js and Fumadocs app for public GraphxServer.io documentation. Current topics cover organization API keys, the product catalog (PDB), a product mockup walkthrough, and the API reference. MCP documentation is preserved but hidden until it is updated.

## Run and check

From the repository root:

```bash
pnpm --filter gxsio dev
pnpm --filter gxsio types:check
pnpm --filter gxsio build
```

## Content and routes

- `content/docs`: Root documentation content, served at `/docs`.
- `content/docs/api-keys`: Key creation, rotation, revocation, and request authentication.
- `content/docs/mockups.mdx` covers product selection, artwork submission, and status polling.
- `content/docs/api` contains the API overview and generated V1, V2, and health reference pages.
- `content/docs/api/pdb` contains the catalog guide and four generated groups of catalog operations.
- `content/docs/mcp`: Hidden MCP connection instructions and tool examples. Keep this folder. `source.config.ts` excludes it from public routes, search, and LLM content.
- `public/images/api-keys`: Images used by the key management guide.
- `public/openapi/gxsio.json`: Schema snapshot used to render the API reference.
- `src/app/(home)/page.tsx`: Landing page.

Models and contributors must update this README, the root README, the landing page, and the docs index as topics begin populating the docs and whenever coverage changes. Keep the home page's cards and starting points tied to existing public pages. Remove boilerplate examples and references to other microservices from imported content.

## Generate the API reference

```bash
# Regenerate pages from the checked-in schema.
pnpm --filter gxsio gxsio:openapi

# Download the production schema and regenerate pages.
pnpm --filter gxsio gxsio:openapi:refresh
```

The script writes pages to `content/docs/api`, preserving the root `/docs/api` URLs. Review refreshed schemas and generated content for public suitability before publishing. Commit the snapshot and generated pages together, and update the contract review date in `content/docs/api/index.mdx`. Builds use the local snapshot.

Both commands apply the public English descriptions and the request schemas in `scripts/public-contract.mjs`. This adds the production URL, organization API key requirements, and V1 request bodies to the downloadable schema. The playground uses the same file.

The generator uses `https://beta.api.graphxserver.io` for both schema refresh and the public playground. The catalog guide links to generated operation headings. Check those anchors after changing summaries.

`scripts/pdb.mjs` selects reviewed catalog operations, checks their permissions and success responses, and removes private options and model namespaces. New catalog operations stay out of the site until added to this list. The refresh command stops on an unknown operation outside the catalog. Review new paths, schema components, descriptions, and examples before including them in the public snapshot. If the hosted schema is unavailable, use the checked-in snapshot and verify changes against the API contract.

## English API documentation

The schema snapshot and generated reference use manually translated English summaries and descriptions. `scripts/gxsio-openapi.en.json` stores the reviewed translations by JSON Pointer. The generator applies them before saving the schema and generating pages. It stops if a translated field no longer exists, so review the upstream change and update the translation path before retrying.

When refreshing the schema, review new and changed prose for Spanish text and add English translations to that file. Keep API paths, operation IDs, parameter names, and payload fields unchanged. Replace identifying values in examples with fictional data. Regenerate the reference after editing the snapshot so headings, anchors, and search metadata agree with the rendered pages.
