import { useCallback, useEffect, useId, useRef, useState } from "react";
import NavigatedViewer from "bpmn-js/lib/NavigatedViewer";
import { Crosshair, Maximize2, Minimize2, Minus, Plus, Scan } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Loaded with React.lazy behind <ClientOnly>: bpmn-js touches the DOM at import time.

type Point = { x: number; y: number };
type ShapeLike = { id: string };
type CanvasLike = {
  zoom(level?: number | "fit-viewport", center?: Point | "auto"): number;
  scroll(delta: { dx: number; dy: number }): void;
  resized(): void;
  addMarker(id: string, marker: string): void;
  removeMarker(id: string, marker: string): void;
  scrollToElement(element: ShapeLike, padding?: number): void;
  findRoot(element: ShapeLike): ShapeLike | undefined;
  getRootElement(): ShapeLike;
  setRootElement(element: ShapeLike): void;
};
type RegistryLike = { get(id: string): ShapeLike | undefined };
type EventBusLike = {
  on(event: string, cb: (e: { viewbox?: { scale: number } }) => void): void;
};

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 4;
const clamp = (v: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v));

type Props = {
  xml: string;
  title: string;
  highlightLaneIds: string[];
};

export default function BpmnViewer({ xml, title, highlightLaneIds }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<NavigatedViewer | null>(null);
  const highlightedRef = useRef<string[]>([]);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const pinchRef = useRef<{ dist: number } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [zoomPct, setZoomPct] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const hintId = useId();
  const highlightKey = highlightLaneIds.join("|");

  const canvas = useCallback((): CanvasLike | null => {
    const viewer = viewerRef.current;
    return viewer ? (viewer.get("canvas") as CanvasLike) : null;
  }, []);

  const fit = useCallback(() => {
    const c = canvas();
    if (!c) return;
    c.resized();
    c.zoom("fit-viewport", "auto");
  }, [canvas]);

  const zoomBy = useCallback(
    (factor: number) => {
      const c = canvas();
      const el = containerRef.current;
      if (!c || !el) return;
      const next = clamp(c.zoom() * factor);
      c.zoom(next, { x: el.clientWidth / 2, y: el.clientHeight / 2 });
    },
    [canvas],
  );

  // Create the viewer and import the model file.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    setStatus("loading");
    const viewer = new NavigatedViewer({ container, zoomScroll: { enabled: false } });
    viewerRef.current = viewer;
    (viewer.get("eventBus") as EventBusLike).on("canvas.viewbox.changed", (e) => {
      if (e.viewbox) setZoomPct(Math.round(e.viewbox.scale * 100));
    });
    viewer
      .importXML(xml)
      .then(() => {
        if (cancelled) return;
        (viewer.get("canvas") as CanvasLike).zoom("fit-viewport", "auto");
        highlightedRef.current = [];
        setStatus("ready");
      })
      .catch((err: unknown) => {
        // A viewer destroyed mid-import (fast remount) rejects harmlessly.
        if (cancelled) return;
        console.error(err);
        setStatus("error");
      });
    return () => {
      cancelled = true;
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [xml]);

  // Apply lane highlight markers.
  useEffect(() => {
    if (status !== "ready") return;
    const viewer = viewerRef.current;
    const c = canvas();
    if (!viewer || !c) return;
    const registry = viewer.get("elementRegistry") as RegistryLike;
    for (const id of highlightedRef.current) {
      if (registry.get(id)) c.removeMarker(id, "lane-highlight");
    }
    const ids = highlightKey ? highlightKey.split("|") : [];
    const applied: string[] = [];
    for (const id of ids) {
      const el = registry.get(id);
      if (!el) continue;
      c.addMarker(id, "lane-highlight");
      applied.push(id);
    }
    highlightedRef.current = applied;
    const first = applied[0] ? registry.get(applied[0]) : undefined;
    if (first) {
      const root = c.findRoot(first);
      if (root && root !== c.getRootElement()) c.setRootElement(root);
    }
    c.zoom("fit-viewport", "auto");
  }, [status, highlightKey, canvas]);

  const zoomToLane = useCallback(() => {
    const viewer = viewerRef.current;
    const c = canvas();
    const firstId = highlightedRef.current[0];
    if (!viewer || !c || !firstId) return;
    const el = (viewer.get("elementRegistry") as RegistryLike).get(firstId);
    if (!el) return;
    c.zoom(0.75);
    c.scrollToElement(el, 24);
  }, [canvas]);

  // Ctrl/⌘ + wheel (and trackpad pinch) zooms around the cursor; plain wheel scrolls the page.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const c = canvas();
      if (!c) return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const rect = el.getBoundingClientRect();
      const next = clamp(c.zoom() * Math.exp(-dy * 0.0025));
      c.zoom(next, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [canvas]);

  // Expanded view: lock page scroll, Esc to exit, refit to the new size.
  useEffect(() => {
    if (status === "ready") fit();
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    exitButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  // Touch pan and pinch, only in the expanded view so the page still scrolls normally.
  const onPointerDown = (e: React.PointerEvent) => {
    if (!expanded || e.pointerType !== "touch") return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const pointers = pointersRef.current;
    const prev = pointers.get(e.pointerId);
    const c = canvas();
    const el = containerRef.current;
    if (!prev || !c || !el) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(pointers.values());
    if (pts.length === 1) {
      c.scroll({ dx: e.clientX - prev.x, dy: e.clientY - prev.y });
    } else if (pts.length >= 2 && pts[0] && pts[1]) {
      const [a, b] = [pts[0], pts[1]];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = el.getBoundingClientRect();
      if (pinchRef.current && pinchRef.current.dist > 0) {
        const next = clamp(c.zoom() * (dist / pinchRef.current.dist));
        c.zoom(next, { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top });
      }
      pinchRef.current = { dist };
    }
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const c = canvas();
    if (!c) return;
    const step = 60;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      c.scroll({ dx: move[0], dy: move[1] });
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(1.25);
    } else if (e.key === "-") {
      e.preventDefault();
      zoomBy(0.8);
    } else if (e.key === "0") {
      e.preventDefault();
      fit();
    }
  };

  const hasHighlight = highlightLaneIds.length > 0;

  return (
    <div
      className={cn(
        "isolate flex flex-col overflow-hidden bg-card",
        expanded
          ? "fixed inset-0 z-50 p-2 sm:p-4"
          : "relative h-[380px] rounded-md border sm:h-[460px] xl:h-[560px]",
      )}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded ? true : undefined}
      aria-label={expanded ? `${title}, full screen` : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-2 py-1.5">
        <div className="flex items-center gap-1" role="group" aria-label={`${title} zoom controls`}>
          <Button size="icon" variant="ghost" onClick={() => zoomBy(0.8)} aria-label="Zoom out">
            <Minus />
          </Button>
          <span
            className="w-12 text-center font-mono text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
            aria-label={zoomPct === null ? "Zoom level loading" : `Zoom ${zoomPct}%`}
          >
            {zoomPct === null ? "–" : `${zoomPct}%`}
          </span>
          <Button size="icon" variant="ghost" onClick={() => zoomBy(1.25)} aria-label="Zoom in">
            <Plus />
          </Button>
          <Button size="sm" variant="ghost" onClick={fit} aria-label="Fit diagram to view">
            <Scan />
            <span className="hidden sm:inline">Fit</span>
          </Button>
          {hasHighlight && (
            <Button
              size="sm"
              variant="ghost"
              onClick={zoomToLane}
              aria-label="Zoom to highlighted lane"
            >
              <Crosshair />
              <span className="hidden sm:inline">Lane</span>
            </Button>
          )}
        </div>
        {expanded ? (
          <Button
            ref={exitButtonRef}
            size="sm"
            variant="outline"
            onClick={() => setExpanded(false)}
          >
            <Minimize2 />
            Exit full screen
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setExpanded(true)}
            aria-label={`Open ${title} full screen`}
          >
            <Maximize2 />
            <span className="hidden sm:inline">Full screen</span>
          </Button>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        <div
          ref={containerRef}
          className={cn(
            "bpmn-canvas absolute inset-0 outline-hidden focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
            expanded && "touch-none",
          )}
          tabIndex={0}
          role="application"
          aria-roledescription="BPMN diagram"
          aria-label={title}
          aria-describedby={hintId}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        />
        {status !== "ready" && (
          <div className="absolute inset-0 flex items-center justify-center bg-card/80 text-sm text-muted-foreground">
            {status === "loading" ? "Rendering diagram…" : "This diagram could not be rendered."}
          </div>
        )}
      </div>
      <p id={hintId} className="border-t bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
        Drag to pan · Ctrl/⌘ + scroll to zoom
        <span className="hidden sm:inline"> · Arrow keys pan, + / − zoom, 0 fits</span>
        <span className="sr-only sm:hidden">. Arrow keys pan, plus and minus zoom, 0 fits.</span>
        {!expanded && <span className="sm:hidden"> · Full screen for touch pan and pinch</span>}
      </p>
    </div>
  );
}
