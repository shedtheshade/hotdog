import type { Middleware } from "../types";

export const loggerMiddleware: Middleware = async (ctx, next) => {
  const start = performance.now();
  ctx.env.logger.info("request:start", { url: ctx.url.pathname, method: ctx.request.method });
  await next();
  const duration = (performance.now() - start).toFixed(2);
  ctx.env.logger.info("request:end", { url: ctx.url.pathname, duration });
};

export const jsonBodyParser: Middleware = async (ctx, next) => {
  const contentType = ctx.request.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    try {
      ctx.state.body = await ctx.request.json();
    } catch {
      ctx.state.body = undefined;
    }
  }
  await next();
};
