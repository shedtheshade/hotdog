import type { Middleware, RequestContext } from "../types";

export type ErrorHandler = (err: unknown, ctx: RequestContext) => Promise<void> | void;

export function composeMiddleware(middlewares: Middleware[], handler: Middleware): Middleware {
  return async (ctx, next) => {
    let index = -1;

    const dispatch = async (i: number): Promise<void> => {
      if (i <= index) {
        throw new Error("next() called multiple times");
      }
      index = i;
      const fn = i === middlewares.length ? handler : middlewares[i];
      if (!fn) {
        return;
      }
      await Promise.resolve(fn(ctx, () => dispatch(i + 1)));
    };

    await dispatch(0);
    await next();
  };
}

export async function runMiddlewarePipeline(
  ctx: RequestContext,
  middleware: Middleware[],
  finalHandler: Middleware,
  onError?: ErrorHandler,
): Promise<void> {
  try {
    const pipeline = composeMiddleware(middleware, finalHandler);
    await pipeline(ctx, async () => {
      /* final noop for Bun.serve */
    });
  } catch (error) {
    await onError?.(error, ctx);
  }
}
