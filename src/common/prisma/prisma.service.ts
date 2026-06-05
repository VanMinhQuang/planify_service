import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaClient } from "@prisma/client";

type PrismaQueryEvent = {
  duration: number;
  query: string;
};

type PrismaClientWithQueryEvents = PrismaClient & {
  $on(event: "query", callback: (event: PrismaQueryEvent) => void): void;
};

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(private readonly config: ConfigService) {
    super({
      log:
        config.get<string>("PRISMA_QUERY_LOGGING") === "true"
          ? [{ emit: "event", level: "query" }]
          : [],
    });

    if (config.get<string>("PRISMA_QUERY_LOGGING") === "true") {
      (this as PrismaClientWithQueryEvents).$on("query", (event) => {
        const slowQueryMs = config.get<number>("SLOW_QUERY_MS") ?? 100;
        const payload = {
          event: "db.query",
          durationMs: event.duration,
          slow: event.duration >= slowQueryMs,
          query: event.query.replace(/\s+/g, " ").trim(),
        };
        if (event.duration >= slowQueryMs) {
          this.logger.warn(JSON.stringify(payload));
        } else {
          this.logger.log(JSON.stringify(payload));
        }
      });
    }
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log("Prisma connected");
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log("Prisma disconnected");
  }
}
