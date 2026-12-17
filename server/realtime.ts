import type Pusher from "pusher";
import { Message } from "./models";
import { asMessage } from "./app";
// One stream per server process, only inserts in known rooms, no whole-database watch.
export function startMessageStream(
  publish: (channel: string, event: string, data: unknown) => Promise<unknown>,
  retryDelayMs = 150,
) {
  const stream = Message.watch(
    [
      {
        $match: {
          operationType: "insert",
          "fullDocument.roomId": { $in: ["appeal", "tactics"] },
        },
      },
    ],
    { fullDocument: "default" },
  );
  let queue = Promise.resolve();
  let lastError: string | null = null;
  let published = 0;
  let failed = 0;
  let retries = 0;
  stream.on("change", (change) => {
    if (change.operationType === "insert") {
      queue = queue.then(async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            await publish(
              `private-room-${change.fullDocument.roomId}`,
              "message",
              asMessage(change.fullDocument),
            );
            published++;
            return;
          } catch {
            if (attempt < 2) {
              retries++;
              await new Promise((resolve) =>
                setTimeout(resolve, retryDelayMs * (attempt + 1)),
              );
            } else {
              failed++;
              lastError = "publish_failed";
            }
          }
        }
      });
    }
  });
  stream.on("error", () => {
    lastError = "change_stream_failed";
  });
  return {
    status: () => ({ published, failed, retries, lastError }),
    close: async () => {
      await stream.close();
      await queue;
    },
  };
}
export const pusherPublisher =
  (pusher: Pusher) => (channel: string, event: string, data: unknown) =>
    pusher.trigger(channel, event, data);
