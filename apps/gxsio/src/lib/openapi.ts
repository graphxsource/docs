import { createOpenAPI } from "fumadocs-openapi/server";

// The playground and the downloadable reference use the same public schema.
export const openapi = createOpenAPI({
  input: ["./public/openapi/gxsio.json"],
});
