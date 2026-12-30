import { WebSocketServer } from "ws";

/** Milliseconds and mouth positions that the stand-in sends with every line. */
export const MOUTH = [[50, 0], [120, 21], [300, 2], [450, 8], [700, 0]];

const LINES = "\r\n";
const headers = (path, id, more = "") => `X-RequestId:${id}${LINES}Path:${path}${LINES}${more}`;

/** Azure puts the length of the headers first, and the sound after them. */
function soundMessage(id, sound) {
  const head = Buffer.from(headers("audio", id, `X-StreamId:1${LINES}`));
  const length = Buffer.alloc(2);
  length.writeInt16BE(head.length);
  return Buffer.concat([length, head, sound]);
}

/**
 * Stands in for Azure's live voice on a local server. `sounds` are the parts of
 * the voice. The answer is empty when `silent()` is true. Returns the lines asked for.
 */
export function standInForLiveVoice(server, { sounds, silent = () => false }) {
  const asked = [];
  new WebSocketServer({ server }).on("connection", (socket) => {
    socket.on("message", (data) => {
      const [head, ...body] = data.toString().split(LINES + LINES);
      if (!/path: *ssml/i.test(head)) return;
      const id = /x-requestid: *(\S+)/i.exec(head)[1];
      asked.push(body.join(LINES + LINES));
      if (silent()) return socket.close();
      const send = (path, value) =>
        socket.send(headers(path, id, `Content-Type:application/json${LINES}${LINES}${JSON.stringify(value)}`));
      send("turn.start", { context: { serviceTag: "test" } });
      send("response", { context: { serviceTag: "test" }, audio: { type: "inline", streamId: "1" } });
      for (const [ms, VisemeId] of MOUTH) {
        send("audio.metadata", {
          Metadata: [{ Type: "Viseme", Data: { Offset: ms * 10_000, VisemeId, IsLastAnimation: true } }],
        });
      }
      for (const sound of sounds) socket.send(soundMessage(id, sound));
      send("turn.end", {});
    });
  });
  return asked;
}
