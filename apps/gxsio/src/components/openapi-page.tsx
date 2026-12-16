"use client";

import "fumadocs-openapi/css/preset.css";

import { useResponseExamples } from "fumadocs-openapi/operation";
import { createCodeUsageGeneratorRegistry } from "fumadocs-openapi/requests/generators";
import { registerDefault } from "fumadocs-openapi/requests/generators/all";
import { createOpenAPIPage } from "fumadocs-openapi/ui";
import PlaygroundClient from "fumadocs-openapi/ui/playground/client";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { ReactNode } from "react";

function ResponseExamples({ children }: { children: ReactNode }) {
  const tabs = useResponseExamples();
  // Keep the default renderer for operations with documented success bodies.
  if (!tabs.some((tab) => tab.code === "200" && !tab.mediaType))
    return children;

  return (
    <Tabs
      groupId="fumadocs_openapi_responses"
      items={tabs.map((tab) => tab.code)}
    >
      {tabs.map(({ code, response, examples }) => (
        <Tab key={code} value={code}>
          {code === "200" ? (
            <p className="text-sm text-fd-muted-foreground">
              The API schema does not specify the response body for HTTP 200.
            </p>
          ) : (
            <>
              <p>{response.description}</p>
              {examples?.map(({ sample, label }) => (
                <CodeBlock key={JSON.stringify(sample)} title={label}>
                  <Pre>
                    <code>{JSON.stringify(sample, null, 2)}</code>
                  </Pre>
                </CodeBlock>
              ))}
            </>
          )}
        </Tab>
      ))}
    </Tabs>
  );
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
