import type { RequestContext, WebSocketHandler } from "../types";

export const websocketHandlers: Record<string, WebSocketHandler> = {
  "/api/ws": (socket, ctx) => {
    socket.addEventListener("open", () => {
      socket.send(JSON.stringify({ event: "welcome", path: ctx.url.pathname }));
    });

    socket.addEventListener("message", (event) => {
      console.log(`[hotdog] ws message ${ctx.url.pathname} ${event.data}`);
      const payload = `${event.data} – message received`;
      socket.send(JSON.stringify({ message: payload }));
    });

    socket.addEventListener("close", () => {
      console.log(`[hotdog] ws closed ${ctx.url.pathname}`);
    });
  },
};
