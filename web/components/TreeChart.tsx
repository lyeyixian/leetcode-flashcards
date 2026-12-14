"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

const ZOOMS = [0.4, 0.6, 0.8, 1];

/**
 * A drag area for the decision tree chart. It opens with the first question in view,
 * and the − and + buttons zoom out to see the shape of the tree.
 */
export function TreeChart({
  width,
  height,
  rootX,
  children,
}: {
  width: number;
  height: number;
  rootX: number;
  children: ReactNode;
}) {
  const box = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = rootX * zoom - el.clientWidth / 2;
  }, [rootX, zoom]);

  const i = ZOOMS.indexOf(zoom);
  return (
    <>
      <div className="row tree-zoom">
        <button
          type="button"
          className="icon-button"
          aria-label="Zoom out"
          disabled={i === 0}
          onClick={() => setZoom(ZOOMS[i - 1] ?? zoom)}
        >
          −
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Zoom in"
          disabled={i === ZOOMS.length - 1}
          onClick={() => setZoom(ZOOMS[i + 1] ?? zoom)}
        >
          +
        </button>
      </div>
      <section ref={box} className="tree-chart" aria-label="Decision tree">
        <div style={{ width: width * zoom, height: height * zoom }}>
          <div className="tree-canvas" style={{ width, height, transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
            {children}
          </div>
        </div>
      </section>
    </>
  );
}
