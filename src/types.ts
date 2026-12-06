export interface RadioChannel {
  channelId: string;
  name: string;
  mountpoint: string;
}

export interface PublicConfig {
  icecastBaseUrl: string;
  audioBackendUrl: string;
  audioBackendWsUrl: string;
  channels: RadioChannel[];
}

export interface SoundItem {
  id: string;
  name: string;
  category: string;
  createdAt: number;
  file: Blob;
}

export type SourceKind = "browser-microphone" | "browser-soundboard";
export type PlaybackState = "idle" | "connecting" | "live" | "error";
