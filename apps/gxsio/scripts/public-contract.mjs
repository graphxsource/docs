// V1 operations use a tObject envelope that is missing from the exported schema.
const string = { type: "string" };
const number = { type: "number" };
const boolean = { type: "boolean" };
const integer = { type: "integer" };
const company = { ...string, example: "Acme", maxLength: 255 };
const supplier = { ...string, example: "7" };
const product = { ...string, example: "TEE-100" };
const part = { ...string, example: "TEE-100-WH" };
const location = { ...string, example: "Full Front" };
const artwork = {
  ...string,
  format: "uri",
  example: "https://cdn.example.com/logo.png",
};
const order = { ...string, example: "MCKP-1A2B3C4D" };
const view = { ...integer, minimum: 1, example: 38 };
const object = (properties, required) => ({
  type: "object",
  properties,
  required,
});
const array = (items, maxItems, minItems = 1) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });

const commonLocation = {
  artURL: artwork,
  decorationMethod: {
    ...string,
    nullable: true,
    description: "Decoration method available for this location.",
  },
  heightInc: number,
  widthInc: number,
  effects: ref("ArtworkEffects"),
  gridLines: ref("GridLines"),
  drawSmartBackground: boolean,
  backgroundColor: { ...string, example: "#ffffff" },
  instructions: { ...string, deprecated: true },
};

const renderOptions = {
  mockupRequestType: { ...string, enum: ["Standard", "Premium"] },
  PONumber: { ...string, example: "ACME-1042" },
  OutputFileFormat: {
    ...string,
    default: "png",
    enum: ["png", "jpg", "jpeg", "webp", "pdf"],
  },
  pdfPageSize: ref("PageSize"),
  ShowBoundingBox: boolean,
  measurementFormat: {
    ...string,
    enum: ["decimal", "fraction"],
    default: "decimal",
  },
  upscaleTo: { ...integer, minimum: 1, maximum: 4 },
};

const models = {
  PageSize: object({ width: number, height: number }),
  ArtworkEffects: object({
    embroidery: boolean,
    removeBackground: boolean,
    removeAllWhite: boolean,
    removeWhiteBackground: boolean,
  }),
  GridLines: object(
    { left: boolean, top: boolean, right: boolean, bottom: boolean },
    ["left", "top", "right", "bottom"],
  ),
  SingleViewLocation: object({ LocationName: location, ...commonLocation }, [
    "LocationName",
    "artURL",
  ]),
  SingleViewProduct: object(
    {
      ProductPartId: part,
      supplierId: supplier,
      ProductViewId: { ...view, minimum: 0 },
      mockupRequestOrderProductLocation: array(ref("SingleViewLocation"), 50),
    },
    ["ProductPartId", "supplierId", "mockupRequestOrderProductLocation"],
  ),
  MultiViewLocation: object({ locationName: location, ...commonLocation }, [
    "locationName",
    "artURL",
  ]),
  MockupView: object(
    {
      productViewID: view,
      mockupRequestOrderProductViewLocations: array(
        ref("MultiViewLocation"),
        50,
      ),
    },
    ["productViewID", "mockupRequestOrderProductViewLocations"],
  ),
  MultiViewProduct: object(
    {
      productPartID: part,
      supplierID: { ...integer, example: 7 },
      mockupRequestOrderProductViews: array(ref("MockupView"), 20),
    },
    ["productPartID", "supplierID", "mockupRequestOrderProductViews"],
  ),
};

const mockupBodies = {
  GetProductPartsByProductID: object(
    { productID: product, companyName: company, supplierId: supplier },
    ["productID"],
  ),
  GetProductViewSpecs: object(
    {
      productViewIds: array(integer, 50),
      outputFileFormat: string,
      companyName: company,
      pdfPageSize: ref("PageSize"),
    },
    ["productViewIds"],
  ),
  GetProductMockupRequestExternal: object(
    {
      CompanyName: company,
      ...renderOptions,
      mockupRequestOrderProduct: array(ref("SingleViewProduct"), 1),
    },
    ["CompanyName", "mockupRequestType", "mockupRequestOrderProduct"],
  ),
  CreateMockupOrderForMultipleViews: object(
    {
      companyName: company,
      ...renderOptions,
      mockupOrderProduct: ref("MultiViewProduct"),
    },
    ["companyName", "mockupRequestType", "mockupOrderProduct"],
  ),
  GetProductMockupRequestStatus: object(
    { CompanyName: company, MockupOrderNumber: order },
    ["CompanyName", "MockupOrderNumber"],
  ),
  GetStatusForMultipleViewMockup: object(
    {
      CompanyName: company,
      mockupOrderNumber: order,
      regenerateProductViewID: {
        ...integer,
        minimum: 0,
        nullable: true,
        description:
          "Omit to check status. A positive ID requests regeneration of that view.",
      },
    },
    ["CompanyName", "mockupOrderNumber"],
  ),
  GetProductLineMockupRequestExternal: object(
    {
      CompanyName: company,
      PONumber: renderOptions.PONumber,
      ProductLineOrderArtDetails: array(
        object({ ArtURL: artwork, Instructions: string }, ["ArtURL"]),
        50,
      ),
      ProductLineIds: array(
        { ...string, pattern: "^PDLN-[0-9A-F]{8}$", example: "PDLN-1A2B3C4D" },
        20,
      ),
      BaseColorIds: array(integer, undefined, 0),
    },
    ["CompanyName", "ProductLineOrderArtDetails", "ProductLineIds"],
  ),
  GetProductLineMockupRequestStatus: object(
    {
      CompanyName: company,
      ProductLineMockupOrderNumber: { ...string, example: "GRPL-1A2B3C4D" },
    },
    ["CompanyName", "ProductLineMockupOrderNumber"],
  ),
};

const aliasFields = {
  name: { ...string, minLength: 1, maxLength: 255 },
  isDefault: boolean,
};
const id = { ...integer, minimum: 1 };
const aliasBodies = {
  CreateLocationAlias: object(
    {
      companyName: company,
      productViewId: view,
      locationId: id,
      ...aliasFields,
    },
    ["companyName", "productViewId", "locationId", "name"],
  ),
  UpdateLocationAlias: object(
    {
      companyName: company,
      alias: array(object({ id, ...aliasFields }, ["id"]), 50),
    },
    ["companyName", "alias"],
  ),
  DeleteLocationAlias: object({ companyName: company, id }, [
    "companyName",
    "id",
  ]),
};

const productLine = object(
  {
    CompanyName: company,
    Title: string,
    Description: string,
    Category: string,
    Tags: array(string, 50, 0),
    Public: boolean,
    Products: array(
      object(
        {
          ProductId: product,
          SupplierId: supplier,
          ColorIds: array(string, 100, 0),
          ViewIds: array(view, 100, 0),
        },
        ["ProductId"],
      ),
      50,
    ),
  },
  ["CompanyName", "Title", "Category", "Products"],
);

function addBodies(schema, group, bodies) {
  for (const [name, body] of Object.entries(bodies)) {
    const operation = schema.paths[`/api/${group}/${name}`].post;
    operation.requestBody = {
      required: true,
      content: {
        "application/json": { schema: object({ tObject: body }, ["tObject"]) },
      },
    };
  }
}

export const productionUrl = "https://beta.api.graphxserver.io";

export function applyPublicContract(schema) {
  schema.info.title = "GraphxServer.io API";
  schema.servers = [{ url: productionUrl, description: "Production" }];
  schema.tags = schema.tags.filter((tag) => tag.name !== "Metrics");
  const legacy = schema.tags.find((tag) => tag.name === "Legacy V1");
  if (legacy) legacy.description = "Legacy public API contract";
  schema.components.securitySchemes = {
    bearer: {
      scheme: "bearer",
      bearerFormat: "GXS_O-*",
      type: "http",
      description:
        "An organization API key (GXS_O-...) sent as Authorization: Bearer GXS_O-...",
    },
  };
  delete schema.components.schemas.HealthCheckDto.properties.checks.example;
  schema.paths["/api/Security/GetGraphXServerAPIToken"].post.deprecated = true;
  Object.assign(schema.components.schemas, models);
  addBodies(schema, "ProductMockupRequest", mockupBodies);
  addBodies(schema, "Product", aliasBodies);
  addBodies(schema, "ProductLine", { create: productLine });

  for (const [path, item] of Object.entries(schema.paths)) {
    if (path.startsWith("/health") || path.startsWith("/api/Security/"))
      continue;
    for (const method of ["get", "post", "patch", "delete", "put"]) {
      const operation = item[method];
      if (operation) operation.security = [{ bearer: [] }];
    }
    if (!path.startsWith("/api/Product")) continue;
    for (const parameter of item.get?.parameters ?? []) {
      if (
        ["companyname", "customername", "supplierid", "page"].includes(
          parameter.name.toLowerCase(),
        )
      ) {
        parameter.required = false;
      }
    }
  }
}
