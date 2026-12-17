/**
 * The request path I design around, rendered by SystemDiagram. The ids are
 * tied to the diagram's node positions, so this stays in code rather than
 * in /content. Safe to import from client components.
 */
export const requestPath = [
  {
    id: "client",
    label: "Client",
    detail: "Next.js UI. Validated input, optimistic state, explicit error and empty states.",
  },
  {
    id: "edge",
    label: "Edge",
    detail: "Routing and caching before compute. Static where possible.",
  },
  {
    id: "auth",
    label: "Auth",
    detail: "Identity and permission checks resolved before business logic runs.",
  },
  {
    id: "api",
    label: "API",
    detail: "Typed request and response contracts. Errors have a shape the UI can use.",
  },
  {
    id: "data",
    label: "Postgres",
    detail: "Source of truth. Constraints protect integrity; queries stay explainable.",
  },
  {
    id: "cache",
    label: "Cache",
    detail: "Repeat reads served fast, with invalidation rules written next to the write path.",
  },
];
