import { useCallback, useEffect, useRef, useState } from "react";
import { draftInput, type DraftInput } from "../shared/domain";
import { post } from "./api";
export type DraftReview = {
  body: string;
  input: DraftInput;
  expiresAt: number;
};
type Preview = { body: string; ticket: string; expiresInSeconds: number };
type Operation = {
  controller: AbortController;
  preview?: Preview;
  unlink: () => void;
  resolve?: (result: unknown) => void;
  reject?: (error: Error) => void;
  committing: boolean;
};
export function useDraftReview(
  token: string,
  observe: (name: string, input: unknown, result: unknown) => void,
) {
  const [review, setReview] = useState<DraftReview | null>(null);
  const [commitBusy, setCommitBusy] = useState(false);
  const current = useRef<Operation | null>(null);
  const mounted = useRef(true);
  const revoke = useCallback(async (preview?: Preview) => {
    if (preview) await post("/api/drafts/cancel", { ticket: preview.ticket });
  }, []);
  const cancel = useCallback(async () => {
    const op = current.current;
    if (!op || op.committing) return;
    current.current = null;
    op.unlink();
    op.controller.abort();
    if (mounted.current) setReview(null);
    try {
      await revoke(op.preview);
    } catch {
      /* No Draft write was sent. Unreachable ticket still expires server-side. */
    }
    op.reject?.(new Error("Người dùng đã từ chối. Không lưu bản nháp."));
  }, [revoke]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void cancel();
    };
  }, [cancel]);
  useEffect(
    () => () => {
      void cancel();
    },
    [token, cancel],
  );
  const requestReview = useCallback(
    async (input: DraftInput, signal?: AbortSignal): Promise<unknown> => {
      const parsed = draftInput.parse(input);
      if (signal?.aborted) throw new Error("Đã hủy");
      if (current.current) throw new Error("Một yêu cầu đang chờ xác nhận");
      // Reserve the slot before the first await: simultaneous agent calls cannot race.
      const op: Operation = {
        controller: new AbortController(),
        unlink: () => {},
        committing: false,
      };
      current.current = op;
      const abort = () => {
        void cancel();
      };
      signal?.addEventListener("abort", abort, { once: true });
      op.unlink = () => signal?.removeEventListener("abort", abort);
      try {
        const preview = await post<Preview>(
          "/api/drafts/preview",
          parsed,
          op.controller.signal,
        );
        if (op.controller.signal.aborted || current.current !== op) {
          await revoke(preview).catch(() => {});
          throw new Error("Đã hủy");
        }
        op.preview = preview;
        const result = new Promise<unknown>((resolve, reject) => {
          op.resolve = resolve;
          op.reject = reject;
        });
        if (mounted.current)
          setReview({
            body: preview.body,
            input: parsed,
            expiresAt: Date.now() + preview.expiresInSeconds * 1000,
          });
        return await result;
      } finally {
        op.unlink();
        if (current.current === op) current.current = null;
      }
    },
    [cancel, revoke],
  );
  const commit = useCallback(async () => {
    const op = current.current;
    if (!op?.preview || op.committing || op.controller.signal.aborted) return;
    op.committing = true;
    setCommitBusy(true);
    try {
      const saved = await post(
        "/api/drafts/commit",
        { ticket: op.preview.ticket },
        op.controller.signal,
      );
      op.resolve?.(saved);
      observe("draftCommunityAppeal", { confirmation: "user approved" }, saved);
    } catch (e) {
      op.reject?.(e as Error);
      observe(
        "draftCommunityAppeal",
        { confirmation: "failed" },
        { error: (e as Error).message },
      );
    } finally {
      op.unlink();
      current.current = null;
      if (mounted.current) {
        setReview(null);
        setCommitBusy(false);
      }
    }
  }, [observe]);
  return { review, commitBusy, requestReview, cancel, commit };
}
