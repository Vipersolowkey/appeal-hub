// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useChat, type ClientLike } from "../src/realtime";
import type { ChatMessage } from "../shared/domain";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function fakeClient() {
  const events = new Map<string, (data: ChatMessage) => void>();
  let state: (s: { current: string }) => void = () => {};
  const channel = {
    bind: vi.fn((name: string, fn: (data: ChatMessage) => void) =>
      events.set(name, fn),
    ),
    unbind: vi.fn(),
  };
  const client: ClientLike = {
    subscribe: vi.fn(() => channel),
    unsubscribe: vi.fn(),
    disconnect: vi.fn(),
    connection: {
      bind: vi.fn((_event, fn) => {
        state = fn;
      }),
      unbind: vi.fn(),
    },
  };
  return { client, events, state: (name: string) => state({ current: name }) };
}
const message = (id: string, roomId = "appeal"): ChatMessage => ({
  id,
  roomId,
  uid: "fixture",
  displayName: "Fixture",
  text: "text",
  createdAt: new Date(Number(id) || 0).toISOString(),
  clientId: id,
});
const response = (data: unknown) =>
  ({ ok: true, status: 200, json: async () => data }) as Response;
it("one hook client survives 25 message renders and manual history refresh", async () => {
  const socket = fakeClient();
  const factory = vi.fn(() => socket.client);
  const fetcher = vi.fn().mockResolvedValue(response([]));
  vi.stubGlobal("fetch", fetcher);
  const { result, unmount } = renderHook(() =>
    useChat("appeal", "fixture-token", factory),
  );
  await waitFor(() => expect(result.current.loading).toBe(false));
  act(() => {
    for (let i = 0; i < 25; i++)
      socket.events.get("message")!(message(String(i)));
    socket.events.get("message")!(message("0"));
    socket.events.get("message")!(message("wrong", "tactics"));
  });
  expect(result.current.messages).toHaveLength(25);
  expect(factory).toHaveBeenCalledTimes(1);
  act(() => result.current.reload());
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  expect(factory).toHaveBeenCalledTimes(1);
  act(() => socket.state("unavailable"));
  expect(result.current.status).toBe("unavailable");
  act(() => socket.events.get("pusher:subscription_succeeded")!(message("0")));
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3));
  expect(factory).toHaveBeenCalledTimes(1);
  unmount();
  expect(socket.client.disconnect).toHaveBeenCalledTimes(1);
  expect(socket.client.unsubscribe).toHaveBeenCalledWith("private-room-appeal");
});
it("drops old-room history responses and hides messages immediately on logout", async () => {
  const sockets = [fakeClient(), fakeClient()];
  const factory = vi
    .fn()
    .mockReturnValueOnce(sockets[0].client)
    .mockReturnValueOnce(sockets[1].client);
  const pending: ((r: Response) => void)[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>((r) => pending.push(r))),
  );
  const { result, rerender } = renderHook(
    ({ room, token }) => useChat(room, token, factory),
    { initialProps: { room: "appeal", token: "fixture-token" } },
  );
  act(() => sockets[0].events.get("message")!(message("1")));
  expect(result.current.messages).toHaveLength(1);
  rerender({ room: "tactics", token: "fixture-token" });
  expect(result.current.messages).toEqual([]);
  expect(sockets[0].client.disconnect).toHaveBeenCalledTimes(1);
  await act(async () => {
    pending[1](response([message("2", "tactics")]));
    pending[0](response([message("1")]));
  });
  expect(result.current.messages.map((m) => m.roomId)).toEqual(["tactics"]);
  rerender({ room: "tactics", token: "" });
  expect(result.current.messages).toEqual([]);
  expect(sockets[1].client.disconnect).toHaveBeenCalledTimes(1);
});
it("reports history failures and permits retry without creating a second socket", async () => {
  const socket = fakeClient();
  const factory = vi.fn(() => socket.client);
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(response([])),
  );
  const { result } = renderHook(() =>
    useChat("appeal", "fixture-token", factory),
  );
  await waitFor(() => expect(result.current.error).toBe("offline"));
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.error).toBe(""));
  expect(factory).toHaveBeenCalledTimes(1);
});
