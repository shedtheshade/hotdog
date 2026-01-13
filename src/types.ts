export type MaybePromise<T> = T | Promise<T>;

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export interface FrameworkEnv {
  port: number;
  basePath: string;
  logger: Logger;
  staticDir?: string;
}

export interface RequestContext {
  request: Request;
  response?: Response;
  url: URL;
  params: Record<string, string>;
  query: URLSearchParams;
  state: Record<string, unknown>;
  env: FrameworkEnv;
  headers: Headers;
}

export type Next = () => Promise<void>;

export type Middleware = (ctx: RequestContext, next: Next) => MaybePromise<void>;

export type RouteHandler = (ctx: RequestContext) => MaybePromise<Response | void>;

export type HTTPMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS" | "HEAD" | "WEBHOOK" | "WS";

export interface RouteDefinition {
  method: HTTPMethod;
  path: string;
  middleware: Middleware[];
  handler: RouteHandler;
}

export interface LifecycleHooks {
  beforeStart?: () => MaybePromise<void>;
  afterStart?: () => MaybePromise<void>;
  beforeStop?: () => MaybePromise<void>;
  afterStop?: () => MaybePromise<void>;
}

export interface WebSocketContext {
  socket: WebSocket;
  request: Request;
  env: FrameworkEnv;
  state: Record<string, unknown>;
  send(data: string | ArrayBufferLike | Blob | ArrayBufferView): void;
  close(code?: number, reason?: string): void;
}

export interface RouterConfig {
  basePath?: string;
  middleware?: Middleware[];
}

export type WebSocketHandler = (socket: WebSocket, ctx: RequestContext) => MaybePromise<void>;
