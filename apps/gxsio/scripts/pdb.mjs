// Only publish reviewed operations. A POST can be a read, so record access
// separately from the HTTP method and check it against the live contract.
const groups = {
  "Products and suppliers": {
    "GET product/list": "Search products",
    "GET product/detailBySku": "Find a product by SKU",
    "GET product/findByProductPart": "Find a product by part",
    "GET product/GetProductsDetailsByPartIdList":
      "Look up several product parts",
    "GET product/GetProductsForProductLineCreation":
      "Find products for a product line",
    "GET product/GetProductDetailsOnProductId": "Get a product by ID",
    "GET product/GetProductDetailsOnProductIdList":
      "Look up several product IDs",
    "GET product/GetProductDetailsOnExternalIDList":
      "Look up external product IDs",
    "POST product/GetProductPartOnStyleNumber":
      "Find a part by style and color",
    "POST ProductPart/GetProductPartDetails": "Get product part details",
    "GET ourItems/list": "List your organization's items",
    "GET supplier/all": "List suppliers",
    "GET supplier/publiclyAvailable": "List public suppliers",
    "POST product/create": "Create a product",
    "POST productRequest/Create": "Submit a product request",
    "POST company/toggleSupplier": "Change supplier availability",
  },
  "Views and locations": {
    "GET product/GetMappedSupplierLocationsForProduct":
      "Find mapped supplier locations",
    "GET ProductView/GetProductViews": "List product views",
    "GET productView/Locations": "List locations on a view",
    "GET LocationMap/GetListOfMapsByProductId": "List maps for a product",
    "GET LocationMap/GetListOfLocationsByMapID": "List locations on a map",
    "GET product/GetProductMapStatusOnImageURL":
      "Check map status by image URL",
    "GET product/GetProductDetailsOnMapId": "Find a product by map ID",
    "POST productView/addLocations": "Add locations to a view",
    "POST v2/productView/generateAndSave": "Generate and save a preview",
    "POST v2/productViewPremium/runGenerating": "Start a Premium render",
    "POST v2/productViewPremium/check": "Check a Premium render",
  },
  Colors: {
    "GET color/GetAllBaseColors": "List base colors",
    "GET colorLibrary/all": "Find color libraries",
    "POST colors/getByLibrary": "List colors by library",
    "GET colors/getByName": "Find a swatch by name",
    "POST substitutionLibrary/colorSwatches": "Find substitute colors",
  },
  "Templates and artwork": {
    "GET productView/GetProductsTemplateRequestListView":
      "Search template requests with GET",
    "POST productView/GetProductsTemplateRequestListView":
      "Search template requests with POST",
    "GET productView/GetArtworkOrderDetailsOnViewId":
      "Get artwork order details with GET",
    "POST productView/GetArtworkOrderDetailsOnViewId":
      "Get artwork order details with POST",
    "POST productView/SaveTemplateRequest": "Request a template",
    "POST productView/saveTemplateOrderStatus": "Update a template order",
    "GET VirtualProofsFile/templates": "Find proof templates",
    "POST VirtualProofsFile/TemplateInfo": "Get proof template details",
    "POST VirtualProofsFile/GenerateTemplate": "Generate a proof",
    "POST VirtualProofsFile/GenerateBatchTemplates":
      "Generate a batch of proofs",
  },
};

const writes = new Set([
  "product/create",
  "productRequest/Create",
  "company/toggleSupplier",
  "productView/addLocations",
  "v2/productView/generateAndSave",
  "v2/productViewPremium/runGenerating",
  "productView/SaveTemplateRequest",
  "productView/saveTemplateOrderStatus",
  "VirtualProofsFile/GenerateTemplate",
  "VirtualProofsFile/GenerateBatchTemplates",
]);

const privateOptions = new Set([
  "websiteSource",
  "environment",
  "customerContainerName",
  "isForTesting",
  "destinationSasUrl",
  "useDestinationSas",
  "useExternalAzure",
  "hasPartialAzureTarget",
]);

// Follow only references reachable from public operations. Keep wire field
// names intact and replace implementation namespaces with short model names.
function publicModels(source, output) {
  const names = new Map();
  function copy(value) {
    if (Array.isArray(value)) return value.map(copy);
    if (!value || typeof value !== "object") return value;
    if (value.$ref) {
      const key = value.$ref.replace("#/components/schemas/", "");
      const name = key.endsWith(".JToken")
        ? "TemplateField"
        : key.split(".").at(-1);
      const ref = `#/components/schemas/${name}`;
      if (!names.has(key)) {
        if (!source[key] || Object.hasOwn(output, name)) {
          throw new Error(
            `Review missing or conflicting catalog model: ${name}`,
          );
        }
        names.set(key, name);
        output[name] = copy(source[key]);
      }
      return { $ref: ref };
    }
    const result = {};
    for (const [key, field] of Object.entries(value)) {
      if (privateOptions.has(key)) continue;
      if (
        key === "required" &&
        Array.isArray(field) &&
        field.some((property) => privateOptions.has(property))
      ) {
        throw new Error(
          "Review newly required catalog fields before publishing",
        );
      }
      result[key] = copy(field);
    }
    return result;
  }
  return copy;
}

const errors = {
  400: "Malformed request",
  401: "Authentication required",
  403: "Check the key's permissions and access to this resource",
  404: "Resource not found",
  405: "Method not allowed",
  409: "Request conflicts with the current state of the resource",
  410: "Resource no longer available",
  413: "Payload too large",
  415: "Unsupported media type",
  422: "Check the request fields and identifiers",
  429: "Too many requests",
  500: "The API could not complete the request",
  502: "The API could not retrieve the requested result",
  503: "Service temporarily unavailable",
  default: "Other request error",
};

export function prepareCatalog(schema) {
  const source = schema.components.schemas;
  const models = {};
  const copy = publicModels(source, models);
  const catalog = {};
  const responses = {};
  for (const [group, operations] of Object.entries(groups)) {
    for (const [key, summary] of Object.entries(operations)) {
      const [verb, suffix] = key.split(" ");
      const path = `/api/pdb/${suffix}`;
      const method = verb.toLowerCase();
      const op = schema.paths[path]?.[method];
      const permission = writes.has(suffix)
        ? "gxsio.pdb.write"
        : "gxsio.catalog.read";
      if (!op?.responses[200] || !op.description.includes(permission)) {
        throw new Error(`Review catalog operation: ${key}`);
      }
      let description = `Requires \`${permission}\`.`;
      if (method === "get" && op.requestBody) {
        description += schema.paths[path].post
          ? " Use POST on this same path to send JSON from the playground."
          : " Use curl with `--request GET --json` to send a JSON body. Browsers cannot send a body with GET.";
      }
      const operation = {
        operationId: op.operationId,
        tags: [`PDB · ${group}`],
        summary,
        description,
        parameters: copy(op.parameters),
        requestBody: copy(op.requestBody),
        responses: { 200: copy(op.responses[200]) },
      };
      for (const code of Object.keys(op.responses)) {
        if (code === "200") continue;
        if (!errors[code]) throw new Error(`Review catalog response: ${code}`);
        const name = `CatalogError${code}`;
        responses[name] ??= {
          description: errors[code],
          content: {
            "application/problem+json": {
              schema: { $ref: "#/components/schemas/CatalogProblem" },
            },
          },
        };
        operation.responses[code] = { $ref: `#/components/responses/${name}` };
      }
      catalog[path] ??= {};
      catalog[path][method] = operation;
    }
  }

  const problem = source.GxsioPdbProblemDetails;
  delete problem.properties.code.example;
  problem.properties.requiredPermission = {
    type: "string",
    description:
      "Additional permission needed for this resource, when available.",
  };
  models.CatalogProblem = problem;
  for (const path of Object.keys(schema.paths)) {
    if (path.startsWith("/api/pdb/")) delete schema.paths[path];
  }
  for (const name of Object.keys(source)) {
    if (/^PdbV\d+_|^GxsioPdb/.test(name)) delete source[name];
  }
  schema.tags = schema.tags.filter((tag) => tag.name !== "PDB");
  Object.assign(schema.paths, catalog);
  Object.assign(source, models);
  schema.components.responses = responses;
}
