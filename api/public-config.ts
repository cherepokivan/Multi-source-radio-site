import type { ApiRequest, ApiResponse } from "./_lib/http";
import { getRuntimePublicConfig } from "./_lib/config";
import { noStore } from "./_lib/http";

export default function handler(request: ApiRequest, response: ApiResponse): void {
  noStore(response);
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "method_not_allowed" });
    return;
  }
  try {
    response.status(200).json(getRuntimePublicConfig());
  } catch (error) {
    response.status(500).json({ error: "invalid_public_configuration", message: error instanceof Error ? error.message : "Invalid configuration" });
  }
}
