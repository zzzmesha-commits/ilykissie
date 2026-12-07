import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLanyardUser, isValidDiscordId, LANYARD_WS_URL } from '../lib/lanyard';
import type { LanyardData, SlotPresence } from '../types/lanyard';

const EMPTY_SLOT: SlotPresence = {
  state: 'disconnected',
  data: null,
  errorMessage: null,
  lastUpdated: null,
};

export function useLanyardDuo(userIds: [string, string]) {
  const [slots, setSlots] = useState<[SlotPresence, SlotPresence]>([EMPTY_SLOT, EMPTY_SLOT]);
  const [wsConnected, setWsConnected] = useState(false);

  const userIdsRef = useRef(userIds);
  userIdsRef.current = userIds;

  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const applyPresenceForUserId = useCallback((uid: string, data: LanyardData) => {
    const now = Date.now();
    setSlots((prev) => {
      const next: [SlotPresence, SlotPresence] = [...prev] as [SlotPresence, SlotPresence];
      userIdsRef.current.forEach((slotUid, idx) => {
        if (slotUid.trim() === uid) {
          next[idx] = {
            state: 'connected',
            data,
            errorMessage: null,
            lastUpdated: now,
          };
        }
      });
      return next;
    });
  }, []);

  const refreshSlot = useCallback(async (slotIndex: 0 | 1, overrideId?: string) => {
    const uid = (overrideId ?? userIdsRef.current[slotIndex]).trim();
    if (!uid) {
      setSlots((prev) => {
        const next = [...prev] as [SlotPresence, SlotPresence];
        next[slotIndex] = EMPTY_SLOT;
        return next;
      });
      return;
    }

    setSlots((prev) => {
      const next = [...prev] as [SlotPresence, SlotPresence];
      next[slotIndex] = {
        ...next[slotIndex],
        state: 'loading',
        errorMessage: null,
      };
      return next;
    });

    const result = await fetchLanyardUser(uid);
    // Ignore stale response if user changed slot ID while fetching
    if (userIdsRef.current[slotIndex].trim() !== uid && !overrideId) {
      return;
    }

    setSlots((prev) => {
      const next = [...prev] as [SlotPresence, SlotPresence];
      if (result.ok && result.data) {
        next[slotIndex] = {
          state: 'connected',
          data: result.data,
          errorMessage: null,
          lastUpdated: Date.now(),
        };
      } else {
        next[slotIndex] = {
          state: result.notMonitored ? 'not_monitored' : 'error',
          data: null,
          errorMessage: result.errorMessage || 'Could not connect to Discord Lanyard.',
          lastUpdated: Date.now(),
        };
      }
      return next;
    });
  }, []);

  // Fetch REST state whenever either ID changes
  const id0 = userIds[0].trim();
  const id1 = userIds[1].trim();

  useEffect(() => {
    void refreshSlot(0);
  }, [id0, refreshSlot]);

  useEffect(() => {
    void refreshSlot(1);
  }, [id1, refreshSlot]);

  // Live Lanyard WebSocket subscription for active valid IDs
  useEffect(() => {
    const activeIds = Array.from(new Set([id0, id1].filter((id) => isValidDiscordId(id))));

    const cleanupSocket = () => {
      if (heartbeatRef.current !== null) {
        window.clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
    };

    if (activeIds.length === 0) {
      cleanupSocket();
      return;
    }

    let disposed = false;

    const connect = () => {
      if (disposed) return;
      cleanupSocket();

      const ws = new WebSocket(LANYARD_WS_URL);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          // Opcode 1: Hello -> start heartbeat & subscribe
          if (msg.op === 1 && msg.d?.heartbeat_interval) {
            setWsConnected(true);
            ws.send(
              JSON.stringify({
                op: 2,
                d: { subscribe_to_ids: activeIds },
              })
            );
            heartbeatRef.current = window.setInterval(() => {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ op: 3 }));
              }
            }, msg.d.heartbeat_interval);
          }

          // Opcode 0: Event
          if (msg.op === 0) {
            if (msg.t === 'INIT_STATE' && msg.d && typeof msg.d === 'object') {
              Object.entries(msg.d as Record<string, LanyardData>).forEach(([uid, payload]) => {
                if (payload && payload.discord_user) {
                  applyPresenceForUserId(uid, payload);
                }
              });
            } else if (msg.t === 'PRESENCE_UPDATE' && msg.d) {
              const payload = msg.d as LanyardData & { user_id?: string };
              const uid = payload.discord_user?.id || payload.user_id;
              if (uid && payload.discord_user) {
                applyPresenceForUserId(uid, payload);
              }
            }
          }
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (heartbeatRef.current !== null) {
          window.clearInterval(heartbeatRef.current);
          heartbeatRef.current = null;
        }
        if (!disposed) {
          reconnectTimerRef.current = window.setTimeout(connect, 4000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      cleanupSocket();
    };
  }, [id0, id1, applyPresenceForUserId]);

  return { slots, wsConnected, refreshSlot };
}
