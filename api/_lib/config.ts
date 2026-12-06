import type { RadioChannel } from "../../src/types";

export interface RuntimePublicConfig {
  icecastBaseUrl: string;
  audioBackendUrl: string;
  audioBackendWsUrl: string;
  channels: RadioChannel[];
}

export function getRuntimePublicConfig(env: NodeJS.ProcessEnv = process.env): RuntimePublicConfig {
  return {
    icecastBaseUrl: normalizeUrl(env.ICECAST_PUBLIC_BASE_URL, ["https:"], "ICECAST_PUBLIC_BASE_URL"),
    audioBackendUrl: normalizeUrl(env.AUDIO_BACKEND_URL, ["https:"], "AUDIO_BACKEND_URL"),
    audioBackendWsUrl: normalizeUrl(env.AUDIO_BACKEND_WS_URL, ["wss:"], "AUDIO_BACKEND_WS_URL"),
    channels: parseChannels(env.RADIO_CHANNELS_JSON),
  };
}

export function parseChannels(value?: string): RadioChannel[] {
  if (!value?.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new TypeError("RADIO_CHANNELS_JSON must be valid JSON");
  }
  if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 100) {
    throw new TypeError("RADIO_CHANNELS_JSON must contain between 1 and 100 channels");
  }
  const ids = new Set<string>();
  const mounts = new Set<string>();
  return parsed.map((item, index) => {
    if (!isRecord(item)) throw new TypeError(`Channel ${index + 1} must be an object`);
    const channelId = requiredString(item.channelId, `channelId ${index + 1}`);
    const name = requiredString(item.name, `name ${index + 1}`);
    const mountpoint = requiredString(item.mountpoint, `mountpoint ${index + 1}`);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(channelId)) throw new TypeError(`Invalid channelId: ${channelId}`);
    if (ids.has(channelId)) throw new TypeError(`Duplicate channelId: ${channelId}`);
    if (!mountpoint.startsWith("/") || mountpoint.startsWith("/admin") || /[?#\r\n\u0000]/.test(mountpoint)) {
      throw new TypeError(`Invalid public Icecast mountpoint: ${mountpoint}`);
    }
    if (mounts.has(mountpoint)) throw new TypeError(`Duplicate mountpoint: ${mountpoint}`);
    ids.add(channelId);
    mounts.add(mountpoint);
    return { channelId, name, mountpoint };
  });
}

export function normalizeUrl(value: string | undefined, protocols: string[], label: string): string {
  if (!value?.trim()) return "";
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new TypeError(`${label} must be an absolute URL`);
  }
  if (!protocols.includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new TypeError(`${label} must use ${protocols.join(" or ")} and contain no credentials, query, or fragment`);
  }
  if (url.pathname !== "/") throw new TypeError(`${label} must be an origin without a path`);
  return url.origin;
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() !== value || !value) throw new TypeError(`${label} must be a non-empty string`);
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
