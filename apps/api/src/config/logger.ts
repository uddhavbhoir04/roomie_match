import { pino } from "pino";

import { env, isProduction } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: "roomiematch-api" },
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.token"],
    censor: "[redacted]",
  },
  ...(isProduction
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname,service" },
        },
      }),
});
