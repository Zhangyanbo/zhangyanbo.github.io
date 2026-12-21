// A profile drawn in a few tapered strokes. Facing the viewer shortens
// the neck and spreads the wings, without rotating a flat bird upside down.
export function traceBird(pen, b, view = b) {
  const crane = b.kind === 'crane'
  const far = view.far ?? 0.5
  const facing = Math.cos(view.angle)
  const side = facing / Math.hypot(facing, 0.34)
  const tilt = Math.sin(view.angle) * 0.68
  const beat = Math.sin(b.phase),
    trailing = Math.sin(b.phase - 0.59)
  const lift = 0.27 + 0.87 * beat,
    tip = 0.29 + 1.03 * trailing
  const lean = side * 0.4 + b.bank * 0.55
  const weight = 1 + 0.65 * far
  const length = crane ? 23 : 11
  const headX = length * side
  const headY = length * tilt - 1
  const tailX = -(crane ? 25 : 16) * side
  const tailY = -(crane ? 25 : 13) * tilt + 1.2

  // One stroke from trailing legs to beak, with a little more ink
  // just below the wing roots. At distance the small birds lose the body.
  if (crane || far < 0.48) {
    pen.moveTo(tailX, tailY)
    pen.bezierCurveTo(-10 * side, -9 * tilt + 0.3, -6 * side, -1.75 * weight, 0, -1.3 * weight)
    pen.bezierCurveTo(
      0.42 * headX,
      headY * 0.42 - 0.55,
      0.73 * headX,
      headY - 1.55,
      headX * 0.86,
      headY - 0.65,
    )
    pen.lineTo(headX, headY)
    pen.lineTo(headX * 0.82, headY + 0.46)
    pen.bezierCurveTo(
      0.71 * headX,
      headY + 0.16,
      0.47 * headX,
      headY * 0.4 + 0.15,
      3 * side,
      1.1 * weight + 2 * tilt,
    )
    pen.bezierCurveTo(-4 * side, 2.4 * weight, -6 * side, -6 * tilt + 0.88, tailX, tailY)
    pen.closePath()
  }
  // Broken symmetry: a long stroke sweeps back, a shorter one lifts
  // beyond the shoulder. The tips trail the moving wrist.
  for (const s of [-1, 1]) {
    const reach = s * (crane ? 15 : 21) * (1 - 0.7 * lean * s)
    const x = reach - 2.7 * side * (1 - lift)
    const y = -(crane ? 17 : 13) * tip + 7 * lean * s + tilt * reach * side * 0.52
    const elbowX = reach * 0.43
    const elbowY = -3.7 - (crane ? 10 : 7) * lift + 4 * lean * s + tilt * elbowX * side * 0.5
    const w = (crane ? 3.1 : 3.8) * weight * (1 - lean * s * 0.5)
    pen.moveTo(0, 1.2)
    if (s < 0) {
      pen.bezierCurveTo(elbowX * 0.52, elbowY - 0.5, elbowX, elbowY - w, x, y)
      pen.bezierCurveTo(elbowX * 1.43, elbowY + w * 0.56, elbowX, elbowY - w * 0.2, 0, 1.2)
    } else {
      pen.bezierCurveTo(elbowX, elbowY - w * 0.2, elbowX * 1.43, elbowY + w * 0.56, x, y)
      pen.bezierCurveTo(elbowX, elbowY - w, elbowX * 0.52, elbowY - 0.5, 0, 1.2)
    }
    pen.closePath()
  }
}
