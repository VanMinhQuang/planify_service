import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";
import { CurrentUserPayload } from "../auth/current-user.decorator";

type RequestWithUser = Request & {
  user?: CurrentUserPayload;
  id?: string;
};

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggerMiddleware.name);

  constructor(private readonly config: ConfigService) {}

  use(request: RequestWithUser, response: Response, next: NextFunction) {
    const requestId =
      (request.headers["x-request-id"] as string | undefined) ?? randomUUID();
    const startedAt = Date.now();
    request.id = requestId;
    response.setHeader("x-request-id", requestId);

    this.logger.log(
      this.stringify({
        event: "api.request.start",
        requestId,
        method: request.method,
        path: request.originalUrl,
        ip: request.ip,
        userAgent: request.headers["user-agent"],
      }),
    );

    response.on("finish", () => {
      const durationMs = Date.now() - startedAt;
      const statusCode = response.statusCode;
      const payload = {
        event: "api.request.finish",
        requestId,
        method: request.method,
        path: request.originalUrl,
        statusCode,
        durationMs,
        slow: durationMs >= this.slowRequestMs,
        userId: request.user?.sub,
        responseBytes: response.getHeader("content-length"),
      };

      if (statusCode >= 500) {
        this.logger.error(this.stringify(payload));
      } else if (statusCode >= 400 || payload.slow) {
        this.logger.warn(this.stringify(payload));
      } else {
        this.logger.log(this.stringify(payload));
      }
    });
    next();
  }

  private get slowRequestMs() {
    return this.config.get<number>("SLOW_REQUEST_MS") ?? 1000;
  }

  private stringify(payload: Record<string, unknown>) {
    return JSON.stringify(payload);
  }
}
