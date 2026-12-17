import { useEffect, useRef, useState } from "react";
import { evidenceStatus, safeSourceUrl, type Reel } from "../shared/domain";
import { observeVideo } from "./video";

export function ReelCard({
  reel,
  onEndorse,
}: {
  reel: Reel;
  onEndorse: (id: string) => Promise<void>;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = evidenceStatus(reel);
  const sourceUrl = safeSourceUrl(reel.source.url);
  const [marqueePaused, setMarqueePaused] = useState(false);
  useEffect(() => {
    if (ref.current) return observeVideo(ref.current, () => setBlocked(true));
  }, []);
  return (
    <article className="reel" aria-label={`${reel.player} · ${reel.stage}`}>
      <div className="video-wrap">
        <video
          ref={ref}
          src={reel.videoUrl}
          poster={status === "demo" ? "/media/poster.svg" : undefined}
          muted
          loop
          playsInline
          controls
          preload="metadata"
          aria-label={`Video ${status === "demo" ? "demo" : "bằng chứng"}: ${reel.title}`}
          onError={() =>
            setError("Không tải được video. Kiểm tra file media hoặc thử lại.")
          }
        />
        <span className="demo-stamp">
          {status === "demo"
            ? "DEMO / KHÔNG PHẢI BẰNG CHỨNG"
            : status === "verified"
              ? "ĐÃ XÁC MINH NGUỒN"
              : "CHƯA XÁC MINH NGUỒN"}
        </span>
        {blocked && (
          <button
            className="play"
            onClick={() => {
              void ref.current
                ?.play()
                .then(() => setBlocked(false))
                .catch(() => setError("Hãy dùng nút phát trên video."));
            }}
          >
            Phát video
          </button>
        )}
        <div
          className="hud"
          aria-label={
            status === "demo" ? "Telemetry mô phỏng" : "Telemetry từ nguồn"
          }
        >
          <div className={`marquee ${marqueePaused ? "paused" : ""}`}>
            FPS {reel.telemetry.fps.join(" / ")} · verticalRecoilDeg{" "}
            {reel.telemetry.verticalRecoilDeg}° · syncOffsetMs{" "}
            {reel.telemetry.syncOffsetMs} ms ·{" "}
            {status === "demo"
              ? "SYNTHETIC TELEMETRY"
              : status === "verified"
                ? "REVIEWED SOURCE"
                : "UNVERIFIED SOURCE"}
          </div>
        </div>
      </div>
      <div className="reel-caption">
        <div>
          <p className="eyebrow">
            {reel.player} / {reel.stage}
          </p>
          <h2>{reel.title}</h2>
          <p>{reel.source.label}</p>
          <small>
            Nguồn:{" "}
            {sourceUrl ? (
              <a href={sourceUrl} rel="noreferrer">
                Tài liệu gốc
              </a>
            ) : (
              "chưa cung cấp"
            )}{" "}
            · timestamp: {reel.timestamp ?? "chưa có"}
          </small>
          <button
            className="motion-toggle"
            aria-pressed={marqueePaused}
            onClick={() => setMarqueePaused((v) => !v)}
          >
            {marqueePaused ? "Tiếp tục chữ chạy" : "Dừng chữ chạy"}
          </button>
        </div>
        <button
          className="accent"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await onEndorse(reel.id);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Đang lưu…" : `Ủng hộ · ${reel.endorsements}`}
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </article>
  );
}
