// Browser-side Micro realtime stream.
//
// Flow: mint a short-lived ticket via our /api/realtime/ticket route (API key
// never leaves the server) → open WebSocket to ws_url?token=<ticket> → apply
// prism_object_changed events. Tickets expire in ~120s; we reconnect with a
// fresh ticket on close / before expiry.

import { fetchRealtimeTicket } from "./api";

export type RealtimeStatus = "connecting" | "live" | "reconnecting" | "error" | "idle";

export type ObjectChangeEvent = {
  objectType: string;
  event: "create" | "update" | "delete" | "restore";
  teamId: string;
  objectIds: string[];
  actorUserId: string | null;
};

type Options = {
  onChange: (change: ObjectChangeEvent) => void;
  onStatus?: (status: RealtimeStatus, detail?: string) => void;
  /** Only forward events for these object types (default: action). */
  objectTypes?: string[];
};

const DEFAULT_TYPES = ["action"];
const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 15_000;
/** Refresh the ticket this many ms before it expires. */
const REFRESH_SLACK_MS = 15_000;

export function connectRealtime(opts: Options): () => void {
  let closed = false;
  let ws: WebSocket | null = null;
  let reconnectAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  const types = new Set(opts.objectTypes ?? DEFAULT_TYPES);

  const setStatus = (s: RealtimeStatus, detail?: string) => {
    opts.onStatus?.(s, detail);
  };

  const clearTimers = () => {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (refreshTimer) clearTimeout(refreshTimer);
    reconnectTimer = null;
    refreshTimer = null;
  };

  const scheduleReconnect = (reason: string) => {
    if (closed) return;
    clearTimers();
    if (ws) {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      ws = null;
    }
    const delay = Math.min(
      RECONNECT_BASE_MS * 2 ** reconnectAttempt,
      RECONNECT_MAX_MS,
    );
    reconnectAttempt += 1;
    setStatus("reconnecting", reason);
    reconnectTimer = setTimeout(() => {
      void connect();
    }, delay);
  };

  const connect = async () => {
    if (closed) return;
    setStatus(reconnectAttempt === 0 ? "connecting" : "reconnecting");
    try {
      const { ticket, expires_in, ws_url } = await fetchRealtimeTicket();
      if (closed) return;
      if (!ws_url) {
        setStatus("error", "Realtime stream URL not configured");
        return;
      }

      const url = `${ws_url}${ws_url.includes("?") ? "&" : "?"}token=${encodeURIComponent(ticket)}`;
      const socket = new WebSocket(url);
      ws = socket;

      socket.onopen = () => {
        if (closed) {
          socket.close();
          return;
        }
        reconnectAttempt = 0;
        setStatus("live");
        // Re-mint before the ticket expires so a reconnect is ready.
        const refreshIn = Math.max((expires_in * 1000) - REFRESH_SLACK_MS, 5_000);
        refreshTimer = setTimeout(() => {
          // Soft refresh: close and reconnect with a fresh ticket.
          scheduleReconnect("ticket refresh");
        }, refreshIn);
      };

      socket.onmessage = (msg) => {
        let parsed: any;
        try {
          parsed = JSON.parse(typeof msg.data === "string" ? msg.data : "");
        } catch {
          return;
        }
        if (parsed?.type !== "prism_object_changed" || !parsed.data) return;
        const d = parsed.data;
        if (!types.has(d.objectType)) return;
        const ids: string[] = Array.isArray(d.objectIds)
          ? d.objectIds.filter((x: unknown) => typeof x === "string")
          : typeof d.objectIds === "string"
            ? [d.objectIds]
            : [];
        if (!ids.length) return;
        opts.onChange({
          objectType: d.objectType,
          event: d.event,
          teamId: d.teamId,
          objectIds: ids,
          actorUserId: d.actorUserId ?? null,
        });
      };

      socket.onerror = () => {
        // onclose will fire next and handle reconnect.
      };

      socket.onclose = () => {
        if (ws === socket) ws = null;
        if (!closed) scheduleReconnect("socket closed");
      };
    } catch (e: any) {
      if (closed) return;
      setStatus("error", e?.message ?? "Failed to connect");
      scheduleReconnect("ticket failed");
    }
  };

  void connect();

  return () => {
    closed = true;
    clearTimers();
    if (ws) {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      ws = null;
    }
    setStatus("idle");
  };
}
