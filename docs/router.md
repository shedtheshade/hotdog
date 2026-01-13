# Router Builder

Hotdog's routing layer (`createRouter`) gives you a mountable router with:

1. **Base path normalization** – routers can set `basePath` and call `use`/`GET`/`POST` relative to that prefix.
2. **Middleware scoping** – call `router.use(...)` to add middleware that runs before every route handled by that router, or pass a `routeMiddleware` array when registering a single route.
3. **Type-safe method helpers** – `router.GET(path, handler, middleware?)` and `router.POST(...)` (with more HTTP helpers to be added) register routes with a normalized path and compiled parameter matcher.

Routes are stored with a compiled RegExp that captures named parameters (`:id` becomes `(?<id>[^/]+)`), so `router.resolve(ctx)` can fill `ctx.params` before the handler runs. The router exposes:

- `routes()` – useful for introspection/testing.
- `resolve(ctx)` – called by `startServer` (see [server.md](server.md)) to find a match and merge route-specific middleware.
- `middleware()` – exposes the router-level middleware array so the server middleware pipeline can include it.

Extend the router by adding helpers for additional methods, nested routers, and WebSocket-specific routes once WebSocket routing helpers are introduced.
