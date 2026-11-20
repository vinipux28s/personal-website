import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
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
  useEffect(() => { onRevealRef.current = onReveal; }, [onReveal]);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ["start 35%", "end 70%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    let frame = 0;
    const measure = () => {
      const origin = timeline.getBoundingClientRect();
      const nodes = Array.from(timeline.querySelectorAll<HTMLElement>(".background-entry-node"), node => {
        const box = node.getBoundingClientRect();
        return { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top };
      });
      let path = nodes.length ? `M ${nodes[0].x} ${nodes[0].y}` : "";
      nodes.forEach((node, index) => {
        if (!index) return;
        const previous = nodes[index - 1];
        if (Math.abs(previous.y - node.y) < 1 || (Math.abs(previous.x - node.x) < 1 && origin.width < 576)) {
          path += ` L ${node.x} ${node.y}`;
          return;
        }
        // A shared outside lane keeps the turn clear of every card, even when details grow.
        const right = previous.x > origin.width / 2;
        const lane = right ? origin.width - 2 : 2;
        const direction = right ? 1 : -1;
        const radius = Math.min(48, (node.y - previous.y) / 2, Math.abs(lane - previous.x) / 2);
        path += ` H ${lane - direction * radius} Q ${lane} ${previous.y} ${lane} ${previous.y + radius}`;
        path += ` V ${node.y - radius} Q ${lane} ${node.y} ${lane - direction * radius} ${node.y} H ${node.x}`;
      });
      setRail(path);
    };
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(timeline);
    timeline.querySelectorAll(".background-entry").forEach(entry => observer.observe(entry));
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [items]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    const cards = Array.from(timeline.querySelectorAll<HTMLElement>(".background-entry-card"));
    const timers: ReturnType<typeof setTimeout>[] = [];
    let nextRevealAt = 0;
    cards.forEach(card => {
      const id = card.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!;
      if (reducedMotion || revealedIds.current.has(id)) {
        card.dataset.revealed = "true";
        revealedIds.current.add(id);
      }
    });
    if (reducedMotion) return;

    const visibility = new IntersectionObserver(entries => {
      const ready = entries.filter(entry => entry.isIntersecting
        && entry.intersectionRect.height >= Math.min(entry.boundingClientRect.height * 0.9, (entry.rootBounds?.height ?? innerHeight) * 0.75));
      // Observer callbacks are not guaranteed to arrive in chronological DOM order.
      ready.sort((a, b) => cards.indexOf(a.target as HTMLElement) - cards.indexOf(b.target as HTMLElement));
      ready.forEach(entry => {
        const card = entry.target as HTMLElement;
        visibility.unobserve(card);
        const id = card.closest<HTMLElement>("[data-entry-id]")!.dataset.entryId!;
        if (revealedIds.current.has(id)) return;
        const delay = Math.max(0, nextRevealAt - performance.now());
        nextRevealAt = performance.now() + delay + 180;
        timers.push(setTimeout(() => {
          if (revealedIds.current.has(id)) return;
          revealedIds.current.add(id);
          card.dataset.revealed = "true";
          onRevealRef.current?.(id);
        }, delay));
      });
    }, { rootMargin: "-96px 0px -64px 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1] });
    cards.forEach(card => {
      if (card.dataset.revealed !== "true") visibility.observe(card);
    });
    return () => { visibility.disconnect(); timers.forEach(clearTimeout); };
  }, [itemKey, reducedMotion]);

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
              <div className="background-entry-card space-y-3" onFocusCapture={event => {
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
