import { useEffect, useState } from "react";
import { filterReels, type Reel } from "../shared/domain";
import { api } from "./api";

export function useReels(player: string, stage: string) {
  const [items, setItems] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (player) params.set("player", player);
    if (stage) params.set("stage", stage);
    void api<Reel[]>(`/api/v2/reels?${params}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [player, stage, generation]);
  return {
    items,
    // Visible evidence is derived during render, never synchronized by an effect.
    visible: filterReels(items, player, stage),
    loading,
    error,
    reload: () => setGeneration((value) => value + 1),
    replace: (updated: Reel) =>
      setItems((old) => old.map((r) => (r.id === updated.id ? updated : r))),
  };
}
