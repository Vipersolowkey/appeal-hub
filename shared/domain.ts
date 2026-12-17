import { z } from "zod";
export const roomIds = ["appeal", "tactics"] as const;
export const rooms = [
  {
    id: "appeal",
    name: "Community Appeal Hub",
    subtitle: "#JusticeForHimassTanVuu",
  },
  {
    id: "tactics",
    name: "Hẹn Hò Nhưng Không Yêu",
    subtitle: "Khiem & Huong Giang · thảo luận chiến thuật",
  },
] as const;
export const evidenceQuery = z.strictObject({
  reelId: z.string().min(1).max(80),
});
export const draftInput = z.strictObject({
  reelIds: z.array(z.string().min(1).max(80)).min(1).max(8),
  message: z.string().trim().min(10).max(2000),
});
export const messageInput = z.strictObject({
  text: z.string().trim().min(1).max(2000),
  clientId: z.uuid(),
});
export type DraftInput = z.infer<typeof draftInput>;
export type Reel = {
  id: string;
  player: "Himass" | "TanVuu";
  stage: "Group" | "Final";
  title: string;
  videoUrl: string;
  endorsements: number;
  telemetry: { fps: number[]; verticalRecoilDeg: number; syncOffsetMs: number };
  source: { url: string | null; label: string };
  timestamp: string | null;
  provenance: {
    kind: "demo" | "verified";
    reviewedBy: string | null;
    reviewedAt: string | null;
  };
  banTimeline: {
    requestedDate: string;
    officialLogTimestamp: string | null;
    povTimestamp: string | null;
  };
};
export type ChatMessage = {
  id: string;
  roomId: string;
  uid: string;
  displayName: string;
  text: string;
  createdAt: string;
  clientId: string;
};
export const demoReels: Reel[] = [
  {
    id: "demo-himass-group",
    player: "Himass",
    stage: "Group",
    title: "Tracking & recoil · sample 01",
    videoUrl: "/media/demo.mp4",
    endorsements: 0,
    telemetry: {
      fps: [60, 60, 59, 60, 60],
      verticalRecoilDeg: 1.8,
      syncOffsetMs: 12,
    },
    source: {
      url: null,
      label: "Synthetic test pattern — không phải POV trận đấu",
    },
    timestamp: null,
    provenance: { kind: "demo", reviewedBy: null, reviewedAt: null },
    banTimeline: {
      requestedDate: "2026-09-23",
      officialLogTimestamp: null,
      povTimestamp: null,
    },
  },
  {
    id: "demo-tanvuu-final",
    player: "TanVuu",
    stage: "Final",
    title: "Frame sync · sample 02",
    videoUrl: "/media/demo.mp4",
    endorsements: 0,
    telemetry: {
      fps: [60, 58, 60, 60, 59],
      verticalRecoilDeg: 2.1,
      syncOffsetMs: -8,
    },
    source: {
      url: null,
      label: "Synthetic test pattern — không phải POV trận đấu",
    },
    timestamp: null,
    provenance: { kind: "demo", reviewedBy: null, reviewedAt: null },
    banTimeline: {
      requestedDate: "2026-09-23",
      officialLogTimestamp: null,
      povTimestamp: null,
    },
  },
  {
    id: "demo-himass-final",
    player: "Himass",
    stage: "Final",
    title: "Timing review · sample 03",
    videoUrl: "/media/demo.mp4",
    endorsements: 0,
    telemetry: {
      fps: [60, 60, 60, 60, 60],
      verticalRecoilDeg: 1.4,
      syncOffsetMs: 0,
    },
    source: {
      url: null,
      label: "Synthetic test pattern — không phải POV trận đấu",
    },
    timestamp: null,
    provenance: { kind: "demo", reviewedBy: null, reviewedAt: null },
    banTimeline: {
      requestedDate: "2026-09-23",
      officialLogTimestamp: null,
      povTimestamp: null,
    },
  },
];
export function filterReels(items: Reel[], player: string, stage: string) {
  return items.filter(
    (r) => (!player || r.player === player) && (!stage || r.stage === stage),
  );
}
export function safeSourceUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
// Only a reviewed, sourced record can display the verified badge.
// Metadata is checked here; actual source review remains an administrator's responsibility.
export function evidenceStatus(r: Reel): "demo" | "verified" | "unverified" {
  if (r.provenance.kind === "demo") return "demo";
  return r.provenance.kind === "verified" &&
    safeSourceUrl(r.source.url) &&
    r.provenance.reviewedBy?.trim() &&
    Number.isFinite(Date.parse(r.provenance.reviewedAt ?? "")) &&
    Number.isFinite(Date.parse(r.timestamp ?? ""))
    ? "verified"
    : "unverified";
}
export function telemetryResult(r: Reel) {
  const fps = r.telemetry.fps;
  const mean = fps.length ? fps.reduce((a, b) => a + b, 0) / fps.length : null;
  return {
    reelId: r.id,
    trust: evidenceStatus(r),
    source: r.source,
    timestamp: r.timestamp,
    provenance: r.provenance,
    fps: {
      unit: "frames/s",
      samples: fps,
      min: fps.length ? Math.min(...fps) : null,
      max: fps.length ? Math.max(...fps) : null,
      mean,
      standardDeviation:
        mean === null
          ? null
          : Math.sqrt(
              fps.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
                fps.length,
            ),
      sampleCount: fps.length,
    },
    verticalRecoil: { value: r.telemetry.verticalRecoilDeg, unit: "deg" },
    syncOffset: { value: r.telemetry.syncOffsetMs, unit: "ms" },
    warning: "Telemetry mô tả dữ liệu đầu vào; không kết luận gian lận.",
  };
}
export function compareTimeline(r: Reel) {
  const t = r.banTimeline;
  const official = z.iso
    .datetime({ offset: true })
    .safeParse(t.officialLogTimestamp);
  const pov = z.iso.datetime({ offset: true }).safeParse(t.povTimestamp);
  const enough =
    evidenceStatus(r) === "verified" && official.success && pov.success;
  const offsetMs = enough
    ? Date.parse(pov.data) - Date.parse(official.data)
    : null;
  return {
    reelId: r.id,
    facts: {
      requestedDate: t.requestedDate,
      officialLogTimestamp: t.officialLogTimestamp,
      povTimestamp: t.povTimestamp,
      source: r.source,
      provenance: r.provenance,
    },
    calculation: enough
      ? {
          offsetMs,
          offsetFramesAt60Fps: (offsetMs! * 60) / 1000,
          frameDurationMs: 1000 / 60,
          assumption: "POV 60fps theo đề; chưa đo frame rate của file nguồn",
        }
      : null,
    status: enough ? "timestamps_available" : "insufficient_evidence",
    missing: enough
      ? []
      : [
          "Official server log có nguồn xác thực",
          "POV gốc và timestamp đồng bộ có timezone (ISO 8601)",
          "Xác minh nguồn và frame rate",
        ],
  };
}
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  return [
    ...new Map([...current, ...incoming].map((m) => [m.id, m])).values(),
  ].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}
