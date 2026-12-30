import "server-only"

type Box = { type: string; start: number; end: number }

function* boxes(bytes: Buffer, start: number, end: number): Generator<Box> {
  while (start + 8 <= end) {
    let size = bytes.readUInt32BE(start)
    const type = bytes.toString("ascii", start + 4, start + 8)
    let header = 8
    if (size === 1) {
      header = 16
      if (start + header > end) return
      size = Number(bytes.readBigUInt64BE(start + 8))
    }
    if (size === 0) size = end - start
    if (size < header || size > end - start) return
    yield { type, start: start + header, end: start + size }
    start += size
  }
}

export function isMp4Video(bytes: Buffer) {
  let fileType = false
  let mediaData = false
  let videoTrack = false
  for (const box of boxes(bytes, 0, bytes.length)) {
    if (box.type === "ftyp" && box.end - box.start >= 8) {
      const majorBrand = bytes.toString("ascii", box.start, box.start + 4)
      fileType = majorBrand !== "qt  "
    }
    if (box.type === "mdat" && box.end > box.start) mediaData = true
    if (box.type !== "moov") continue
    for (const track of boxes(bytes, box.start, box.end)) {
      if (track.type !== "trak") continue
      for (const media of boxes(bytes, track.start, track.end)) {
        if (media.type !== "mdia") continue
        for (const handler of boxes(bytes, media.start, media.end)) {
          if (handler.type === "hdlr" && handler.end - handler.start >= 12 &&
              bytes.toString("ascii", handler.start + 8, handler.start + 12) === "vide") {
            videoTrack = true
          }
        }
      }
    }
  }
  return fileType && mediaData && videoTrack
}
