import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Building2, ChevronDown, GraduationCap, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type TimelineExperience = {
  id: string;
  title: string;
  company: string;
  period: string;
  description: string;
  technologies: string[];
  category?: "work" | "education";
  details?: string[];
};

const experiences: TimelineExperience[] = [
  {
    id: "senior-full-stack-developer",
    title: "Senior Full Stack Developer",
    company: "TechCorp Solutions",
    period: "2023 - Present",
    description:
      "Led the development of enterprise-scale web applications, mentored junior developers, and implemented best practices for code quality and performance optimization.",
    technologies: ["React", "Node.js", "TypeScript", "AWS", "MongoDB"],
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    company: "Digital Innovations Inc",
    period: "2021 - 2023",
    description:
      "Developed and maintained multiple client projects, implemented responsive designs, and integrated third-party APIs for enhanced functionality.",
    technologies: ["React", "Express.js", "PostgreSQL", "Docker", "Redis"],
  },
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    company: "WebTech Studios",
    period: "2018 - 2021",
    description:
      "Created responsive and interactive user interfaces, collaborated with designers, and optimized application performance.",
    technologies: ["React", "JavaScript", "SASS", "Webpack", "Jest"],
  },
];

export default function Timeline({
  ariaLabel,
  experiences: items = experiences,
  id,
  onToggle,
  onReveal,
  openId,
  scrollHint,
}: {
  ariaLabel?: string;
  experiences?: TimelineExperience[];
  id?: string;
  onToggle?: (id: string) => void;
  onReveal?: (id: string) => void;
  openId?: string | null;
  scrollHint?: string;
}) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [rail, setRail] = useState("");
  const revealedIds = useRef(new Set<string>());
  const onRevealRef = useRef(onReveal);
  const itemKey = items.map(item => item.id).join(",");
  const revealStops = useRef<{ id: string; progress: number }[]>([]);
  useEffect(() => { onRevealRef.current = onReveal; }, [onReveal]);
  const reducedMotion = useReducedMotion();
  const progress = useMotionValue(0);
  const walkthrough = useRef({ active: false, complete: false, distance: 0, pauseUntil: 0, key: itemKey });

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    let frame = 0;
    const measure = () => {
      // Reserve each entry's fully expanded height. Opening a card must not change
      // the row geometry, path length, or scroll-to-line ratio midway through reading.
      const reservedRows = Array.from(timeline.querySelectorAll<HTMLElement>(".background-entry"), entry => {
        const marker = entry.querySelector<HTMLElement>(".background-entry-marker")!;
        const card = entry.querySelector<HTMLElement>(".background-entry-card")!;
        const details = entry.querySelector<HTMLElement>(".background-details");
        const content = details?.querySelector<HTMLElement>("ul");
        const height = marker.offsetHeight + card.getBoundingClientRect().height
          + (content?.getBoundingClientRect().height ?? 0) - (details?.getBoundingClientRect().height ?? 0);
        return { entry, height: `${Math.ceil(height)}px` };
      });
      // Finish every read before changing row sizes, avoiding one layout flush
      // per entry while the timeline hydrates or resizes.
      reservedRows.forEach(({ entry, height }) => {
        if (entry.style.minHeight !== height) entry.style.minHeight = height;
      });
      const origin = timeline.getBoundingClientRect();
      const nodes = Array.from(timeline.querySelectorAll<HTMLElement>(".background-entry-node"), node => {
        const box = node.getBoundingClientRect();
        return { id: node.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!, x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top };
      });
      let path = nodes.length ? `M ${nodes[0].x} ${nodes[0].y}` : "";
      const distances = [0];
      const ruler = document.createElementNS("http://www.w3.org/2000/svg", "path");
      nodes.forEach((node, index) => {
        if (!index) return;
        const previous = nodes[index - 1];
        if (Math.abs(previous.y - node.y) < 1 || (Math.abs(previous.x - node.x) < 1 && origin.width < 576)) {
          path += ` L ${node.x} ${node.y}`;
        } else {
          // A shared outside lane keeps the turn clear of every card, even when details grow.
          const right = previous.x > origin.width / 2;
          const lane = right ? origin.width - 2 : 2;
          const direction = right ? 1 : -1;
          const radius = Math.min(48, (node.y - previous.y) / 2, Math.abs(lane - previous.x) / 2);
          path += ` H ${lane - direction * radius} Q ${lane} ${previous.y} ${lane} ${previous.y + radius}`;
          path += ` V ${node.y - radius} Q ${lane} ${node.y} ${lane - direction * radius} ${node.y} H ${node.x}`;
        }
        ruler.setAttribute("d", path);
        distances.push(ruler.getTotalLength());
      });
      const length = distances.at(-1) || 1;
      revealStops.current = nodes.map((node, index) => ({ id: node.id, progress: distances[index] / length }));
      setRail(path);
    };
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    // Measuring descendants defeats content-visibility's off-screen savings.
    // Prepare the rail before it reaches the viewport, then track real resizes.
    const nearby = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearby.disconnect();
      observer.observe(timeline);
      timeline.querySelectorAll(".background-entry").forEach(entry => observer.observe(entry));
      measure();
    }, { rootMargin: "200px" });
    nearby.observe(timeline);
    return () => { nearby.disconnect(); observer.disconnect(); cancelAnimationFrame(frame); };
  }, [items]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    const state = walkthrough.current;
    const path = timeline.querySelector<SVGPathElement>("[data-timeline-rail]")!;
    let touchY = 0;
    const skip = () => {
      state.active = false;
      state.pauseUntil = 0;
      state.complete = true;
      timeline.querySelectorAll<HTMLElement>(".background-entry").forEach(entry => {
        revealedIds.current.add(entry.dataset.entryId!);
        entry.querySelector<HTMLElement>(".background-entry-card")!.dataset.revealed = "true";
      });
      progress.set(1);
    };
    if (reducedMotion || state.complete || state.key !== itemKey) { skip(); return; }
    const advance = (delta: number, maxStep = Infinity) => {
      if (!rail || state.complete || !delta) return false;
      if (state.pauseUntil) {
        if (performance.now() < state.pauseUntil) return true;
        state.complete = true;
        state.active = false;
        return false;
      }
      const length = path.getTotalLength();
      if (!length) return false;
      const origin = timeline.getBoundingClientRect();
      const first = path.getPointAtLength(0);
      const target = innerHeight * 0.4;
      const gap = origin.top + first.y - target;
      if (!state.active) {
        if (delta <= 0 || gap > delta || origin.top + first.y < 0) return false;
        state.active = true;
        // The entry event only aligns the viewport. Its leftover page-scroll
        // momentum must not give the first horizontal row a head start.
        window.scrollTo({ top: window.scrollY + gap, behavior: "instant" });
        progress.set(0.000001);
        return true;
      }
      delta = Math.sign(delta) * Math.min(Math.abs(delta), maxStep);
      state.distance = Math.max(0, Math.min(length, state.distance + delta));
      const point = path.getPointAtLength(state.distance);
      // Horizontal path sections keep this position fixed; turns move the page vertically.
      window.scrollTo({ top: window.scrollY + origin.top + point.y - target, behavior: "instant" });
      progress.set(Math.max(0.000001, state.distance / length));
      if (state.distance >= length) state.pauseUntil = performance.now() + 650;
      if (state.distance === 0 && delta < 0) state.active = false;
      return true;
    };
    const ignored = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest('dialog, textarea, input, select, [role="menu"], [role="listbox"]'));
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented || ignored(event.target)) return;
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      // Apply the same limit to every row, including large mouse-wheel momentum events.
      if (advance(pixels, 80)) event.preventDefault();
    };
    const start = (event: TouchEvent) => { touchY = event.touches[0]?.clientY ?? 0; };
    const move = (event: TouchEvent) => {
      if (event.touches.length !== 1 || ignored(event.target)) return;
      const current = event.touches[0].clientY;
      const delta = touchY - current;
      touchY = current;
      if (advance(delta)) event.preventDefault();
    };
    const keyboard = (event: KeyboardEvent) => {
      if (ignored(event.target)) return;
      if (["Tab", "Escape", "Home", "End"].includes(event.key)) skip();
      else if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)) {
        const delta = event.key === "ArrowUp" || event.key === "PageUp" || event.shiftKey ? -80 : 80;
        if (advance(delta)) event.preventDefault();
      }
    };
    const leave = (event: MouseEvent) => { if (state.active && event.target instanceof Node && !timeline.contains(event.target)) skip(); };
    const resize = () => { if (state.active) skip(); };
    window.addEventListener("click", leave);
    window.addEventListener("resize", resize);
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("keydown", keyboard);
    return () => {
      window.removeEventListener("click", leave);
      window.removeEventListener("resize", resize);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("keydown", keyboard);
    };
  }, [rail, itemKey, reducedMotion, progress]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline || reducedMotion || !rail) return;
    let frame = 0;
    let nearViewport = false;
    const update = () => {
      frame = 0;
      if (!nearViewport) return;
      const state = walkthrough.current;
      if (state.pauseUntil && performance.now() >= state.pauseUntil) {
        state.complete = true;
        state.active = false;
      }
      if (!state.complete) return;
      const nodes = timeline.querySelectorAll<HTMLElement>(".background-entry-node");
      if (!nodes.length) return;
      const first = nodes[0].getBoundingClientRect();
      const last = nodes[nodes.length - 1].getBoundingClientRect();
      const verticalSpan = last.top - first.top;
      const range = verticalSpan || timeline.offsetHeight;
      const start = first.top + first.height / 2 - (verticalSpan === 0 ? range : 0);
      progress.set(Math.max(0, Math.min(1, (innerHeight * 0.4 - start) / range)));
    };
    const scroll = () => {
      if (!nearViewport) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          nearViewport = Boolean(entry?.isIntersecting);
          if (nearViewport) scroll();
        }, { rootMargin: '250px 0px' })
      : null;
    observer?.observe(timeline);
    if (!observer) nearViewport = true;
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
    };
  }, [rail, reducedMotion, progress]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    const cards = Array.from(timeline.querySelectorAll<HTMLElement>(".background-entry-card"));

    cards.forEach(card => {
      const id = card.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!;
      if (reducedMotion || revealedIds.current.has(id)) {
        if (card.dataset.revealed !== "true") card.dataset.revealed = "true";
        revealedIds.current.add(id);
      }
    });
    if (reducedMotion) return;

    const cardsById = new Map(cards.map(card => [card.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!, card]));
    const reveal = (value: number) => {
      // The first dot is at path length zero, but must still wait for scrolling into the timeline.
      if (progress.get() <= 0) return;
      revealStops.current.forEach(stop => {
        if (value < stop.progress || revealedIds.current.has(stop.id)) return;
        const card = cardsById.get(stop.id);
        if (!card) return;
        revealedIds.current.add(stop.id);
        card.dataset.revealed = "true";
        onRevealRef.current?.(stop.id);
      });
    };
    // Drawing and reveals share the exact scroll value, without time-based lag.
    const unsubscribe = progress.on("change", reveal);
    reveal(progress.get());
    return unsubscribe;
  }, [itemKey, rail, reducedMotion, progress]);

  return (
    <div className="background-timeline" id={id} ref={timelineRef}>
      <noscript><style>{".background-entry-card { pointer-events: auto !important; opacity: 1 !important; transform: none !important; }"}</style></noscript>
      {scrollHint && items.length > 1 && <p className="background-scroll-hint">
        <span aria-hidden="true" className="background-scroll-track"><span /></span>
        {scrollHint}<ChevronDown aria-hidden="true" size={14} />
      </p>}
      <svg aria-hidden="true" className="background-timeline-rail" width="100%" height="100%" focusable="false">
        <path d={rail} data-timeline-rail />
        <motion.path className="background-timeline-progress" d={rail} style={{ pathLength: reducedMotion ? 1 : progress }} />
      </svg>
      <ol aria-label={ariaLabel} aria-live="polite" className="background-timeline-list">
          {items.map(({ category, company, description, details, id: itemId, period, technologies, title }) => {
          const Icon = category === "education" ? GraduationCap : Building2;
          const isOpen = openId === itemId;
          const hasDetails = Boolean(details?.length && onToggle);
          const content = <>
            <div className="flex items-center gap-2.5">
              <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
              <span className="background-organization font-medium text-base">{company}</span>
            </div>
            <div>
              <div className="flex items-start justify-between gap-4">
                <h3 className="background-entry-title font-medium text-xl tracking-[-0.01em]">{title}</h3>
                {hasDetails && <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
                  <Plus className={`h-4 w-4 transition-transform ${isOpen ? "rotate-45" : ""}`} />
                </span>}
              </div>
            </div>
            <p className="background-entry-summary text-pretty text-muted-foreground text-sm sm:text-base">{description}</p>
          </>;

          return (
            <li
              className="background-entry"
              data-category={category}
              data-entry-id={itemId}
              data-expanded={isOpen}
              key={itemId}
            >
              <div className="background-entry-marker">
                <p className="background-period" id={`background-period-${itemId}`}>{period}</p>
                <span aria-hidden="true" className="background-entry-node" />
              </div>
              <div data-mascot-anchor="experience-card" className="background-entry-card space-y-3" onFocusCapture={event => {
                revealedIds.current.add(itemId);
                if (event.currentTarget.dataset.revealed !== "true") event.currentTarget.dataset.revealed = "true";
              }}>
                {hasDetails ? (
                  <button
                    aria-controls={`background-description-${itemId}`}
                    aria-expanded={isOpen}
                    aria-describedby={`background-period-${itemId}`}
                    className="background-disclosure block min-h-11 w-full cursor-pointer space-y-3 rounded-lg bg-transparent p-0 text-left text-inherit outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                    id={`background-trigger-${itemId}`}
                    onClick={() => onToggle?.(itemId)}
                    type="button"
                  >
                    {content}
                  </button>
                ) : content}

                {hasDetails && (
                  <div
                    aria-hidden={!isOpen}
                    aria-labelledby={`background-trigger-${itemId}`}
                    className="background-details grid transition-[grid-template-rows,opacity] duration-300"
                    data-open={isOpen}
                    id={`background-description-${itemId}`}
                    inert={!isOpen}
                    role="region"
                    style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <ul className="space-y-2 border-t border-dashed border-border pt-3 text-sm text-foreground">
                        {details?.map((detail) => <li className="flex gap-3" key={detail}><span aria-hidden="true" className="text-primary">—</span><span>{detail}</span></li>)}
                      </ul>
                    </div>
                  </div>
                )}

                <ul className="flex flex-wrap gap-2">
                  {technologies.map((tech) => <li className="background-skill" key={tech}><Badge className="rounded-full" variant="secondary">{tech}</Badge></li>)}
                </ul>
              </div>
            </li>
          );
          })}
      </ol>
    </div>
  );
}
