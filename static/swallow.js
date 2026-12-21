// A single ink outline shared by Canvas and the static SVG. In its own frame
// the swallow faces right. The outer primaries trail the wrist on each beat.
export function traceSwallow(pen, phase, bank, pitch) {
  const beat = Math.sin(phase)
  const tip = Math.sin(phase - 0.72)
  const fold = (1 - Math.cos(phase)) * 0.5
  const length = Math.sqrt(1 - 0.62 * pitch * pitch)
  const tail = length * (1 - 0.09 * fold)
  const fork = 5.5 + 1.6 * beat

  function wing(side) {
    const inner = side * Math.cos(0.51 * beat + side * bank)
    const outer = side * Math.cos(0.72 * tip + side * bank)
    const wrist = 8.2 - 2.5 * fold - 4 * pitch * beat
    const sweep = -9 - 6 * fold - 8 * pitch * tip
    // From the shoulder round the leading edge, then back along the
    // concave trailing edge. Reverse the lower wing to close the contour.
    const elbow = -2.4 - 2 * fold - 3 * pitch * beat
    const reach = 11 * inner + 14 * outer
    const bend = 11 * inner
    if (side < 0) {
      pen.bezierCurveTo(wrist, -6, wrist + 1, bend, sweep, reach)
      pen.bezierCurveTo(elbow - 1, reach * 0.68, elbow + 0.6, bend * 1.14, elbow, bend * 0.83)
      pen.bezierCurveTo(elbow - 0.4, bend * 0.65, -2.7, -4, -4.7, -2.15)
    } else {
      pen.bezierCurveTo(-2.7, 4, elbow - 0.4, bend * 0.65, elbow, bend * 0.83)
      pen.bezierCurveTo(elbow + 0.6, bend * 1.14, elbow - 1, reach * 0.68, sweep, reach)
      pen.bezierCurveTo(wrist + 1, bend, wrist, 6, 5.2 * length, 2.45)
    }
  }
  pen.moveTo(14 * length, 0)
  pen.lineTo(11.5 * length, -0.9)
  pen.bezierCurveTo(10 * length, -3.2, 8 * length, -2.3, 5.2 * length, -2.45)
  wing(-1)
  pen.bezierCurveTo(-9 * tail, -1.1, -10 * tail, -2.2, -21 * tail, -fork)
  pen.bezierCurveTo(-16 * tail, -2.2, -12 * tail, -0.6, -10 * tail, 0)
  pen.bezierCurveTo(-12 * tail, 0.6, -16 * tail, 2.2, -21 * tail, fork)
  pen.bezierCurveTo(-10 * tail, 2.2, -9 * tail, 1.1, -4.7, 2.15)
  wing(1)
  pen.bezierCurveTo(8 * length, 2.3, 10 * length, 3.2, 11.5 * length, 0.9)
  pen.closePath()
}
