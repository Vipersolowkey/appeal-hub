import { useCallback, useEffect, useRef, useState } from "react";
import { api, post, setAccessToken } from "./api";
import { login, logout, watchAuth } from "./auth";
import { useWebMCP } from "./webmcp";
import { ReelCard } from "./ReelCard";
import { useReels } from "./useReels";
import { useChat, chatStatusLabel } from "./realtime";
import { useDraftReview } from "./useDraftReview";
import {
  rooms,
  evidenceStatus,
  type ChatMessage,
  type Reel,
} from "../shared/domain";

export function App() {
  const [tab, setTab] = useState(() =>
    ["reels", "copilot", "chat"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "reels",
  );
  const [drawer, setDrawer] = useState(false);
  const [compact, setCompact] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState("");
  const [stage, setStage] = useState("");
  const { items, visible, loading, error, reload, replace } = useReels(
    player,
    stage,
  );
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [demo, setDemo] = useState(false);
  const [authError, setAuthError] = useState("");
  const [toolReel, setToolReel] = useState("demo-himass-group");
  const selectedToolReel = items.some((r) => r.id === toolReel)
    ? toolReel
    : (items[0]?.id ?? "");
  const [statement, setStatement] = useState(
    "Xin đối chiếu dữ liệu nguồn trước khi đưa ra kết luận.",
  );
  const [toolLog, setToolLog] = useState(
    "Chọn công cụ để xem input, kết quả và nguồn dữ liệu.",
  );
  const [toolBusy, setToolBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const focusBeforeReview = useRef<HTMLElement | null>(null);
  const [room, setRoom] = useState("appeal");
  const [allowed, setAllowed] = useState<string[]>([]);
  const [roomError, setRoomError] = useState("");
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const pendingMessage = useRef<{
    clientId: string;
    text: string;
    room: string;
  } | null>(null);
  const chat = useChat(allowed.includes(room) ? room : "", token);
  const updateAuth = useCallback((value: string, displayName: string) => {
    setAccessToken(value);
    setToken(value);
    setName(displayName);
  }, []);
  useEffect(() => watchAuth(updateAuth), [updateAuth]);
  useEffect(() => {
    const c = new AbortController();
    void api<{ mode: string }>("/api/health", { signal: c.signal })
      .then((h) => setDemo(h.mode === "demo"))
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => {
    if (!shell.current) return;
    const o = new ResizeObserver((entries) =>
      setCompact(entries[0].contentRect.width < 600),
    );
    o.observe(shell.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!token) {
      setAllowed([]);
      return;
    }
    const c = new AbortController();
    setRoomError("");
    void api<{ id: string }[]>("/api/rooms", { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) setAllowed(data.map((r) => r.id));
      })
      .catch((e) => {
        if (!c.signal.aborted) setRoomError(e.message);
      });
    return () => c.abort();
  }, [token]);
  const observe = useCallback(
    (tool: string, input: unknown, result: unknown) =>
      setToolLog(JSON.stringify({ tool, input, result }, null, 2)),
    [],
  );
  const {
    review,
    commitBusy,
    requestReview,
    cancel: cancelReview,
    commit,
  } = useDraftReview(token, observe);
  const mcpStatus = useWebMCP(requestReview, observe);
  useEffect(() => {
    if (review) {
      focusBeforeReview.current = document.activeElement as HTMLElement;
      dialog.current?.showModal();
    } else {
      dialog.current?.close();
      focusBeforeReview.current?.focus();
    }
  }, [review]);
  async function endorse(id: string) {
    const updated = await api<Reel>(`/api/v2/reels/${id}/endorse`, {
      method: "PATCH",
      body: "{}",
    });
    replace(updated);
  }
  async function runTool(tool: string) {
    setToolBusy(true);
    try {
      if (tool === "draftCommunityAppeal") {
        const input = { reelIds: [selectedToolReel], message: statement };
        observe(tool, input, await requestReview(input));
      } else {
        const input = { reelId: selectedToolReel };
        observe(tool, input, await post(`/api/tools/${tool}`, input));
      }
    } catch (e) {
      setToolLog((e as Error).message);
    } finally {
      setToolBusy(false);
    }
  }
  async function send() {
    setSending(true);
    setSendError("");
    const p = pendingMessage.current;
    if (!p || p.text !== text || p.room !== room)
      pendingMessage.current = { clientId: crypto.randomUUID(), text, room };
    try {
      const pending = pendingMessage.current!;
      chat.add(
        await post<ChatMessage>(`/api/rooms/${room}/messages`, {
          clientId: pending.clientId,
          text: pending.text,
        }),
      );
      setText("");
      pendingMessage.current = null;
    } catch (e) {
      setSendError((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  return (
    <div ref={shell} className="app">
      <a className="skip" href="#main">
        Bỏ qua điều hướng
      </a>
      <header className="topbar">
        <a className="brand" href="#main" onClick={() => setTab("reels")}>
          <span aria-hidden="true" className="brand-icon">
            E
          </span>
          <span>
            EVIDENCE ROOM<small>COMMUNITY REVIEW WORKSPACE</small>
          </span>
        </a>
        <div className="top-actions">
          <span className="status-dot">
            {demo ? "PHIÊN DEMO" : "EVIDENCE FIRST"}
          </span>
          {token ? (
            <button
              onClick={async () => {
                await logout();
                updateAuth("", "");
              }}
            >
              Đăng xuất · {name}
            </button>
          ) : (
            <button
              onClick={async () => {
                setAuthError("");
                try {
                  if (demo) {
                    const d = await api<{ token: string }>("/api/demo-session");
                    updateAuth(d.token, "Demo reviewer");
                  } else await login();
                } catch (e) {
                  setAuthError((e as Error).message);
                }
              }}
            >
              {demo ? "Vào phiên demo" : "Đăng nhập Google"}
            </button>
          )}
        </div>
      </header>
      {authError && (
        <p className="error" role="alert">
          {authError}
        </p>
      )}
      <div className="workspace">
        <div className="drawer-bar">
          <button
            aria-controls="sidebar"
            aria-expanded={!compact || drawer}
            onClick={() => setDrawer((v) => !v)}
          >
            ☰ Không gian làm việc
          </button>
        </div>
        <aside id="sidebar" className={`sidebar ${drawer ? "open" : ""}`}>
          <p className="eyebrow">WORKSPACE / 01</p>
          <h2>Review, together.</h2>
          <nav aria-label="Chức năng chính">
            {[
              ["reels", "01", "Telemetry reels"],
              ["copilot", "02", "Evidence copilot"],
              ["chat", "03", "Community rooms"],
            ].map(([id, n, label]) => (
              <button
                key={id}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  setTab(id);
                  history.replaceState(null, "", `#${id}`);
                  setDrawer(false);
                }}
              >
                <span>{n}</span>
                {label}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </nav>
          <div className="side-note">
            <span className="pill">SOURCE MATTERS</span>
            <p>
              Quan sát trước.
              <br />
              Đối chiếu sau.
              <br />
              Kết luận có căn cứ.
            </p>
            <small>
              Demo không đại diện cho sự kiện hoặc hành vi của bất kỳ người chơi
              nào.
            </small>
          </div>
          <footer>
            UIT / SST LAB 5<br />
            <small>Full-stack capstone · 2026</small>
          </footer>
        </aside>
        <main id="main" tabIndex={-1}>
          <div className="page-heading">
            <p className="eyebrow">THE COMMUNITY / EVIDENCE ARCHIVE</p>
            <h1>
              {tab === "reels"
                ? "Every frame deserves context."
                : tab === "copilot"
                  ? "Better questions. Clearer evidence."
                  : "A room for every conversation."}
            </h1>
            <p>
              {tab === "reels"
                ? "Khám phá telemetry và kiểm tra nguồn trước khi ủng hộ."
                : tab === "copilot"
                  ? "Đọc dữ liệu, đối chiếu thời gian, duyệt bản nháp trước khi lưu."
                  : "Hai phòng riêng biệt. Trao đổi có ngữ cảnh, tôn trọng dữ kiện."}
            </p>
          </div>
          <div className="notice">
            <span aria-hidden="true">◇</span>
            <div>
              <strong>Dữ liệu minh họa, chưa được xác minh</strong>
              <p>
                Video và telemetry được tạo để kiểm thử. Chưa có official ban
                log hoặc POV gốc ngày 23/09/2026.
              </p>
            </div>
          </div>
          {tab === "reels" && (
            <>
              <section className="filterbar" aria-label="Bộ lọc bằng chứng">
                <div>
                  <span className="field-label">NGƯỜI CHƠI</span>
                  <div className="button-group">
                    {["", "Himass", "TanVuu"].map((v) => (
                      <button
                        key={v || "all"}
                        aria-pressed={player === v}
                        onClick={() => setPlayer(v)}
                      >
                        {v || "Tất cả"}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="field-label">GIAI ĐOẠN</span>
                  <div className="button-group">
                    {["", "Group", "Final"].map((v) => (
                      <button
                        key={v || "all"}
                        aria-pressed={stage === v}
                        onClick={() => setStage(v)}
                      >
                        {v || "Tất cả"}
                      </button>
                    ))}
                  </div>
                </div>
                <span className="count">
                  {loading ? "…" : visible.length.toString().padStart(2, "0")}{" "}
                  REELS
                </span>
              </section>
              {loading ? (
                <p role="status">Đang tải bằng chứng…</p>
              ) : error ? (
                <div role="alert" className="error">
                  {error} <button onClick={reload}>Thử lại</button>
                </div>
              ) : visible.length === 0 ? (
                <p role="status">Chưa có bằng chứng phù hợp bộ lọc.</p>
              ) : (
                <section
                  className="feed"
                  aria-label="Feed video dọc"
                  tabIndex={0}
                >
                  {visible.map((r) => (
                    <ReelCard key={r.id} reel={r} onEndorse={endorse} />
                  ))}
                </section>
              )}
            </>
          )}
          {tab === "copilot" && (
            <section className="copilot">
              <div className="panel">
                <p className="eyebrow">AGENT + HUMAN INTERFACE</p>
                <h2>Evidence toolkit</h2>
                <p role="status">{mcpStatus}</p>
                <label htmlFor="tool-reel">Bằng chứng</label>
                <select
                  id="tool-reel"
                  value={selectedToolReel}
                  onChange={(e) => setToolReel(e.target.value)}
                >
                  {!items.length && (
                    <option value="">Chưa có bằng chứng để chọn</option>
                  )}
                  {items.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.player} / {r.stage} · {evidenceStatus(r).toUpperCase()}
                    </option>
                  ))}
                </select>
                <div className="tool-buttons">
                  <button
                    disabled={toolBusy || !selectedToolReel}
                    onClick={() => void runTool("queryEvidenceTelemetry")}
                  >
                    01 · Đọc telemetry
                  </button>
                  <button
                    disabled={toolBusy || !selectedToolReel}
                    onClick={() => void runTool("compareBanTimeline")}
                  >
                    02 · Đối chiếu timeline
                  </button>
                </div>
                <label htmlFor="statement">Nội dung đề nghị đối chiếu</label>
                <textarea
                  id="statement"
                  value={statement}
                  maxLength={2000}
                  onChange={(e) => setStatement(e.target.value)}
                />
                <button
                  className="accent"
                  disabled={toolBusy || !token || !selectedToolReel}
                  onClick={() => void runTool("draftCommunityAppeal")}
                >
                  03 · Xem trước bản nháp
                </button>
                {!token && <p>Đăng nhập để tạo và lưu bản nháp.</p>}
                <small>Chỉ lưu sau xác nhận. Không gửi hoặc xuất bản.</small>
              </div>
              <div className="panel output">
                <p className="eyebrow">INPUT / RESULT / PROVENANCE</p>
                <h2>Kết quả đối chiếu</h2>
                <pre aria-live="polite">{toolLog}</pre>
              </div>
            </section>
          )}
          {tab === "chat" && (
            <section className="chat-layout">
              <div className="room-list" aria-label="Chọn phòng">
                {rooms.map((r) => (
                  <button
                    key={r.id}
                    disabled={sending}
                    aria-pressed={room === r.id}
                    onClick={() => {
                      setRoom(r.id);
                      setText("");
                      setSendError("");
                    }}
                  >
                    <strong>{r.name}</strong>
                    <small>{r.subtitle}</small>
                  </button>
                ))}
              </div>
              <div className="panel chat">
                <div className="chat-title">
                  <div>
                    <h2>{rooms.find((r) => r.id === room)?.name}</h2>
                    <p role="status">
                      {token
                        ? chatStatusLabel(chat.status)
                        : "Đăng nhập để truy cập phòng riêng"}
                    </p>
                  </div>
                  <button
                    onClick={chat.reload}
                    disabled={!allowed.includes(room)}
                  >
                    {chat.loading ? "Đang tải…" : "Tải lại"}
                  </button>
                </div>
                {roomError && (
                  <p role="alert" className="error">
                    {roomError}
                  </p>
                )}
                {token && !allowed.includes(room) && (
                  <p>
                    Bạn chưa được cấp quyền phòng này. Hãy liên hệ quản trị
                    viên.
                  </p>
                )}
                {chat.error && (
                  <p role="alert" className="error">
                    {chat.error}
                  </p>
                )}
                <div
                  className="messages"
                  role="log"
                  aria-label="Tin nhắn trong phòng"
                  aria-live="polite"
                >
                  {allowed.includes(room) &&
                    !chat.loading &&
                    chat.messages.length === 0 && (
                      <div className="empty">
                        <span aria-hidden="true">↗</span>
                        <h3>Bắt đầu một cuộc trao đổi</h3>
                        <p>
                          Chia sẻ nguồn, đặt câu hỏi và giữ nguyên ngữ cảnh.
                        </p>
                      </div>
                    )}
                  {allowed.includes(room) &&
                    chat.messages.map((m) => (
                      <article className="bubble" key={m.id}>
                        <div>
                          <strong>{m.displayName}</strong>{" "}
                          <time dateTime={m.createdAt}>
                            {new Date(m.createdAt).toLocaleTimeString("vi-VN")}
                          </time>
                        </div>
                        <p>{m.text}</p>
                      </article>
                    ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send();
                  }}
                >
                  <label htmlFor="message">Tin nhắn</label>
                  <div className="composer">
                    <textarea
                      id="message"
                      value={text}
                      maxLength={2000}
                      disabled={!allowed.includes(room) || sending}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Thêm ngữ cảnh cho cuộc trò chuyện…"
                    />
                    <button
                      className="accent"
                      disabled={
                        !text.trim() || sending || !allowed.includes(room)
                      }
                      type="submit"
                    >
                      {sending ? "Đang gửi…" : "Gửi ↗"}
                    </button>
                  </div>
                  {sendError && (
                    <p role="alert" className="error">
                      {sendError} · Nội dung được giữ để thử gửi lại.
                    </p>
                  )}
                </form>
              </div>
            </section>
          )}
          <footer className="page-footer">
            <span>Evidence Room / 2026</span>
            <span>Minh bạch nguồn. Tôn trọng cộng đồng.</span>
          </footer>
        </main>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="review-title"
        onCancel={(e) => {
          e.preventDefault();
          cancelReview();
        }}
      >
        <h2 id="review-title">Duyệt trước khi lưu bản nháp</h2>
        <p>
          Kiểm tra nội dung và nguồn. Bản nháp sẽ không được gửi hay xuất bản.
        </p>
        <details>
          <summary>Input đã kiểm tra</summary>
          <pre>{JSON.stringify(review?.input, null, 2)}</pre>
        </details>
        <pre>{review?.body}</pre>
        <div className="dialog-actions">
          <button disabled={commitBusy} onClick={cancelReview}>
            Hủy · Không lưu
          </button>
          <button
            className="accent"
            disabled={commitBusy}
            onClick={() => void commit()}
          >
            {commitBusy ? "Đang lưu…" : "Xác nhận lưu bản nháp"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
