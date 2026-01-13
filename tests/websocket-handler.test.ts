import { expect, test } from "bun:test";
import { websocketHandlers } from "../src/websocket/handlers";
import type { RequestContext } from "../src/types";

class FakeWebSocket {
  events = new Map<string, Set<(...args: unknown[]) => void>>();
  sent: string[] = [];

  addEventListener(type: string, handler: (event: unknown) => void) {
    const listeners = this.events.get(type) ?? new Set();
    listeners.add(handler);
    this.events.set(type, listeners);
  }

  dispatch(type: string, event: unknown) {
    const listeners = this.events.get(type);
    listeners?.forEach((handler) => handler(event));
  }

  send(data: string) {
    this.sent.push(data);
  }
}

const buildContext = (): RequestContext => {
  const url = new URL("http://localhost/api/ws");
  return {
    request: new Request(url),
    response: undefined,
    url,
    params: {},
    query: url.searchParams,
    state: {},
    env: {
      port: 0,
      basePath: "",
      logger: {
        info: () => {},
        warn: () => {},
        error: () => {},
      },
    },
    headers: new Headers(),
  };
};

test("websocket handler replies to messages with acknowledgement", () => {
  const handler = websocketHandlers["/api/ws"];
  if (!handler) {
    throw new Error("handler missing");
  }

  const socket = new FakeWebSocket();
  const ctx = buildContext();

  handler(socket as unknown as WebSocket, ctx);

  socket.dispatch("open", {});
  expect(socket.sent.length).toBe(1);
  expect(socket.sent[0]).toContain("welcome");

  socket.dispatch("message", { data: "hello" });
  expect(socket.sent.length).toBe(2);
  expect(socket.sent[1]).toContain("message received");
});
