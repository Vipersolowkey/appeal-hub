import { useCallback, useEffect, useRef, useState } from "react";
import Pusher from "pusher-js";
import { api } from "./api";
import { mergeMessages, type ChatMessage } from "../shared/domain";
type ChannelLike = {
  bind: (event: string, cb: (data: ChatMessage) => void) => void;
  unbind: (event: string, cb: (data: ChatMessage) => void) => void;
};
export type ClientLike = {
  subscribe: (channel: string) => ChannelLike;
  unsubscribe: (channel: string) => void;
  disconnect: () => void;
  connection: {
    bind: (event: string, cb: (state: { current: string }) => void) => void;
    unbind: (event: string, cb: (state: { current: string }) => void) => void;
  };
};
export function openRoom(
  client: ClientLike,
  room: string,
  onMessage: (m: ChatMessage) => void,
  onState: (state: { current: string }) => void,
) {
  const name = `private-room-${room}`;
  const channel = client.subscribe(name);
  const subscribed = () => onState({ current: "subscribed" });
  const subscriptionError = () => onState({ current: "subscription_error" });
  channel.bind("message", onMessage);
  channel.bind("pusher:subscription_succeeded", subscribed);
  channel.bind("pusher:subscription_error", subscriptionError);
  client.connection.bind("state_change", onState);
  return () => {
    channel.unbind("message", onMessage);
    channel.unbind("pusher:subscription_succeeded", subscribed);
    channel.unbind("pusher:subscription_error", subscriptionError);
    client.connection.unbind("state_change", onState);
    client.unsubscribe(name);
    client.disconnect();
  };
}
export type ClientFactory = (token: string) => ClientLike | null;
const configuredClient: ClientFactory = (token) => {
  if (!import.meta.env.VITE_PUSHER_KEY || !import.meta.env.VITE_PUSHER_CLUSTER)
    return null;
  return new Pusher(import.meta.env.VITE_PUSHER_KEY, {
    cluster: import.meta.env.VITE_PUSHER_CLUSTER,
    channelAuthorization: {
      endpoint: "/api/pusher/auth",
      transport: "ajax",
      headers: { Authorization: `Bearer ${token}` },
    },
  });
};
export function chatStatusLabel(status: string) {
  return (
    (
      {
        offline: "Chưa kết nối",
        loading: "Đang tải tin nhắn…",
        connecting: "Đang kết nối…",
        connected: "Đang xác thực phòng…",
        subscribed: "Đã kết nối trực tiếp",
        unavailable: "Mất kết nối · đang thử kết nối lại",
        disconnected: "Đã ngắt kết nối",
        failed: "Kết nối thất bại",
        subscription_error:
          "Không thể xác thực phòng · hãy đăng nhập lại hoặc tải lại",
        not_configured: "Pusher chưa cấu hình · dùng Tải lại để cập nhật",
      } as Record<string, string>
    )[status] ?? status
  );
}
export function useChat(
  room: string,
  token: string,
  createClient: ClientFactory = configuredClient,
) {
  const scope = `${room}:${token}`;
  const [view, setView] = useState({
    scope: "",
    messages: [] as ChatMessage[],
    status: "offline",
    error: "",
    loading: false,
  });
  const reloadRef = useRef<() => void>(() => {});
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setView({
      scope,
      messages: [],
      status: room && token ? "loading" : "offline",
      error: "",
      loading: Boolean(room && token),
    });
    if (!room || !token) {
      reloadRef.current = () => {};
      return () => controller.abort();
    }
    const load = async () => {
      try {
        const history = await api<ChatMessage[]>(
          `/api/rooms/${room}/messages`,
          {
            signal: controller.signal,
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (alive)
          setView((old) => ({
            ...old,
            messages: mergeMessages(
              old.messages,
              history.filter((m) => m.roomId === room),
            ),
            error: "",
            loading: false,
          }));
      } catch (e) {
        if (alive && !controller.signal.aborted)
          setView((old) => ({
            ...old,
            error: (e as Error).message,
            loading: false,
          }));
      }
    };
    reloadRef.current = () => {
      setView((old) => ({ ...old, loading: true }));
      void load();
    };
    void load();
    const p = createClient(token);
    const close = p
      ? openRoom(
          p,
          room,
          (m) => {
            if (alive && m.roomId === room)
              setView((old) => ({
                ...old,
                messages: mergeMessages(old.messages, [m]),
              }));
          },
          (state) => {
            if (alive) {
              setView((old) => ({ ...old, status: state.current }));
              if (state.current === "subscribed") void load();
            }
          },
        )
      : () => {};
    if (!p) setView((old) => ({ ...old, status: "not_configured" }));
    return () => {
      alive = false;
      reloadRef.current = () => {};
      controller.abort();
      close();
    };
  }, [room, token, scope, createClient]);
  const reload = useCallback(() => reloadRef.current(), []);
  const add = useCallback(
    (m: ChatMessage) =>
      setView((old) =>
        old.scope === scope && m.roomId === room
          ? { ...old, messages: mergeMessages(old.messages, [m]) }
          : old,
      ),
    [scope, room],
  );
  const active = view.scope === scope && Boolean(token) && Boolean(room);
  return {
    messages: active ? view.messages : [],
    status: active ? view.status : "offline",
    error: active ? view.error : "",
    loading: active && view.loading,
    reload,
    add,
  };
}
