// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { useReels } from "../src/useReels";
import { ReelCard } from "../src/ReelCard";
import {
  demoReels,
  evidenceStatus,
  compareTimeline,
  type Reel,
} from "../shared/domain";
import { observeVideo } from "../src/video";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const response = (data: unknown, ok = true) =>
  ({ ok, json: async () => data }) as Response;
function observerStub() {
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
  return (visible: boolean) =>
    notify(
      [
        { isIntersecting: visible, intersectionRatio: visible ? 1 : 0 },
      ] as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
}

it("aborts old filter requests and ignores their late results", async () => {
  const pending: {
    url: string;
    signal: AbortSignal;
    resolve: (r: Response) => void;
  }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (url: string, opts: RequestInit) =>
        new Promise<Response>((resolve) =>
          pending.push({ url, signal: opts.signal as AbortSignal, resolve }),
        ),
    ),
  );
  const { result, rerender, unmount } = renderHook(
    ({ player }) => useReels(player, "Final"),
    { initialProps: { player: "Himass" } },
  );
  expect(result.current.loading).toBe(true);
  rerender({ player: "TanVuu" });
  expect(pending[0].signal.aborted).toBe(true);
  expect(pending[1].url).toContain("player=TanVuu&stage=Final");
  await act(async () => pending[1].resolve(response([demoReels[1]])));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => pending[0].resolve(response([demoReels[0]])));
  expect(result.current.items.map((r) => r.id)).toEqual([demoReels[1].id]);
  expect(result.current.visible).toEqual([demoReels[1]]);
  unmount();
  expect(pending[1].signal.aborted).toBe(true);
});

it("exposes API errors and retries to an empty state", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(response({ error: "Database unavailable" }, false))
    .mockResolvedValueOnce(response([]));
  vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(() => useReels("", ""));
  await waitFor(() =>
    expect(result.current.error).toBe("Database unavailable"),
  );
  expect(result.current.loading).toBe(false);
  act(() => result.current.reload());
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.error).toBe("");
  expect(result.current.visible).toEqual([]);
});

it("resumes a visible video on tab return and never resumes an offscreen video", async () => {
  const notify = observerStub();
  let hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  const v = document.createElement("video");
  const play = vi.spyOn(v, "play").mockResolvedValue();
  const pause = vi.spyOn(v, "pause").mockImplementation(() => {});
  const close = observeVideo(v, () => {});
  notify(true);
  expect(play).toHaveBeenCalledTimes(1);
  hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  expect(pause).toHaveBeenCalled();
  hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  expect(play).toHaveBeenCalledTimes(2);
  notify(false);
  hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  expect(play).toHaveBeenCalledTimes(2);
  close();
  notify(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(play).toHaveBeenCalledTimes(2);
  await Promise.resolve();
});

it("does not accept a bare verified flag or an executable source URL", () => {
  const claimed: Reel = {
    ...demoReels[0],
    provenance: { kind: "verified", reviewedBy: null, reviewedAt: null },
  };
  expect(evidenceStatus(claimed)).toBe("unverified");
  expect(
    evidenceStatus({
      ...claimed,
      source: { url: "javascript:alert(1)", label: "Bad source" },
      timestamp: "2026-09-23T00:00:00Z",
      provenance: {
        kind: "verified",
        reviewedBy: "test-reviewer",
        reviewedAt: "2026-12-17T00:00:00Z",
      },
    }),
  ).toBe("unverified");
  expect(
    compareTimeline({
      ...claimed,
      banTimeline: {
        ...claimed.banTimeline,
        officialLogTimestamp: "not-a-date",
        povTimestamp: "not-a-date",
      },
    }).calculation,
  ).toBeNull();
});

it("labels incomplete evidence unverified, shows a verified badge only with review metadata", () => {
  observerStub();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const partial: Reel = {
    ...demoReels[0],
    provenance: { kind: "verified", reviewedBy: null, reviewedAt: null },
  };
  const { rerender } = render(
    <ReelCard reel={partial} onEndorse={async () => {}} />,
  );
  expect(screen.getByText("CHƯA XÁC MINH NGUỒN")).toBeTruthy();
  rerender(
    <ReelCard
      reel={{
        ...partial,
        source: {
          url: "https://example.org/fixture",
          label: "Test-only review fixture",
        },
        timestamp: "2026-09-23T00:00:00Z",
        provenance: {
          kind: "verified",
          reviewedBy: "test-reviewer",
          reviewedAt: "2026-12-17T00:00:00Z",
        },
      }}
      onEndorse={async () => {}}
    />,
  );
  expect(screen.getByText("ĐÃ XÁC MINH NGUỒN")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Tài liệu gốc" }).getAttribute("href"),
  ).toBe("https://example.org/fixture");
});

it("shows endorsement failures, video failures and a persistent marquee pause control", async () => {
  observerStub();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  render(
    <ReelCard
      reel={demoReels[0]}
      onEndorse={async () => {
        throw new Error("Request failed");
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Ủng hộ/ }));
  await screen.findByText("Request failed");
  expect(
    screen.getByRole("button", { name: /Ủng hộ/ }).hasAttribute("disabled"),
  ).toBe(false);
  fireEvent.error(document.querySelector("video")!);
  expect(screen.getByRole("alert").textContent).toContain(
    "Không tải được video",
  );
  fireEvent.click(screen.getByRole("button", { name: "Dừng chữ chạy" }));
  expect(
    screen
      .getByRole("button", { name: "Tiếp tục chữ chạy" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
});
