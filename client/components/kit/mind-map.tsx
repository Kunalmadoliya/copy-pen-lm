"use client";

import {
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Maximize2, Minus, Plus } from "lucide-react";

import { Button } from "./button";
import { Segmented } from "./segmented";
import { cn } from "@/lib/utils";

export type MindMapNode = { id: string; label: string };
export type MindMapEdge = { id?: string; source: string; target: string };

type TreeNode = {
  id: string;
  label: string;
  depth: number;
  branch: number;
  side: 1 | -1;
  children: TreeNode[];
};

type Placed = {
  node: TreeNode;
  x: number; // box left
  y: number; // box centre
  w: number;
  h: number;
  lines: string[];
  hiddenCount: number;
};

/** Branch colours: mid-tones that read on both the light and dark paper. */
const BRANCH = ["#3b5bdb", "#d9480f", "#2b8a3e", "#ae3ec9", "#0c8599", "#e67700", "#c2255c", "#5f3dc4"];

const STYLE = {
  root: { chars: 18, font: 15, lineH: 19, padX: 20, padY: 13, weight: 700 },
  first: { chars: 20, font: 13.5, lineH: 17, padX: 14, padY: 9, weight: 600 },
  leaf: { chars: 24, font: 12.5, lineH: 16, padX: 3, padY: 5, weight: 450 },
};

function styleFor(depth: number) {
  return depth === 0 ? STYLE.root : depth === 1 ? STYLE.first : STYLE.leaf;
}

function wrap(label: string, max: number) {
  const words = label.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > 3) {
    const kept = lines.slice(0, 3);
    kept[2] = `${kept[2].slice(0, max - 1)}…`;
    return kept;
  }
  return lines.map((l) => (l.length > max + 6 ? `${l.slice(0, max + 5)}…` : l));
}

function measure(node: TreeNode) {
  const s = styleFor(node.depth);
  const lines = wrap(node.label, s.chars);
  const longest = Math.max(...lines.map((l) => l.length), 1);
  return {
    lines,
    w: Math.round(longest * s.font * 0.56 + s.padX * 2),
    h: Math.round(lines.length * s.lineH + s.padY * 2),
  };
}

function buildTree(nodes: MindMapNode[], edges: MindMapEdge[]): TreeNode | null {
  if (nodes.length === 0) return null;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const incoming = new Set(edges.map((e) => e.target));
  const rootData = !incoming.has(nodes[0].id)
    ? nodes[0]
    : (nodes.find((n) => !incoming.has(n.id)) ?? nodes[0]);
  const kids = new Map<string, string[]>();
  for (const edge of edges) {
    if (!byId.has(edge.source) || !byId.has(edge.target)) continue;
    kids.set(edge.source, [...(kids.get(edge.source) ?? []), edge.target]);
  }
  const visited = new Set<string>();
  const make = (id: string, depth: number): TreeNode => {
    visited.add(id);
    const children: TreeNode[] = [];
    for (const child of kids.get(id) ?? []) {
      if (!visited.has(child)) children.push(make(child, depth + 1));
    }
    return { id, label: byId.get(id)!.label, depth, branch: 0, side: 1, children };
  };
  const root = make(rootData.id, 0);
  // Anything not reachable from the root hangs off it, so nothing is lost.
  for (const n of nodes) {
    if (!visited.has(n.id)) root.children.push(make(n.id, 1));
  }

  // Balance the first-level branches between right and left by size.
  const leafCount = (n: TreeNode): number =>
    n.children.length === 0 ? 1 : n.children.reduce((sum, c) => sum + leafCount(c), 0);
  let right = 0;
  let left = 0;
  root.children.forEach((child, index) => {
    const size = leafCount(child);
    const side: 1 | -1 = right <= left ? 1 : -1;
    if (side === 1) right += size;
    else left += size;
    const paint = (n: TreeNode) => {
      n.branch = index;
      n.side = side;
      n.children.forEach(paint);
    };
    paint(child);
  });
  return root;
}

function layout(root: TreeNode, collapsed: Set<string>) {
  const placed: Placed[] = [];
  const visible = (n: TreeNode) => (collapsed.has(n.id) ? [] : n.children);
  const count = (n: TreeNode): number =>
    n.children.reduce((sum, c) => sum + 1 + count(c), 0);

  const rootM = measure(root);
  placed.push({ node: root, x: -rootM.w / 2, y: 0, w: rootM.w, h: rootM.h, lines: rootM.lines, hiddenCount: 0 });

  for (const side of [1, -1] as const) {
    const firsts = root.children.filter((c) => c.side === side);
    if (firsts.length === 0) continue;

    // Column widths per depth on this side.
    const colW: number[] = [];
    const scan = (n: TreeNode) => {
      colW[n.depth] = Math.max(colW[n.depth] ?? 0, measure(n).w);
      visible(n).forEach(scan);
    };
    firsts.forEach(scan);
    const edgeAt: number[] = [];
    edgeAt[1] = rootM.w / 2 + 64;
    for (let d = 2; d < colW.length; d++) edgeAt[d] = edgeAt[d - 1] + colW[d - 1] + 56;

    const sidePlaced: Placed[] = [];
    let cursor = 0;
    const place = (n: TreeNode): number => {
      const m = measure(n);
      const kids = visible(n);
      let y: number;
      if (kids.length === 0) {
        y = cursor + m.h / 2;
        cursor += m.h + (n.depth === 1 ? 18 : 10);
      } else {
        const ys = kids.map(place);
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      const inner = edgeAt[n.depth];
      const x = side === 1 ? inner : -inner - m.w;
      sidePlaced.push({
        node: n,
        x,
        y,
        w: m.w,
        h: m.h,
        lines: m.lines,
        hiddenCount: collapsed.has(n.id) ? count(n) : 0,
      });
      return y;
    };
    firsts.forEach((child, i) => {
      if (i > 0) cursor += 14;
      place(child);
    });
    const shift = -cursor / 2;
    sidePlaced.forEach((p) => (p.y += shift));
    placed.push(...sidePlaced);
  }
  return placed;
}

/** Point where a connector leaves (outer) or enters (inner) a node. */
function anchor(p: Placed, end: "inner" | "outer") {
  const side = p.node.side;
  const underline = p.node.depth >= 2;
  const y = underline ? p.y + p.h / 2 : p.y;
  if (p.node.depth === 0) return { x: 0, y: p.y };
  const leftX = p.x;
  const rightX = p.x + p.w;
  const x =
    end === "inner" ? (side === 1 ? leftX : rightX) : side === 1 ? rightX : leftX;
  return { x, y };
}

export function MindMap({
  nodes,
  edges,
  className,
}: {
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  className?: string;
}) {
  const root = useMemo(() => buildTree(nodes, edges), [nodes, edges]);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [view, setView] = useState<"map" | "outline">("map");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number; ratio: number } | null>(null);

  const placed = useMemo(() => (root ? layout(root, collapsed) : []), [root, collapsed]);

  if (!root) return <p className="text-sm text-pencil">This mind map is empty.</p>;

  const pad = 40;
  const minX = Math.min(...placed.map((p) => p.x)) - pad;
  const maxX = Math.max(...placed.map((p) => p.x + p.w)) + pad;
  const minY = Math.min(...placed.map((p) => p.y - p.h / 2)) - pad;
  const maxY = Math.max(...placed.map((p) => p.y + p.h / 2)) + pad;
  const vbW = maxX - minX;
  const vbH = maxY - minY;
  const cx = minX + vbW / 2;
  const cy = minY + vbH / 2;

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if ((event.target as Element).closest("[data-node]")) return;
    const svg = svgRef.current;
    if (!svg) return;
    svg.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      px: pan.x,
      py: pan.y,
      ratio: vbW / svg.clientWidth / zoom,
    };
  };
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    setPan({ x: d.px + (event.clientX - d.x) * d.ratio, y: d.py + (event.clientY - d.y) * d.ratio });
  };
  const endDrag = () => {
    drag.current = null;
  };

  const connectors = placed
    .filter((p) => p.node.depth > 0)
    .map((child) => {
      const parent = placed.find((p) => p.node.children.some((c) => c.id === child.node.id));
      if (!parent) return null;
      const a = parent.node.depth === 0 ? { x: 0, y: 0 } : anchor(parent, "outer");
      const b = anchor(child, "inner");
      const mid = (a.x + b.x) / 2;
      const color = BRANCH[child.node.branch % BRANCH.length];
      const width = child.node.depth === 1 ? 3.2 : child.node.depth === 2 ? 2 : 1.4;
      return (
        <path
          key={`edge-${child.node.id}`}
          d={`M${a.x},${a.y} C${mid},${a.y} ${mid},${b.y} ${b.x},${b.y}`}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          opacity={0.85}
        />
      );
    });

  const renderOutline = (n: TreeNode): ReactNode => (
    <li key={n.id} className="my-1">
      <span
        className={cn(
          n.depth === 0 && "font-heading text-lg font-bold",
          n.depth === 1 && "font-semibold",
        )}
        style={n.depth > 0 ? { color: n.depth === 1 ? BRANCH[n.branch % BRANCH.length] : undefined } : undefined}
      >
        {n.label}
      </span>
      {n.children.length > 0 && (
        <ul className="ml-2 border-l border-line pl-4">{n.children.map(renderOutline)}</ul>
      )}
    </li>
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <Segmented
          label="Mind map view"
          value={view}
          onChange={setView}
          options={[
            { value: "map", label: "Map" },
            { value: "outline", label: "Outline" },
          ]}
          className="w-auto border-b-0"
        />
        {view === "map" && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, z / 1.25))}>
              <Minus />
            </Button>
            <span className="w-11 text-center text-xs tabular-nums text-pencil">{Math.round(zoom * 100)}%</span>
            <Button variant="ghost" size="icon-sm" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.5, z * 1.25))}>
              <Plus />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Fit to view"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              <Maximize2 />
            </Button>
          </div>
        )}
      </div>

      {view === "outline" ? (
        <ul className="rounded-lg border border-line bg-sheet p-5 text-[0.95rem] leading-7">{renderOutline(root)}</ul>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-sheet">
          <svg
            ref={svgRef}
            viewBox={`${minX} ${minY} ${vbW} ${vbH}`}
            style={{ aspectRatio: `${vbW} / ${vbH}` }}
            className="block max-h-[70vh] min-h-64 w-full cursor-grab touch-none select-none active:cursor-grabbing"
            role="group"
            aria-label={`Mind map of ${nodes.length} topics. Drag to move around; select a topic to fold or unfold it.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <g transform={`translate(${cx} ${cy}) scale(${zoom}) translate(${-cx + pan.x} ${-cy + pan.y})`}>
              {connectors}
              {placed.map((p) => {
                const n = p.node;
                const s = styleFor(n.depth);
                const color = BRANCH[n.branch % BRANCH.length];
                const hasKids = n.children.length > 0 && n.depth > 0;
                const isCollapsed = collapsed.has(n.id);
                const textX =
                  n.depth <= 1 ? p.x + p.w / 2 : n.side === 1 ? p.x + s.padX : p.x + p.w - s.padX;
                const anchorText = n.depth <= 1 ? "middle" : n.side === 1 ? "start" : "end";
                const firstLineY = p.y - ((p.lines.length - 1) * s.lineH) / 2 - (n.depth >= 2 ? 2 : 0);
                const outer = anchor(p, "outer");
                return (
                  <g
                    key={n.id}
                    data-node
                    role={hasKids ? "button" : undefined}
                    tabIndex={hasKids ? 0 : undefined}
                    aria-expanded={hasKids ? !isCollapsed : undefined}
                    aria-label={hasKids ? `${n.label}, ${isCollapsed ? "folded" : "open"}` : undefined}
                    onClick={hasKids ? () => toggle(n.id) : undefined}
                    onKeyDown={
                      hasKids
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              toggle(n.id);
                            }
                          }
                        : undefined
                    }
                    className={cn("outline-none", hasKids && "cursor-pointer [&:focus-visible>rect]:stroke-3")}
                  >
                    <title>{n.label}</title>
                    {n.depth === 0 && (
                      <rect x={p.x} y={p.y - p.h / 2} width={p.w} height={p.h} rx={p.h / 2} fill="var(--ink)" />
                    )}
                    {n.depth === 1 && (
                      <rect
                        x={p.x}
                        y={p.y - p.h / 2}
                        width={p.w}
                        height={p.h}
                        rx={10}
                        fill={color}
                        fillOpacity={0.12}
                        stroke={color}
                        strokeWidth={1.6}
                      />
                    )}
                    {n.depth >= 2 && (
                      <>
                        <rect x={p.x} y={p.y - p.h / 2} width={p.w} height={p.h} fill="transparent" />
                        <line
                          x1={p.x}
                          x2={p.x + p.w}
                          y1={p.y + p.h / 2}
                          y2={p.y + p.h / 2}
                          stroke={color}
                          strokeWidth={n.depth === 2 ? 2 : 1.4}
                          strokeLinecap="round"
                        />
                      </>
                    )}
                    <text
                      x={textX}
                      textAnchor={anchorText}
                      fontSize={s.font}
                      fontWeight={s.weight}
                      fill={n.depth === 0 ? "var(--on-ink)" : "var(--graphite)"}
                    >
                      {p.lines.map((line, i) => (
                        <tspan key={i} x={textX} y={firstLineY + i * s.lineH} dominantBaseline="middle">
                          {line}
                        </tspan>
                      ))}
                    </text>
                    {hasKids && (
                      <g transform={`translate(${outer.x + n.side * 11} ${outer.y})`}>
                        <circle r={isCollapsed ? 10 : 6.5} fill="var(--sheet)" stroke={color} strokeWidth={1.5} />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={isCollapsed ? 10 : 10}
                          fontWeight={700}
                          fill={color}
                        >
                          {isCollapsed ? `+${p.hiddenCount}` : "−"}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      )}
      {view === "map" && (
        <p className="text-xs text-pencil">
          {nodes.length} topics. Drag to move around, and click a topic with a dot to fold or unfold its branch.
        </p>
      )}
    </div>
  );
}
