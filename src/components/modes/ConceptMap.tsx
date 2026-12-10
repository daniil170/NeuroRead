"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Compass,
  Loader2,
  LocateFixed,
  Network,
  Quote,
  RefreshCw,
  Sparkles,
  Volume2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { requestAiAssist } from "@/lib/aiClient";
import { splitIntoSentences } from "@/lib/textChunker";
import type {
  ConceptCategory,
  ConceptGraph,
  ConceptNode,
  ReaderDocument,
} from "@/types/reader";

interface ConceptMapProps {
  document: ReaderDocument;
  onUpdateConceptMap?: (graph: ConceptGraph) => void;
}

interface SimNode extends ConceptNode {
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

const CATEGORY_META: Record<
  ConceptCategory,
  { label: string; symbol: string; color: string; soft: string }
> = {
  core: {
    label: "Core",
    symbol: "★",
    color: "#E5A93C",
    soft: "rgba(229, 169, 60, 0.16)",
  },
  mechanism: {
    label: "Mechanism",
    symbol: "⚙",
    color: "#5E9E7E",
    soft: "rgba(94, 158, 126, 0.16)",
  },
  outcome: {
    label: "Outcome",
    symbol: "✦",
    color: "#8E96A4",
    soft: "rgba(142, 150, 164, 0.16)",
  },
  example: {
    label: "Context",
    symbol: "◆",
    color: "#C98D3B",
    soft: "rgba(201, 141, 59, 0.16)",
  },
};

function findQuoteForNode(node: ConceptNode, content: string): string {
  const sentences = splitIntoSentences(content);
  const words = node.label
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => w.length >= 4);

  const exact = sentences.find((s) =>
    s.toLowerCase().includes(node.label.toLowerCase())
  );
  if (exact) return exact;

  const partial = sentences.find((s) =>
    words.some((w) => s.toLowerCase().includes(w))
  );
  return partial ?? node.summary;
}

/**
 * Obsidian-style force-directed interactive Concept Map on Retina HTML5 Canvas.
 * Supports spring physics, drag-and-drop nodes, hover neighbor isolation,
 * wheel zoom, panning, ELI12 explanations, source quotes, and TTS readout.
 */
export function ConceptMap({ document, onUpdateConceptMap }: ConceptMapProps) {
  const graph = document.conceptMap;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () => graph.nodes[0]?.id ?? ""
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [regenerating, setRegenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [eli12Cache, setEli12Cache] = useState<Record<string, string>>({});
  const [speakingConcept, setSpeakingConcept] = useState(false);

  // Mutable physics & camera refs for 60fps requestAnimationFrame loop
  const simNodesRef = useRef<SimNode[]>([]);
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const dragStateRef = useRef<{
    type: "node" | "pan";
    nodeId?: string;
    lastScreenX: number;
    lastScreenY: number;
  } | null>(null);
  const selectedIdRef = useRef(selectedNodeId);
  const hoveredIdRef = useRef<string | null>(hoveredNodeId);

  useEffect(() => {
    selectedIdRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    hoveredIdRef.current = hoveredNodeId;
  }, [hoveredNodeId]);

  // Initialize simulation positions centered around (0, 0)
  useEffect(() => {
    const cx = 450;
    const cy = 270;
    simNodesRef.current = graph.nodes.map((node, idx) => ({
      ...node,
      x: (node.x - cx) * 0.9,
      y: (node.y - cy) * 0.9,
      vx: 0,
      vy: 0,
      radius: node.category === "core" ? 15 : 11,
      phase: idx * 1.15,
    }));
    cameraRef.current = { x: 0, y: 0, zoom: 1 };
  }, [graph]);

  const nodeById = useMemo(() => {
    const map = new Map<string, ConceptNode>();
    for (const node of graph.nodes) map.set(node.id, node);
    return map;
  }, [graph.nodes]);

  const activeNode = nodeById.get(selectedNodeId) ?? graph.nodes[0] ?? null;

  const connectedEdges = useMemo(() => {
    if (!activeNode) return [];
    return graph.edges.filter(
      (e) => e.source === activeNode.id || e.target === activeNode.id
    );
  }, [graph.edges, activeNode]);

  // Fetch ELI12 explanation for the currently selected node if not cached
  useEffect(() => {
    if (!activeNode) return;
    if (eli12Cache[activeNode.id]) return;

    let cancelled = false;

    requestAiAssist(
      {
        action: "eli12",
        selection: activeNode.label,
        context: `${activeNode.summary} ${document.content}`,
      },
      document
    ).then((res) => {
      if (cancelled) return;
      const explanation = res.explanation || activeNode.summary;
      setEli12Cache((prev) => ({ ...prev, [activeNode.id]: explanation }));
    });

    return () => {
      cancelled = true;
    };
  }, [activeNode, document, eli12Cache]);

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    return {
      x: (clientX - rect.left - rect.width / 2 - cam.x) / cam.zoom,
      y: (clientY - rect.top - rect.height / 2 - cam.y) / cam.zoom,
    };
  }, []);

  const findNodeAt = useCallback((worldX: number, worldY: number) => {
    const nodes = simNodesRef.current;
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const n = nodes[i];
      const dx = worldX - n.x;
      const dy = worldY - n.y;
      if (dx * dx + dy * dy <= (n.radius + 10) * (n.radius + 10)) {
        return n;
      }
    }
    return null;
  }, []);

  // Force-directed simulation & Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let animationId = 0;
    let time = 0;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const updateCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = container.clientWidth;
      const height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(container);

    const stepPhysics = () => {
      const nodes = simNodesRef.current;
      const edges = graph.edges;
      const drag = dragStateRef.current;
      const draggedId = drag?.type === "node" ? drag.nodeId : null;

      // 1. Repulsion between all nodes
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x || 0.5;
          const dy = b.y - a.y || 0.5;
          const distSq = Math.max(400, dx * dx + dy * dy);
          const dist = Math.sqrt(distSq);
          const force = 5200 / distSq;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (a.id !== draggedId) {
            a.vx -= fx;
            a.vy -= fy;
          }
          if (b.id !== draggedId) {
            b.vx += fx;
            b.vy += fy;
          }
        }
      }

      // 2. Spring attraction along edges
      const byId = new Map(nodes.map((n) => [n.id, n]));
      for (const edge of edges) {
        const src = byId.get(edge.source);
        const tgt = byId.get(edge.target);
        if (!src || !tgt) continue;

        const dx = tgt.x - src.x;
        const dy = tgt.y - src.y;
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const idealLen = 155;
        const springForce = (dist - idealLen) * 0.014;
        const fx = (dx / dist) * springForce;
        const fy = (dy / dist) * springForce;

        if (src.id !== draggedId) {
          src.vx += fx;
          src.vy += fy;
        }
        if (tgt.id !== draggedId) {
          tgt.vx -= fx;
          tgt.vy -= fy;
        }
      }

      // 3. Center gravity + organic breathing + damping
      for (const n of nodes) {
        if (n.id === draggedId) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx += -n.x * 0.0028;
        n.vy += -n.y * 0.0028;

        if (!prefersReducedMotion) {
          n.vx += Math.sin(time * 0.018 + n.phase) * 0.028;
          n.vy += Math.cos(time * 0.015 + n.phase) * 0.028;
        }

        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      }
    };

    const draw = () => {
      time += 1;
      stepPhysics();

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const styles = getComputedStyle(container);
      const inkColor = styles.getPropertyValue("--nr-ink").trim() || "#EDEDEF";
      const mutedColor =
        styles.getPropertyValue("--nr-muted").trim() || "#92969E";
      const cardColor =
        styles.getPropertyValue("--nr-card").trim() || "#1A1C20";
      const accentColor =
        styles.getPropertyValue("--nr-accent").trim() || "#E5A93C";
      const borderColor =
        styles.getPropertyValue("--nr-border-strong").trim() ||
        "rgba(255,255,255,0.14)";

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cam = cameraRef.current;
      ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
      ctx.scale(cam.zoom, cam.zoom);

      const nodes = simNodesRef.current;
      const simById = new Map(nodes.map((n) => [n.id, n]));
      const focusId = hoveredIdRef.current || selectedIdRef.current;

      // Determine direct neighbor set for Obsidian-style dimming
      const neighborIds = new Set<string>();
      if (focusId) {
        neighborIds.add(focusId);
        for (const edge of graph.edges) {
          if (edge.source === focusId) neighborIds.add(edge.target);
          if (edge.target === focusId) neighborIds.add(edge.source);
        }
      }

      // Draw edges
      for (const edge of graph.edges) {
        const src = simById.get(edge.source);
        const tgt = simById.get(edge.target);
        if (!src || !tgt) continue;

        const isConnected =
          !focusId || edge.source === focusId || edge.target === focusId;

        ctx.save();
        ctx.globalAlpha = isConnected ? 0.92 : 0.16;
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(tgt.x, tgt.y);
        ctx.strokeStyle = isConnected && focusId ? accentColor : borderColor;
        ctx.lineWidth = isConnected && focusId ? 2 : 1.25;
        ctx.stroke();

        // Directional arrowhead near target node boundary
        const angle = Math.atan2(tgt.y - src.y, tgt.x - src.x);
        const arrowDist = tgt.radius + 5;
        const ax = tgt.x - Math.cos(angle) * arrowDist;
        const ay = tgt.y - Math.sin(angle) * arrowDist;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(
          ax - Math.cos(angle - 0.4) * 7,
          ay - Math.sin(angle - 0.4) * 7
        );
        ctx.lineTo(
          ax - Math.cos(angle + 0.4) * 7,
          ay - Math.sin(angle + 0.4) * 7
        );
        ctx.closePath();
        ctx.fillStyle = isConnected && focusId ? accentColor : mutedColor;
        ctx.fill();

        // Edge relationship label when highlighted
        if (isConnected && focusId) {
          const mx = (src.x + tgt.x) / 2;
          const my = (src.y + tgt.y) / 2;
          ctx.font = "600 10.5px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const labelW = ctx.measureText(edge.label).width + 10;
          ctx.fillStyle = cardColor;
          ctx.beginPath();
          ctx.roundRect(mx - labelW / 2, my - 9, labelW, 18, 6);
          ctx.fill();
          ctx.fillStyle = accentColor;
          ctx.fillText(edge.label, mx, my);
        }
        ctx.restore();
      }

      // Draw nodes
      for (const node of nodes) {
        const meta = CATEGORY_META[node.category];
        const isSelected = node.id === selectedIdRef.current;
        const isHovered = node.id === hoveredIdRef.current;
        const isDimmed =
          Boolean(hoveredIdRef.current) && !neighborIds.has(node.id);

        ctx.save();
        ctx.globalAlpha = isDimmed ? 0.24 : 1;

        // Subtle outer halo on active/hovered node
        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 7, 0, Math.PI * 2);
          ctx.fillStyle =
            node.category === "core"
              ? "rgba(229, 169, 60, 0.2)"
              : "rgba(94, 158, 126, 0.2)";
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? accentColor : meta.color;
        ctx.fill();
        ctx.lineWidth = isSelected || isHovered ? 2.5 : 1.5;
        ctx.strokeStyle = cardColor;
        ctx.stroke();

        // Node label pill below circle
        ctx.font = isSelected || isHovered ? "700 12.5px sans-serif" : "600 11.5px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = inkColor;
        ctx.fillText(node.label, node.x, node.y + node.radius + 7);

        ctx.restore();
      }

      ctx.restore();
      animationId = requestAnimationFrame(draw);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.91;
      const nextZoom = Math.max(
        0.55,
        Math.min(2.1, cameraRef.current.zoom * factor)
      );
      cameraRef.current.zoom = nextZoom;
      setZoomDisplay(Math.round(nextZoom * 100));
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    animationId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [graph.edges]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    const hit = findNodeAt(world.x, world.y);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (hit) {
      setSelectedNodeId(hit.id);
      dragStateRef.current = {
        type: "node",
        nodeId: hit.id,
        lastScreenX: e.clientX,
        lastScreenY: e.clientY,
      };
    } else {
      dragStateRef.current = {
        type: "pan",
        lastScreenX: e.clientX,
        lastScreenY: e.clientY,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (drag) {
      if (drag.type === "node" && drag.nodeId) {
        const world = screenToWorld(e.clientX, e.clientY);
        const node = simNodesRef.current.find((n) => n.id === drag.nodeId);
        if (node) {
          node.x = world.x;
          node.y = world.y;
          node.vx = 0;
          node.vy = 0;
        }
      } else if (drag.type === "pan") {
        cameraRef.current.x += e.clientX - drag.lastScreenX;
        cameraRef.current.y += e.clientY - drag.lastScreenY;
      }
      drag.lastScreenX = e.clientX;
      drag.lastScreenY = e.clientY;
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = findNodeAt(world.x, world.y);
    setHoveredNodeId(hit ? hit.id : null);
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const adjustZoom = (delta: number) => {
    const nextZoom = Math.max(
      0.55,
      Math.min(2.1, cameraRef.current.zoom + delta)
    );
    cameraRef.current.zoom = nextZoom;
    setZoomDisplay(Math.round(nextZoom * 100));
  };

  const centerGraph = () => {
    cameraRef.current = { x: 0, y: 0, zoom: 1 };
    setZoomDisplay(100);
  };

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
      setZoomDisplay(100);
      setStatusMsg(
        res.mode === "ai"
          ? "Graph regenerated with AI."
          : "Refreshed with structural concept analyzer."
      );
    }
    setRegenerating(false);
  };

  const speakNodeConcept = async () => {
    if (!activeNode) return;
    const explanation = eli12Cache[activeNode.id] ?? activeNode.summary;
    const speechText = `${activeNode.label}. ${explanation}`;
    setSpeakingConcept(true);

    try {
      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: speechText }),
      });

      if (ttsRes.ok) {
        const blob = await ttsRes.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setSpeakingConcept(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          setSpeakingConcept(false);
        };
        await audio.play();
        return;
      }
    } catch {
      // Fallback to browser speechSynthesis
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(speechText);
      u.rate = 0.95;
      u.onend = () => setSpeakingConcept(false);
      u.onerror = () => setSpeakingConcept(false);
      window.speechSynthesis.speak(u);
    } else {
      setSpeakingConcept(false);
    }
  };

  const activeQuote = activeNode
    ? findQuoteForNode(activeNode, document.content)
    : "";

  return (
    <section
      aria-labelledby="concept-map-heading"
      className="space-y-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-4 sm:p-6 shadow-sm"
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--nr-border)] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Network
              className="h-4 w-4 text-[var(--nr-accent)]"
              aria-hidden="true"
            />
            <h2
              id="concept-map-heading"
              className="text-lg font-bold text-[var(--nr-ink)]"
            >
              {graph.title}
            </h2>
            <span className="rounded-full border border-[var(--nr-border)] bg-[var(--nr-surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--nr-muted)]">
              Force Graph
            </span>
          </div>
          <p className="text-xs text-[var(--nr-muted)]">
            Drag nodes to pull connected ideas · Hover to isolate neighbors ·
            Scroll to zoom
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Graph viewport controls"
            className="flex items-center gap-1 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-1"
          >
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => adjustZoom(-0.15)}
              className="rounded-lg p-1.5 text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-1.5 font-mono text-xs text-[var(--nr-muted)]">
              {zoomDisplay}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => adjustZoom(0.15)}
              className="rounded-lg p-1.5 text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Center graph"
              onClick={centerGraph}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--nr-ink)] hover:bg-[var(--nr-card)] cursor-pointer"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Center</span>
            </button>
          </div>

          <button
            type="button"
            disabled={regenerating}
            onClick={handleRegenerate}
            className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-accent)]/40 bg-[var(--nr-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-accent)] hover:bg-[var(--nr-accent)] hover:text-[var(--nr-accent-ink)] cursor-pointer transition-colors disabled:opacity-60"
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

      {/* Keyboard-accessible node strip & legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Select concept node"
          className="flex flex-wrap items-center gap-1.5"
        >
          {graph.nodes.map((node) => {
            const meta = CATEGORY_META[node.category];
            const selected = activeNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={selected}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onClick={() => setSelectedNodeId(node.id)}
                className={`inline-flex min-h-[1.85rem] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                  selected
                    ? "border-[var(--nr-accent)] bg-[var(--nr-accent)] text-[var(--nr-accent-ink)] font-semibold"
                    : "border-[var(--nr-border)] bg-[var(--nr-surface)] text-[var(--nr-ink)] hover:border-[var(--nr-accent)]"
                }`}
              >
                <span aria-hidden="true">{meta.symbol}</span>
                <span>{node.label}</span>
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <span
            role="status"
            className="text-xs font-medium text-[var(--nr-accent)]"
          >
            {statusMsg}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Physics Canvas */}
        <div
          ref={containerRef}
          className="relative h-[430px] sm:h-[490px] overflow-hidden rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] lg:col-span-2"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              dragStateRef.current = null;
              setHoveredNodeId(null);
            }}
            className={`h-full w-full touch-none ${
              hoveredNodeId ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
            }`}
          />
        </div>

        {/* Obsidian-style Node Inspector Card */}
        <aside
          aria-label="Concept node inspector"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--nr-border)] bg-[var(--nr-surface)] p-5"
        >
          {activeNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      borderColor: CATEGORY_META[activeNode.category].color,
                      backgroundColor: CATEGORY_META[activeNode.category].soft,
                    }}
                  >
                    {CATEGORY_META[activeNode.category].symbol}{" "}
                    {CATEGORY_META[activeNode.category].label}
                  </span>
                  <h3 className="text-xl font-bold text-[var(--nr-ink)]">
                    {activeNode.label}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => void speakNodeConcept()}
                  disabled={speakingConcept}
                  aria-label={`Listen to ${activeNode.label}`}
                  className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] px-3 py-1.5 text-xs font-semibold text-[var(--nr-ink)] hover:border-[var(--nr-accent)] cursor-pointer disabled:opacity-60"
                >
                  <Volume2
                    className="h-3.5 w-3.5 text-[var(--nr-accent)]"
                    aria-hidden="true"
                  />
                  {speakingConcept ? "Speaking..." : "Speak"}
                </button>
              </div>

              {/* Simple ELI12 explanation */}
              <div className="space-y-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)] p-3.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--nr-accent)]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Simple Explanation (ELI12)
                </div>
                {!eli12Cache[activeNode.id] ? (
                  <p className="flex items-center gap-2 text-xs text-[var(--nr-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Simplifying concept...
                  </p>
                ) : (
                  <p className="text-sm leading-relaxed text-[var(--nr-ink)]">
                    {eli12Cache[activeNode.id]}
                  </p>
                )}
              </div>

              {/* Quote from passage */}
              <div className="space-y-1.5 rounded-xl border border-[var(--nr-border)] bg-[var(--nr-card)]/60 p-3.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--nr-muted)]">
                  <Quote className="h-3 w-3" aria-hidden="true" />
                  In This Reading
                </div>
                <blockquote className="text-xs italic leading-relaxed text-[var(--nr-muted)]">
                  “{activeQuote}”
                </blockquote>
              </div>

              {/* Connected concepts */}
              <div className="space-y-2 border-t border-[var(--nr-border)] pt-3">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--nr-muted)]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Direct Links ({connectedEdges.length})
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {connectedEdges.map((edge) => {
                    const isOutgoing = edge.source === activeNode.id;
                    const peer = nodeById.get(
                      isOutgoing ? edge.target : edge.source
                    );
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
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--nr-muted)]">
              Select a node to inspect its definition, source quote, and links.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
