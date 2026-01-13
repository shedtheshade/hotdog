# Server Orchestration

`startServer(config)` in `src/server/index.ts` boots Bun via `Bun.serve`. Key configuration options:

- `port` & `basePath` – defaults to `3000` and `""`, but you can override them for adapters or mounted APIs.
- `middleware` – global middleware that wraps every request before route-specific middleware.
- `router` – the router returned by [`createRouter`](router.md); `startServer` calls `router.resolve(ctx)` to match the incoming request, injects `ctx.params`, and extends the middleware pipeline with router-level and route-level middleware.
- `hooks` – lifecycle hooks (`beforeStart`, `afterStart`, `beforeStop`, `afterStop`) so you can connect logging, database warm-up, or cleanup logic.
- `logger` – if not provided, `startServer` creates a console-based logger implementing the `Logger` interface from `src/types.ts`.
- `websocketHandlers` – a route map (`{ "/ws": handler }`) where `handler` receives the upgraded `WebSocket` and the current `RequestContext`. Bun now performs the upgrade via `server.upgrade(req)` inside the `fetch` handler, indexing contexts by the `sec-websocket-key` header. When the `websocket.open` hook fires we pull the queued context for that handshake and invoke your handler so you can attach `message`/`close` listeners.

Each request is given a `RequestContext` containing the `request`, `url`, `headers`, `query`, `state`, and the shared `env` object (`port`, `basePath`, `logger`, `staticDir`). After the middleware pipeline runs, `startServer` ensures a `Response` exists (404 by default) and returns it to Bun.

`startServer` also sets a default error handler that logs via the environment logger and replies with `500 Internal Server Error` when route handlers throw.

Pair this module with the middleware and router guides above to understand how the whole stack composes inside Bun's native server loop.
