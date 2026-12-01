// The Sierpinski triangle from the logo, drawn at any depth.
const COLORS = ["#ef6a55", "#f4b73f", "#4b9fe0"]; // bottom-left, top, bottom-right

function build(ax, ay, bx, by, cx, cy, d, i, out) {
  if (d === 0) {
    out.push({ p: `${ax},${ay} ${bx},${by} ${cx},${cy}`, c: COLORS[i] });
    return;
  }
  const ab = [(ax + bx) / 2, (ay + by) / 2], bc = [(bx + cx) / 2, (by + cy) / 2], ca = [(cx + ax) / 2, (cy + ay) / 2];
  build(ax, ay, ab[0], ab[1], ca[0], ca[1], d - 1, i ?? 0, out);
  build(ab[0], ab[1], bx, by, bc[0], bc[1], d - 1, i ?? 2, out);
  build(ca[0], ca[1], bc[0], bc[1], cx, cy, d - 1, i ?? 1, out);
}

export default function Sierpinski({ depth = 5, animate = false, className = "" }) {
  const W = 600, H = 522, tris = [];
  build(0, H, W, H, W / 2, 0, depth, undefined, tris);
  const groups = 27, per = tris.length / groups;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true">
      {Array.from({ length: groups }, (_, k) => (
        <g key={k} className={animate ? "lv" : undefined} style={animate ? { animationDelay: `${(0.15 + k * 0.035).toFixed(3)}s` } : undefined}>
          {tris.slice(Math.round(k * per), Math.round((k + 1) * per)).map((t, j) => (
            <polygon key={j} points={t.p} fill={t.c} />
          ))}
        </g>
      ))}
    </svg>
  );
}
