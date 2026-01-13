import type { HTTPMethod, Middleware, RequestContext, RouteDefinition, RouteHandler, RouterConfig } from "../types";

interface RegisteredRoute extends RouteDefinition {
  matcher: RegExp;
  params: string[];
}

interface MatchResult {
  route: RegisteredRoute;
  params: Record<string, string>;
}

function compilePath(path: string): [RegExp, string[]] {
  const segments = path.split("/").filter(Boolean);
  const params: string[] = [];
  const pattern = segments
    .map((segment) => {
      if (segment.startsWith(":")) {
        const key = segment.slice(1);
        params.push(key);
        return `(?<${key}>[^/]+)`;
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  const regex = new RegExp(`^/${pattern}/?$`);
  return [regex, params];
}

export function createRouter(config: RouterConfig = {}) {
  const middleware: Middleware[] = [...(config.middleware ?? [])];
  const routes: RegisteredRoute[] = [];

  const basePath = config.basePath?.replace(/\/+$/, "") ?? "";

  const normalizedPath = (path: string) => {
    if (!path.startsWith("/")) {
      path = `/${path}`;
    }
    return `${basePath}${path}`.replace(/\/+/g, "/");
  };

  const registerRoute = (
    method: HTTPMethod,
    path: string,
    handler: RouteHandler,
    routeMiddleware: Middleware[] = [],
  ) => {
    const normalized = normalizedPath(path);
    const [matcher, params] = compilePath(normalized);
    routes.push({
      method,
      path: normalized,
      handler,
      middleware: [...routeMiddleware],
      matcher,
      params,
    });
  };

  const buildMatch = (ctx: RequestContext): MatchResult | undefined => {
    for (const route of routes) {
      if (route.method !== (ctx.request.method as HTTPMethod)) {
        continue;
      }
      const match = route.matcher.exec(ctx.url.pathname);
      if (!match) {
        continue;
      }
      const params: Record<string, string> = {};
      for (const name of route.params) {
        params[name] = match.groups?.[name] ?? "";
      }
      return { route, params };
    }
  };

  return {
    use(...middlewareToAdd: Middleware[]) {
      middleware.push(...middlewareToAdd);
    },

    GET(path: string, handler: RouteHandler, routeMiddleware?: Middleware[]) {
      registerRoute("GET", path, handler, routeMiddleware);
    },
    POST(path: string, handler: RouteHandler, routeMiddleware?: Middleware[]) {
      registerRoute("POST", path, handler, routeMiddleware);
    },
    // more helper methods can be added here later

    routes() {
      return routes;
    },

    resolve(ctx: RequestContext) {
      return buildMatch(ctx);
    },

    middleware: () => middleware,
  };
}

export type Router = ReturnType<typeof createRouter>;
