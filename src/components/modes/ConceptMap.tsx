"use client";

import React, { useMemo, useState } from "react";
import {
  Compass,
  Loader2,
  Maximize2,
  Network,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { requestAiAssist } from "@/lib/aiClient";
import type {
  ConceptCategory,
  ConceptGraph,
  ReaderDocument,
} from "@/types/reader";

interface ConceptMapProps {
  document: ReaderDocument;
  onUpdateConceptMap?: (graph: ConceptGraph) => void;
}

const CATEGORY_META: Record<
  ConceptCategory,
  { label: string; badge: string; border: string; fill: string }
> = {
  core: {
    label: "Core Concept",
    badge: "★ Core",
    border: "var(--nr-accent)",
    fill: "var(--nr-accent-soft)",
  },
  mechanism: {
    label: "Mechanism",
    badge: "⚙ Mechanism",
    border: "#5E9E7E",
    fill: "rgba(94, 158, 126, 0.14)",
  },
  outcome: {
    label: "Outcome",
    badge: "✦ Outcome",
    border: "#8E96A4",
    fill: "rgba(142, 150, 164, 0.14)",
  },
  example: {
    label: "Context / Constraint",
    badge: "◆ Context",
    border: "#C98D3B",
    fill: "rgba(201, 141, 59, 0.14)",
  },
};

/**
 * Interactive SVG + keyboard-accessible Concept Map with pan/zoom,
 * relationship inspection, and on-demand AI regeneration.
 */
export function ConceptMap({ document, onUpdateConceptMap }: ConceptMapProps) {
  const graph = document.conceptMap;
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () => graph.nodes[0]?.id ?? ""
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const nodeById = useMemo(() => {
    const map = new Map<string, ConceptGraph["nodes"][number]>();
    for (const node of graph.nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [graph.nodes]);

  const activeNode =
    nodeById.get(selectedNodeId) ?? graph.nodes[0] ?? null;

  const connectedEdges = useMemo(() => {
    if (!activeNode) return [];
    return graph.edges.filter(
      (e) => e.source === activeNode.id || e.target === activeNode.id
    );
  }, [graph.edges, activeNode]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setStatusMsg(null);
    const res = await requestAiAssist(
      {
        action: "concept-map",
        title: document.title,
        fullText: document.content,
      },
      document
    );
    if (res.conceptMap) {
      onUpdateConceptMap?.(res.conceptMap);
      setSelectedNodeId(res.conceptMap.nodes[0]?.id ?? "");
      setStatusMsg(
        res.mode === "ai"
          ? "Concept map regenerated via AI."
          : "Refreshed with smart structural analyzer."
      );
    }
    setRegenerating(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <section
      aria-labelledby="concept-map-heading"
      className="space-y-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-4 sm:p-6 shadow-sm"
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--nr-border)] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Network className="h-4 w-4 text-[var(--nr-accent)]" aria-hidden="true" />
            <h2
              id="concept-map-heading"
              className="text-lg font-bold text-[var(--nr-ink)]"
            >
              {graph.title}
            </h2>
          </div>
          <p className="text-xs text-[var(--nr-muted)]">
            Click or Tab to any concept node to inspect how ideas connect. Drag
            canvas to pan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Map zoom controls"
            className="flex items-center gap-1 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-1"
          >
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
              className="rounded-lg p-1.5 text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-1.5 font-mono text-xs text-[var(--nr-muted)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              className="rounded-lg p-1.5 text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Reset map view"
              onClick={resetView}
              className="rounded-lg p-1.5 text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            disabled={regenerating}
            onClick={handleRegenerate}
            className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-white cursor-pointer transition-colors disabled:opacity-60"
          >
            {regenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Refresh Map
          </button>
        </div>
      </div>

      {/* Category legend */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(Object.keys(CATEGORY_META) as ConceptCategory[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          return (
            <span
              key={cat}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium text-[var(--nr-ink)]"
              style={{
                borderColor: meta.border,
                backgroundColor: meta.fill,
              }}
            >
              {meta.badge}
            </span>
          );
        })}
        {statusMsg && (
          <span role="status" className="ml-auto text-xs font-medium text-[var(--nr-accent)]">
            {statusMsg}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Interactive SVG Graph Canvas */}
        <div
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("[data-node-id]")) return;
            setDragging({
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            });
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({
              x: dragging.origX + (e.clientX - dragging.startX),
              y: dragging.origY + (e.clientY - dragging.startY),
            });
          }}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
          className="relative h-[420px] sm:h-[480px] overflow-hidden rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)]/70 lg:col-span-2 cursor-grab active:cursor-grabbing select-none"
        >
          <svg
            role="img"
            aria-label={`Interactive concept map for ${graph.title}`}
            viewBox="0 0 900 540"
            className="h-full w-full"
          >
            <defs>
              <marker
                id="nr-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--nr-muted)" />
              </marker>
              <marker
                id="nr-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--nr-accent)" />
              </marker>
            </defs>

            <g
              transform={`translate(${pan.x} ${pan.y}) translate(450 270) scale(${zoom}) translate(-450 -270)`}
            >
              {/* Edges */}
              {graph.edges.map((edge) => {
                const src = nodeById.get(edge.source);
                const tgt = nodeById.get(edge.target);
                if (!src || !tgt) return null;

                const isHighlighted =
                  activeNode &&
                  (edge.source === activeNode.id ||
                    edge.target === activeNode.id);

                const midX = (src.x + tgt.x) / 2;
                const midY = (src.y + tgt.y) / 2 - 18;
                const pathD = `M ${src.x} ${src.y} Q ${midX} ${midY} ${tgt.x} ${tgt.y}`;

                return (
                  <g key={edge.id}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={
                        isHighlighted ? "var(--nr-accent)" : "var(--nr-border)"
                      }
                      strokeWidth={isHighlighted ? 3 : 2}
                      strokeDasharray={isHighlighted ? undefined : "4 3"}
                      markerEnd={
                        isHighlighted
                          ? "url(#nr-arrow-active)"
                          : "url(#nr-arrow)"
                      }
                    />
                    <rect
                      x={midX - 44}
                      y={midY - 10}
                      width={88}
                      height={20}
                      rx={8}
                      fill="var(--nr-card)"
                      stroke={
                        isHighlighted ? "var(--nr-accent)" : "var(--nr-border)"
                      }
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isHighlighted ? "700" : "500"}
                      fill={
                        isHighlighted ? "var(--nr-accent)" : "var(--nr-muted)"
                      }
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {graph.nodes.map((node) => {
                const meta = CATEGORY_META[node.category];
                const isSelected = activeNode?.id === node.id;
                const boxWidth = Math.max(146, node.label.length * 8.2 + 28);
                const boxHeight = 52;

                return (
                  <g
                    key={node.id}
                    data-node-id={node.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${node.label} (${meta.label}): ${node.summary}`}
                    onClick={() => setSelectedNodeId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedNodeId(node.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                    transform={`translate(${node.x}, ${node.y})`}
                  >
                    <rect
                      x={-boxWidth / 2}
                      y={-boxHeight / 2}
                      width={boxWidth}
                      height={boxHeight}
                      rx={14}
                      fill={isSelected ? "var(--nr-accent)" : "var(--nr-card)"}
                      stroke={isSelected ? "var(--nr-accent)" : meta.border}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                    <text
                      x={0}
                      y={-4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={isSelected ? "var(--nr-accent-ink)" : meta.border}
                    >
                      {meta.badge}
                    </text>
                    <text
                      x={0}
                      y={14}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill={isSelected ? "var(--nr-accent-ink)" : "var(--nr-ink)"}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Selected Node Detail Inspector */}
        <aside
          aria-label="Selected concept details"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-5"
        >
          {activeNode ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span
                  className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                  style={{
                    borderColor: CATEGORY_META[activeNode.category].border,
                    backgroundColor: CATEGORY_META[activeNode.category].fill,
                  }}
                >
                  {CATEGORY_META[activeNode.category].badge}
                </span>
                <h3 className="text-xl font-bold text-[var(--nr-ink)]">
                  {activeNode.label}
                </h3>
              </div>

              <p className="text-sm leading-relaxed text-[var(--nr-ink)]">
                {activeNode.summary}
              </p>

              <div className="space-y-2 border-t border-[var(--nr-border)] pt-3">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--nr-muted)]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Connections ({connectedEdges.length})
                </h4>
                {connectedEdges.length === 0 ? (
                  <p className="text-xs text-[var(--nr-muted)]">
                    No direct connections.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {connectedEdges.map((edge) => {
                      const isOutgoing = edge.source === activeNode.id;
                      const peerId = isOutgoing ? edge.target : edge.source;
                      const peer = nodeById.get(peerId);
                      if (!peer) return null;

                      return (
                        <li key={edge.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedNodeId(peer.id)}
                            className="flex w-full items-center justify-between rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-3 py-2 text-left hover:border-[var(--nr-accent)] cursor-pointer transition-colors"
                          >
                            <span>
                              {isOutgoing ? (
                                <>
                                  <span className="font-semibold text-[var(--nr-accent)]">
                                    {edge.label}
                                  </span>{" "}
                                  →{" "}
                                  <strong className="text-[var(--nr-ink)]">
                                    {peer.label}
                                  </strong>
                                </>
                              ) : (
                                <>
                                  <strong className="text-[var(--nr-ink)]">
                                    {peer.label}
                                  </strong>{" "}
                                  <span className="font-semibold text-[var(--nr-accent)]">
                                    {edge.label}
                                  </span>{" "}
                                  → this
                                </>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--nr-muted)]">
              Select a node in the concept map to see details.
            </p>
          )}

          <p className="border-t border-[var(--nr-border)] pt-3 text-[11px] text-[var(--nr-muted)]">
            Visual concept maps help learners with ADHD and dyslexia see the
            big picture before diving into dense paragraphs.
          </p>
        </aside>
      </div>
    </section>
  );
}
