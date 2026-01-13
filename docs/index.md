# Hotdog Framework Docs

Hotdog is intended as a Bun-native middleware framework with deterministic lifecycle hooks, a composable router surface, and future-ready WebSocket support. These docs are structured around the framework's key features and the primary methods you will interact with.

## Feature Map

- **Middleware pipeline** – see [middleware.md](middleware.md) for how Hotdog composes middleware stacks, default helpers, and error handling hooks.
- **Router builder** – the [router.md](router.md) page explains route registration, parameter matching, and how middleware is scoped per route.
- **Server bootstrap** – the [server.md](server.md) guide covers `startServer`, lifecycle hooks, the framework environment, and how you can extend logging or add global middleware.

Use the links above to dive method-wise into each subsystem. Each doc references the key exported functions so you can tie documentation to the actual implementation in `src/`.
