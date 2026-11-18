import { Building2, Calendar, GraduationCap, Plus } from "lucide-react";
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
  openId,
}: {
  ariaLabel?: string;
  experiences?: TimelineExperience[];
  id?: string;
  onToggle?: (id: string) => void;
  openId?: string | null;
}) {
  return (
    <div className="background-timeline mx-auto max-w-(--breakpoint-sm)" id={id}>
      <div className="relative ml-3">
        <div aria-hidden="true" className="absolute top-4 bottom-0 left-0 border-l-2 border-border" data-timeline-rail />
        <ol aria-label={ariaLabel} aria-live="polite" className="list-none p-0">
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
              <div className="background-period mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar aria-hidden="true" className="h-4 w-4" />
                <span>{period}</span>
              </div>
            </div>
            <p className="background-entry-summary text-pretty text-muted-foreground text-sm sm:text-base">{description}</p>
          </>;

          return (
            <li
              className="background-entry relative pb-12 pl-8 last:pb-0"
              data-category={category}
              data-entry-id={itemId}
              data-expanded={isOpen}
              key={itemId}
            >
              <div aria-hidden="true" className="absolute top-3 left-px h-3 w-3 -translate-x-1/2 rounded-full border-2 border-primary bg-background ring-8 ring-background" />
              <div className="space-y-3">
                {hasDetails ? (
                  <button
                    aria-controls={`background-description-${itemId}`}
                    aria-expanded={isOpen}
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
    </div>
  );
}
