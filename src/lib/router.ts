export type Route =
  | { name: "home" }
  | { name: "tree"; treeId: string; focus?: string }
  | { name: "guide" }
  | { name: "about" }
  | { name: "notFound" };

export function parseRoute(hash: string): Route {
  const clean = hash.replace(/^#/, "");
  const queryIndex = clean.indexOf("?");
  const pathPart = queryIndex === -1 ? clean : clean.slice(0, queryIndex);
  const queryPart = queryIndex === -1 ? "" : clean.slice(queryIndex + 1);
  const segments = pathPart.split("/").filter(Boolean);
  const query = new URLSearchParams(queryPart);

  if (segments.length === 0) return { name: "home" };
  if (segments[0] === "tree" && segments.length === 2 && segments[1]) {
    let treeId = segments[1];
    try {
      treeId = decodeURIComponent(treeId);
    } catch {
      // Malformed escape sequences keep the raw segment.
    }
    const focus = query.get("focus");
    return focus ? { name: "tree", treeId, focus } : { name: "tree", treeId };
  }
  if (segments[0] === "guide" && segments.length === 1) return { name: "guide" };
  if (segments[0] === "about" && segments.length === 1) return { name: "about" };
  return { name: "notFound" };
}

export function routeHash(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "guide":
      return "#/guide";
    case "about":
      return "#/about";
    case "tree":
      return `#/tree/${encodeURIComponent(route.treeId)}${
        route.focus ? `?focus=${encodeURIComponent(route.focus)}` : ""
      }`;
    default:
      return "#/";
  }
}
