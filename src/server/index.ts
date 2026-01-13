import path from "path";
import type { FrameworkEnv, LifecycleHooks, Middleware, RequestContext, WebSocketHandler } from "../types";
import type { Router } from "../router";
import { ErrorHandler, runMiddlewarePipeline } from "../middleware/pipeline";

const MIME_TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "application/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  svg: "image/svg+xml",
};

export const websocketSupport = true;

const getContentType = (pathname: string) => {
  const ext = path.extname(pathname).replace(/^\./, "").toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
};

const resolveStaticFilePath = (staticDir: string, pathname: string) => {
  const normalizedPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  if (!normalizedPath) {
    return undefined;
  }
  const resolved = path.resolve(staticDir, normalizedPath);
  if (!resolved.startsWith(path.resolve(staticDir))) {
    return undefined;
  }
  return resolved;
};

const serveStaticFile = async (ctx: RequestContext) => {
  if (!ctx.env.staticDir) {
    return undefined;
  }

  if (ctx.request.method !== "GET" && ctx.request.method !== "HEAD") {
    return undefined;
  }

  const filePath = resolveStaticFilePath(ctx.env.staticDir, ctx.url.pathname);
  if (!filePath) {
    return undefined;
  }

  try {
    const file = Bun.file(filePath);
    const stats = await file.stat();
    if (!stats.isFile) {
      return undefined;
    }

    const headers = new Headers({
      "content-type": getContentType(filePath),
    });

    if (ctx.request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    return new Response(file, { status: 200, headers });
  } catch {
    return undefined;
  }
};

export interface ServerConfig {
  port?: number;
  basePath?: string;
  middleware?: Middleware[];
  router?: Router;
  hooks?: LifecycleHooks;
  logger?: FrameworkEnv["logger"];
  websocketHandlers?: Record<string, WebSocketHandler>;
  staticDir?: string;
}

const createLogger = (custom?: FrameworkEnv["logger"]) => {
  if (custom) {
    return custom;
  }

  const log = (level: "info" | "warn" | "error") => (message: string, meta?: Record<string, unknown>) => {
    const note = meta ? { ...meta } : undefined;
    if (level === "info") {
      console.info(`[hotdog] ${message}`, note);
    } else if (level === "warn") {
      console.warn(`[hotdog] ${message}`, note);
    } else {
      console.error(`[hotdog] ${message}`, note);
    }
  };

  return {
    info: log("info"),
    warn: log("warn"),
    error: log("error"),
  };
};

const defaultErrorHandler: ErrorHandler = (error, ctx) => {
  ctx.env.logger.error("request:error", { error });
  if (!ctx.response) {
    ctx.response = new Response("Internal Server Error", { status: 500 });
  }
};

export async function startServer(config: ServerConfig = {}) {
  const port = config.port ?? 3000;
  const basePath = config.basePath ?? "";
  const middleware = config.middleware ?? [];
  const router = config.router;
  const hooks = config.hooks;
  const logger = createLogger(config.logger);
  const websocketHandlers = config.websocketHandlers;
  const staticDir = config.staticDir ? path.resolve(config.staticDir) : undefined;

  const env: FrameworkEnv = {
    port,
    basePath,
    logger,
    staticDir,
  };

  await hooks?.beforeStart?.();

  const pendingWebSockets = new Map<string, RequestContext>();
  const websocketOptions = websocketHandlers
    ? {
        open(ws: WebSocket) {
          const key = ws.request?.headers?.get("sec-websocket-key");
          const ctx = key ? pendingWebSockets.get(key) : undefined;
          if (key) {
            pendingWebSockets.delete(key);
          }
          if (!ctx) {
            ws.close(1002, "No pending context");
            return;
          }
          const handler = websocketHandlers[ctx.url.pathname];
          if (!handler) {
            ws.close(1002, "Handler missing");
            return;
          }
          handler(ws, ctx);
        },
      }
    : undefined;

  const server = Bun.serve({
    port,
    websocket: websocketOptions,
    fetch: async (request, srv) => {
      const url = new URL(request.url);

      const ctx: RequestContext = {
        request,
        response: undefined,
        url,
        params: {},
        query: url.searchParams,
        state: {},
        env,
        headers: request.headers,
      };

      const isWebSocketRequest = (request.headers.get("upgrade") ?? "").toLowerCase() === "websocket";
      if (websocketHandlers && isWebSocketRequest) {
      const handler = websocketHandlers[url.pathname];
      if (!handler) {
        return new Response("WebSocket route not found", { status: 404 });
      }

        const key = request.headers.get("sec-websocket-key");
        if (!key) {
          return new Response("Missing websocket key", { status: 400 });
        }

        pendingWebSockets.set(key, ctx);

        const upgraded = srv.upgrade(request);
        if (upgraded) {
          return undefined;
        }

        pendingWebSockets.delete(key);
        return new Response("WebSocket upgrade failed", { status: 500 });
      }

      const staticResp = await serveStaticFile(ctx);
      if (staticResp) {
        return staticResp;
      }

      const match = router?.resolve(ctx);
      if (match) {
        ctx.params = match.params;
      }

      const routeMiddleware = match?.route.middleware ?? [];

      const finalHandler: Middleware = async (innerCtx) => {
        if (match) {
          const maybeRes = await match.route.handler(innerCtx);
          if (maybeRes instanceof Response) {
            innerCtx.response = maybeRes;
            return;
          }
        }

        if (!innerCtx.response) {
          innerCtx.response = new Response("Not Found", { status: 404 });
        }
      };

      await runMiddlewarePipeline(
        ctx,
        [
          ...middleware,
          ...(router?.middleware() ?? []),
          ...routeMiddleware,
        ],
        finalHandler,
        defaultErrorHandler,
      );

      return ctx.response ?? new Response("Not Found", { status: 404 });
    },
  });

  await hooks?.afterStart?.();

  return server;
}
