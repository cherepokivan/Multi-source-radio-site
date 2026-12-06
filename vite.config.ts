import { defineConfig } from "vitest/config";
import { loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { getRuntimePublicConfig } from "./api/_lib/config";

function localPublicConfig(env: NodeJS.ProcessEnv): Plugin {
  return {
    name: "local-public-config",
    configureServer(server) {
      server.middlewares.use("/api/public-config", (request, response, next) => {
        if (request.url !== "/") {
          next();
          return;
        }
        if (request.method !== "GET") {
          response.setHeader("Allow", "GET");
          response.statusCode = 405;
          response.end(JSON.stringify({ error: "method_not_allowed" }));
          return;
        }
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.setHeader("Cache-Control", "no-store");
        try {
          response.statusCode = 200;
          response.end(JSON.stringify(getRuntimePublicConfig({ ...process.env, ...env })));
        } catch (error) {
          response.statusCode = 500;
          response.end(JSON.stringify({ error: "invalid_public_configuration", message: error instanceof Error ? error.message : "Invalid configuration" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), localPublicConfig(env)],
    test: {
      environment: "node",
      include: ["src/**/*.test.ts", "src/**/*.test.tsx", "api/**/*.test.ts"],
      restoreMocks: true,
    },
  };
});
