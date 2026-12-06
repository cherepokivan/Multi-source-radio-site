import { describe, expect, it } from "vitest";
import { getRuntimePublicConfig, normalizeUrl, parseChannels } from "./config";

describe("public radio configuration", () => {
  it("does not invent a channel or stream URL when deployment values are missing", () => {
    expect(getRuntimePublicConfig({})).toEqual({
      icecastBaseUrl: "",
      audioBackendUrl: "",
      audioBackendWsUrl: "",
      channels: [],
    });
  });

  it("parses only explicitly configured channels", () => {
    expect(parseChannels('[{"channelId":"main","name":"Главный эфир","mountpoint":"/main.opus"}]')).toEqual([
      { channelId: "main", name: "Главный эфир", mountpoint: "/main.opus" },
    ]);
  });

  it("rejects malformed or duplicate channel IDs and mountpoints", () => {
    expect(() => parseChannels("not-json")).toThrow("valid JSON");
    expect(() => parseChannels('[{"channelId":"main","name":"A","mountpoint":"relative"}]')).toThrow("Invalid public Icecast mountpoint");
    expect(() => parseChannels('[{"channelId":"main","name":"A","mountpoint":"/one"},{"channelId":"main","name":"B","mountpoint":"/two"}]')).toThrow("Duplicate channelId");
  });

  it("accepts HTTPS origins only and rejects credentials or paths", () => {
    expect(normalizeUrl("https://listen.example.com", ["https:"], "ICECAST_PUBLIC_BASE_URL")).toBe("https://listen.example.com");
    expect(normalizeUrl("", ["https:"], "ICECAST_PUBLIC_BASE_URL")).toBe("");
    expect(() => normalizeUrl("http://listen.example.com", ["https:"], "ICECAST_PUBLIC_BASE_URL")).toThrow("must use https:");
    expect(() => normalizeUrl("https://user:pass@listen.example.com", ["https:"], "ICECAST_PUBLIC_BASE_URL")).toThrow("contain no credentials");
    expect(() => normalizeUrl("https://listen.example.com/radio", ["https:"], "ICECAST_PUBLIC_BASE_URL")).toThrow("must be an origin");
  });
});
