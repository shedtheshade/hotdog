import { startServer, websocketSupport } from "./src/server";
import { createRouter } from "./src/router";
import { jsonBodyParser, loggerMiddleware } from "./src/middleware/defaults";
import { websocketHandlers } from "./src/websocket/handlers";

const PORT = Number(process.env.PORT ?? 3000);

const router = createRouter({ basePath: "/api" });

router.GET("/", async (ctx) => {
  const payload = { status: "ok", time: new Date().toISOString() };
  return new Response(JSON.stringify(payload), {
    headers: { "content-type": "application/json" },
  });
});

router.POST("/echo", async (ctx) => {
  return new Response(JSON.stringify({ body: ctx.state.body ?? null }), {
    headers: { "content-type": "application/json" },
  });
});

router.GET("/sse", () => {
  let stopped = false;
  let timer: ReturnType<typeof setInterval>;

  const stream = new ReadableStream({
    start(controller) {
      let id = 0;

      timer = setInterval(() => {
        if (stopped) {
          clearInterval(timer);
          return;
        }

        try {
          controller.enqueue(
            `id: ${id}\ndata: ${JSON.stringify({ time: new Date().toISOString() })}\n\n`,
          );
          id += 1;
        } catch {
          stopped = true;
          clearInterval(timer);
        }
      }, 2_000);
    },

    cancel() {
      stopped = true;
      clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
});

router.GET("/ws/support", () => {
  return new Response(JSON.stringify({ supported: websocketSupport }), {
    headers: { "content-type": "application/json" },
  });
});

startServer({
  port: PORT,
  router,
  middleware: [loggerMiddleware, jsonBodyParser],
  hooks: {
    afterStart: () => {
      console.log(`[hotdog] listening on http://localhost:${PORT}`);
    },
  },
  staticDir: "./public",
  websocketHandlers,
})
  .then(() => {
    console.log("[hotdog] server launched");
  })
  .catch((error) => {
    console.error("[hotdog] server failed to start", error);
  });
