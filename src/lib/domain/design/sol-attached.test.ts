import { describe, expect, it } from "vitest";
import { attachedOf, cleanAttached, cleanTurns, NOTHING_TYPED, THUMB_MAX } from "./sol";

const thumb = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

describe("attachedOf", () => {
  it("takes the note off the words and uses the kept files", () => {
    const kept = [{ name: "screenshot-1.png", type: "image/png" as const, thumb }];
    expect(attachedOf("ones like these\n(Attached: screenshot-1.png)", kept)).toEqual({ words: "ones like these", files: kept });
  });

  it("reads the names from the note on a turn from before files were kept", () => {
    const r = attachedOf("Read these\n(Attached: bill.pdf, roof.jpg)");
    expect(r.words).toBe("Read these");
    expect(r.files).toEqual([
      { name: "bill.pdf", type: "application/pdf" },
      { name: "roof.jpg", type: "image/png" },
    ]);
  });

  it("handles a message that was only files, and words with no note", () => {
    expect(attachedOf(`${NOTHING_TYPED}\n(Attached: a.png)`).words).toBe(NOTHING_TYPED);
    expect(attachedOf("(Attached: a.png)").words).toBe("");
    expect(attachedOf("just words")).toEqual({ words: "just words", files: [] });
  });
});

describe("cleanAttached", () => {
  it("keeps only JPEG thumbnails of a sensible size and known kinds", () => {
    expect(
      cleanAttached([
        { name: "a.png", type: "image/png", thumb },
        { name: "b.png", type: "image/png", thumb: "data:image/svg+xml;base64,PHN2Zz4=" },
        { name: "c.png", type: "image/png", thumb: `data:image/jpeg;base64,${"A".repeat(THUMB_MAX)}` },
        { name: "d.exe", type: "application/x-msdownload" },
        { name: "", type: "image/png" },
      ]),
    ).toEqual([
      { name: "a.png", type: "image/png", thumb },
      { name: "b.png", type: "image/png" },
      { name: "c.png", type: "image/png" },
    ]);
  });

  it("is kept on the member's turns only", () => {
    const at = "2026-12-04T01:00:00.000Z";
    const turns = cleanTurns([
      { role: "you", text: "hi", at, attached: [{ name: "a.png", type: "image/png", thumb }] },
      { role: "sol", text: "hello", at, attached: [{ name: "a.png", type: "image/png" }] },
    ]);
    expect(turns[0].attached).toHaveLength(1);
    expect(turns[1].attached).toBeUndefined();
  });
});
