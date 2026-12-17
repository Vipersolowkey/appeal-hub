export function observeVideo(video: HTMLVideoElement, onBlocked: () => void) {
  let active = false,
    disposed = false,
    inView = false;
  const syncPlayback = () => {
    active = inView && !document.hidden && !disposed;
    if (!active) {
      video.pause();
      return;
    }
    void video
      .play()
      .then(() => {
        if (disposed || !active) video.pause();
      })
      .catch(() => {
        if (!disposed && active) onBlocked();
      });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (disposed) return;
        inView = e.isIntersecting && e.intersectionRatio >= 0.65;
        syncPlayback();
      }
    },
    { threshold: [0, 0.65, 1] },
  );
  const visibility = () => {
    syncPlayback();
  };
  observer.observe(video);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    disposed = true;
    active = false;
    observer.disconnect();
    document.removeEventListener("visibilitychange", visibility);
    video.pause();
  };
}
