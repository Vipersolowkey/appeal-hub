// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { useEffect } from "react";
import { renderHook, act, cleanup } from "@testing-library/react";
import {
  demoReels,
  filterReels,
  mergeMessages,
  type ChatMessage,
} from "../shared/domain";
import { observeVideo } from "../src/video";
import { registerTools, confirmedDraft, type Tool } from "../src/webmcp";
import { openRoom, type ClientLike } from "../src/realtime";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe("derived filters and video lifecycle", () => {
  it("combines filters without copying derived state", () => {
    expect(filterReels(demoReels, "Himass", "Final").map((r) => r.id)).toEqual([
      "demo-himass-final",
    ]);
    expect(filterReels(demoReels, "TanVuu", "Group")).toHaveLength(0);
  });
  it("plays visible video, catches autoplay rejection, pauses off-screen and cleans up", async () => {
    let notify: IntersectionObserverCallback = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          notify = cb;
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const video = document.createElement("video");
    const play = vi
      .spyOn(video, "play")
      .mockRejectedValue(new Error("blocked"));
    const pause = vi.spyOn(video, "pause").mockImplementation(() => {});
    const blocked = vi.fn();
    const close = observeVideo(video, blocked);
    notify(
      [
        { isIntersecting: true, intersectionRatio: 1 },
      ] as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(play).toHaveBeenCalledTimes(1);
    expect(blocked).toHaveBeenCalledTimes(1);
    notify(
      [
        { isIntersecting: false, intersectionRatio: 0 },
      ] as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    expect(pause).toHaveBeenCalled();
    close();
    expect(disconnect).toHaveBeenCalledOnce();
  });
  it("pauses a play promise that resolves after unmount", async () => {
    let notify: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          notify = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
    const video = document.createElement("video");
    let resolve!: () => void;
    vi.spyOn(video, "play").mockImplementation(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const pause = vi.spyOn(video, "pause").mockImplementation(() => {});
    const close = observeVideo(video, () => {});
    notify(
      [
        { isIntersecting: true, intersectionRatio: 1 },
      ] as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    close();
    resolve();
    await Promise.resolve();
    expect(pause).toHaveBeenCalledTimes(2);
  });
});
describe("WebMCP lifecycle and confirmation", () => {
  const tool: Tool = {
    name: "test",
    description: "test",
    inputSchema: {},
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: async () => ({}),
  };
  it("unregisters legacy tools and aborts modern registration on unmount", async () => {
    const registerTool = vi.fn().mockResolvedValue(undefined);
    const unregisterTool = vi.fn();
    const { unmount } = renderHook(() => {
      useEffect(
        () => registerTools({ registerTool, unregisterTool }, [tool], () => {}),
        [],
      );
    });
    await Promise.resolve();
    unmount();
    expect(unregisterTool).toHaveBeenCalledWith("test");
    expect(registerTool.mock.calls.at(-1)?.[1].signal.aborted).toBe(true);
  });
  it("aborts pending async registration without leaking an old tool", async () => {
    let resolve!: () => void;
    const unregisterTool = vi.fn();
    const close = registerTools(
      {
        registerTool: () =>
          new Promise<void>((r) => {
            resolve = r;
          }),
        unregisterTool,
      },
      [tool],
      () => {},
    );
    close();
    resolve();
    await Promise.resolve();
    expect(unregisterTool).toHaveBeenCalledWith("test");
  });
  it("validates before interaction and never reviews after client refusal", async () => {
    const review = vi.fn();
    const interaction = vi.fn().mockRejectedValue(new Error("user denied"));
    await expect(
      confirmedDraft({ reelIds: [], message: "short" }, undefined, review),
    ).rejects.toThrow();
    await expect(
      confirmedDraft(
        { reelIds: ["demo"], message: "Review this evidence" },
        { requestUserInteraction: interaction },
        review,
      ),
    ).rejects.toThrow("user denied");
    expect(review).not.toHaveBeenCalled();
  });
  it("uses interaction callback and propagates fallback cancellation", async () => {
    const review = vi.fn().mockRejectedValue(new Error("cancelled"));
    const input = { reelIds: ["demo"], message: "Review this evidence" };
    await expect(
      confirmedDraft(
        input,
        { requestUserInteraction: async (cb) => cb() },
        review,
      ),
    ).rejects.toThrow("cancelled");
    expect(review).toHaveBeenCalledOnce();
    const c = new AbortController();
    c.abort();
    await expect(
      confirmedDraft(input, { signal: c.signal }, review),
    ).rejects.toThrow("Đã hủy");
  });
});
it("keeps one client through 25 incoming messages and removes every subscription", () => {
  let receive: (m: ChatMessage) => void = () => {};
  const channel = {
    bind: vi.fn((event: string, cb: (m: ChatMessage) => void) => {
      if (event === "message") receive = cb;
    }),
    unbind: vi.fn(),
  };
  const client: ClientLike = {
    subscribe: vi.fn(() => channel),
    unsubscribe: vi.fn(),
    disconnect: vi.fn(),
    connection: { bind: vi.fn(), unbind: vi.fn() },
  };
  let messages: ChatMessage[] = [];
  const close = openRoom(
    client,
    "appeal",
    (m) => {
      messages = mergeMessages(messages, [m]);
    },
    () => {},
  );
  act(() => {
    for (let i = 0; i < 25; i++)
      receive({
        id: String(i),
        roomId: "appeal",
        uid: "test",
        displayName: "Test",
        text: "data",
        createdAt: new Date(i).toISOString(),
        clientId: String(i),
      });
    receive(messages[0]);
  });
  expect(messages).toHaveLength(25);
  expect(client.subscribe).toHaveBeenCalledOnce();
  close();
  expect(channel.unbind).toHaveBeenCalledTimes(3);
  expect(client.unsubscribe).toHaveBeenCalledWith("private-room-appeal");
  expect(client.disconnect).toHaveBeenCalledOnce();
});
