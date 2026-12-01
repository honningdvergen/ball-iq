// headspan — how wide the whole HEAD is at each height of the face, from
// Apple's person mask, offline (Mystery Player photos, pass 3, 1 Dec 2026).
//
//   swiftc -O -o <dir>/headspan scripts/facebox/headspan.swift
//   <dir>/headspan img1.jpg img2.jpg ...      # NDJSON, one row per image
//
// Vision's face box is the FACE. On a turned head the rest of the head is to
// one side of it. Vision's person mask outlines the person, hair included, so
// the run of mask that holds the face, at heights between the hair and the
// mouth (above the neck and shoulders), is the head. Per image: the largest
// face's box (top-left origin, fractions) and, for rows from 0.35 face-heights
// above the box to its bottom edge, the left and right end of that run.
// Nothing here says who anyone is: it measures a shape in a picture.
import Foundation
import Vision
import CoreImage

struct Span: Encodable { let at: Double; let l: Double; let r: Double } // at: face-heights from the box's top
struct Row: Encodable { let file: String; let ok: Bool; let faces: Int; let x: Double?, y: Double?, w: Double?, h: Double?, yaw: Double?; let spans: [Span]; let err: String? }
let enc = JSONEncoder()
func emit(_ r: Row) { if let d = try? enc.encode(r), let s = String(data: d, encoding: .utf8) { print(s) } }

for path in CommandLine.arguments.dropFirst() {
  autoreleasepool {
    func fail(_ e: String, _ n: Int = 0) { emit(Row(file: path, ok: false, faces: n, x: nil, y: nil, w: nil, h: nil, yaw: nil, spans: [], err: e)) }
    guard let img = CIImage(contentsOf: URL(fileURLWithPath: path)) else { fail("unreadable"); return }
    let rect = VNDetectFaceRectanglesRequest()
    rect.revision = VNDetectFaceRectanglesRequestRevision3
    let seg = VNGeneratePersonSegmentationRequest()
    seg.qualityLevel = .accurate
    seg.outputPixelFormat = kCVPixelFormatType_OneComponent8
    do { try VNImageRequestHandler(ciImage: img, options: [:]).perform([rect, seg]) } catch { fail("\(error)"); return }
    let obs = rect.results ?? []
    guard let best = obs.max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height }) else { fail("no face"); return }
    guard let mask = seg.results?.first?.pixelBuffer else { fail("no mask", obs.count); return }
    let b = best.boundingBox
    let fx = Double(b.origin.x), fy = 1.0 - Double(b.origin.y) - Double(b.height), fw = Double(b.width), fh = Double(b.height)
    CVPixelBufferLockBaseAddress(mask, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
    let MW = CVPixelBufferGetWidth(mask), MH = CVPixelBufferGetHeight(mask), stride = CVPixelBufferGetBytesPerRow(mask)
    guard let base = CVPixelBufferGetBaseAddress(mask)?.assumingMemoryBound(to: UInt8.self) else { fail("no mask data", obs.count); return }
    var spans: [Span] = []
    var at = -0.35
    while at <= 1.0001 {
      let row = Int((fy + at * fh) * Double(MH))
      if row >= 0 && row < MH {
        let c = min(MW - 1, max(0, Int((fx + fw / 2) * Double(MW))))
        let p = base + row * stride
        if p[c] >= 128 {
          var l = c, r = c
          while l > 0 && p[l - 1] >= 128 { l -= 1 }
          while r < MW - 1 && p[r + 1] >= 128 { r += 1 }
          spans.append(Span(at: (at * 100).rounded() / 100, l: Double(l) / Double(MW), r: Double(r + 1) / Double(MW)))
        }
      }
      at += 0.05
    }
    emit(Row(file: path, ok: true, faces: obs.count, x: fx, y: fy, w: fw, h: fh, yaw: best.yaw.map { $0.doubleValue * 180 / Double.pi }, spans: spans, err: nil))
  }
}
