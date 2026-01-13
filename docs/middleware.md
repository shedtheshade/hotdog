# Middleware Pipeline

Hotdog dispatches each request through a composed middleware stack before handing it to the matched route handler. The entry points are:

- `composeMiddleware(middlewares, handler)` – builds a chained execution order where every middleware receives `(ctx, next)` and must call `await next()` (or resolve `next()`) to continue. It guards against double `next()` calls and bubbles control to the provided `handler`.
- `runMiddlewarePipeline(ctx, middleware, finalHandler, onError?)` – executes the composed pipeline, provides a final no-op for Bun, and routes any thrown errors to the optional `onError` (the default logs via Bun's console).

Middleware receives a `RequestContext` with the incoming `request`, populated `params`, shared `state`, and the framework `env` (see [server.md](server.md) for how the env is constructed).

## Included middleware examples

- `loggerMiddleware` – records request start/end with `performance.now()` timing and logs via the environment logger.
- `jsonBodyParser` – inspects the `content-type` header and, when JSON is detected, populates `ctx.state.body` or leaves it `undefined` on parse failure.

You can add more middleware to the global stack, router-level stack (via `router.use(...)`), and route-local stack by passing additional arrays to `registerRoute` helpers from [router.md](router.md).
