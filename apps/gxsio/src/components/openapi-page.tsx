"use client";

import "fumadocs-openapi/css/preset.css";

import { useOperation } from "fumadocs-openapi/operation";
import { createCodeUsageGeneratorRegistry } from "fumadocs-openapi/requests/generators";
import { registerDefault } from "fumadocs-openapi/requests/generators/all";
import { createOpenAPIPage } from "fumadocs-openapi/ui";
import PlaygroundClient from "fumadocs-openapi/ui/playground/client";
import type { ReactNode } from "react";

function ResponseExamples({ children }: { children: ReactNode }) {
  const { responses } = useOperation();
  const success = responses.find(({ status }) => status === "200");
  // A missing schema does not imply an empty response.
  if (success && !Object.keys(success.content).length) {
    return (
      <p className="mt-3 text-sm text-fd-muted-foreground">
        The API schema does not specify the response body for HTTP 200.
      </p>
    );
  }
  return children;
}

export const OpenAPIPage = createOpenAPIPage({
  codeUsages: registerDefault(createCodeUsageGeneratorRegistry()),
  playground: {
    render({ path, method, operation }) {
      if (method === "get" && operation.requestBody) {
        return (
          <div className="rounded-lg border bg-fd-card p-3 font-mono text-sm break-all">
            GET {path}
          </div>
        );
      }
      return <PlaygroundClient />;
    },
  },
  content: {
    renderAPIExampleLayout({ selector, usageTabs, responseTabs }) {
      return (
        <div className="prose-no-margin">
          {selector}
          {usageTabs}
          <ResponseExamples>{responseTabs}</ResponseExamples>
        </div>
      );
    },
  },
});
