import { useEffect, useRef, useState } from "react";

const HEIGHT = 220;
const PAD = { top: 28, right: 24, bottom: 30, left: 36 };

/** SGPA per semester as a line. `points` is [{semester, sgpa}], in order, two or more. */
export default function Trend({ points }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);

  // Drawn at its real width, so the text never scales.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const values = points.map((p) => p.sgpa);
  const low = Math.max(0, Math.floor(Math.min(...values) - 0.5));
  const high = Math.min(10, Math.ceil(Math.max(...values) + 0.25));
  const step = high - low > 5 ? 2 : 1;
  const ticks = [];
  for (let t = high; t >= low; t -= step) ticks.push(t);

  const first = points[0].semester;
  const span = points.at(-1).semester - first;
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const x = (semester) => PAD.left + ((semester - first) / span) * plotWidth;
  const y = (sgpa) => PAD.top + ((high - sgpa) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);

  const best = values.indexOf(Math.max(...values));
  const isLabelled = (i) => (active === null ? i === best || i === points.length - 1 : i === active);

  const pickNearest = (e) => {
    const at = e.clientX - box.current.getBoundingClientRect().left;
    const distance = (p) => Math.abs(x(p.semester) - at);
    setActive(points.reduce((near, p, i) => (distance(p) < distance(points[near]) ? i : near), 0));
  };

  return (
    <section className="trend card" aria-labelledby="trend-title">
      <h3 id="trend-title">SGPA by semester</h3>
      <div ref={box} onPointerMove={pickNearest} onPointerDown={pickNearest} onPointerLeave={() => setActive(null)}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img"
            aria-label={points.map((p) => `Semester ${p.semester}: ${p.sgpa.toFixed(2)}`).join(", ")}>
            {ticks.map((t) => (
              <g key={t}>
                <line className="trend-grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
                <text className="trend-axis" x={PAD.left - 12} y={y(t)} dy="0.35em" textAnchor="end">{t}</text>
              </g>
            ))}
            {active !== null && points[active] && (
              <line className="trend-cursor" x1={x(points[active].semester)} x2={x(points[active].semester)}
                y1={PAD.top} y2={HEIGHT - PAD.bottom} />
            )}
            <polyline className="trend-line" points={points.map((p) => `${x(p.semester)},${y(p.sgpa)}`).join(" ")} />
            {points.map((p, i) => (
              <g key={p.semester}>
                <circle className="trend-point" cx={x(p.semester)} cy={y(p.sgpa)} r={i === active ? 6 : 4.5} />
                {isLabelled(i) && (
                  <text className="trend-value" x={x(p.semester)} y={y(p.sgpa) - 12} textAnchor="middle">
                    {p.sgpa.toFixed(2)}
                  </text>
                )}
                <text className="trend-axis" x={x(p.semester)} y={HEIGHT - 6} textAnchor="middle">
                  {`Sem ${p.semester}`}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
    </section>
  );
}
