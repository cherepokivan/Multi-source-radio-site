export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string | string[]): void;
  json(value: unknown): void;
}

export function noStore(response: ApiResponse): void {
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
}

export function headerValue(request: ApiRequest, name: string): string | undefined {
  const value = request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

export function isSameOrigin(request: ApiRequest): boolean {
  const origin = headerValue(request, "origin");
  const host = headerValue(request, "x-forwarded-host") ?? headerValue(request, "host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.split(",")[0]!.trim().toLowerCase();
  } catch {
    return false;
  }
}

export function jsonBody(request: ApiRequest): Record<string, unknown> | undefined {
  if (typeof request.body === "string") {
    try {
      const parsed: unknown = JSON.parse(request.body);
      return isRecord(parsed) ? parsed : undefined;
    } catch {
      return undefined;
    }
  }
  return isRecord(request.body) ? request.body : undefined;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
