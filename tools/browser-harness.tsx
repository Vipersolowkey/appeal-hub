import Pusher from "pusher-js";
import { useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useChat, type ClientFactory } from "../src/realtime";
import type { ChatMessage } from "../shared/domain";
declare global {
  interface Window {
    transportTest: {
      start: (port: number) => void;
      stop: () => void;
      count: () => number;
      state: () => string;
      reload: () => void;
      room: (id: string) => void;
    };
  }
}
let port = 0;
let root: Root | null = null;
let snapshot = { messages: [] as ChatMessage[], status: "offline" };
let reload = () => {};
let switchRoom: (id: string) => void = () => {};
const createClient: ClientFactory = () =>
  new Pusher("local-fixture", {
    cluster: "mt1",
    wsHost: "127.0.0.1",
    wsPort: port,
    forceTLS: false,
    enabledTransports: ["ws"],
    disableStats: true,
    channelAuthorization: {
      customHandler: (_params, callback) =>
        callback(null, { auth: "local-fixture-signature" }),
    },
  });
function Harness() {
  const [room, setRoom] = useState("appeal");
  const chat = useChat(room, "fixture-token", createClient);
  snapshot = { messages: chat.messages, status: chat.status };
  reload = chat.reload;
  switchRoom = setRoom;
  return (
    <div>
      <h2>React useChat transport fixture</h2>
      <p>{chat.status}</p>
      <output aria-label="Message count">{chat.messages.length}</output>
    </div>
  );
}
window.transportTest = {
  start: (nextPort) => {
    port = nextPort;
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    root.render(<Harness />);
  },
  stop: () => {
    root?.unmount();
    root = null;
  },
  count: () => snapshot.messages.length,
  state: () => snapshot.status,
  reload: () => reload(),
  room: (id) => switchRoom(id),
};
