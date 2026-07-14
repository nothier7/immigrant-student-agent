import { BadgeCheck, CalendarDays, ExternalLink, ShieldCheck } from "lucide-react";

import type { ConversationResource } from "./conversation-resources";

function hostFromUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default function ConversationResourceCard({ resource }: { resource: ConversationResource }) {
  const source = resource.authority || hostFromUrl(resource.url) || "Official resource";
  const deadline = formatDate(resource.deadline);
  const verifiedAt = formatDate(resource.verifiedAt);

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
            <span>{resource.categoryLabel}</span>
            <span aria-hidden className="h-1 w-1 rounded-full bg-primary/35" />
            <span className="truncate text-text/55">{source}</span>
          </div>
          <h3 className="mt-2 text-[15px] font-bold leading-snug tracking-[-0.01em] text-heading">
            {resource.name}
          </h3>
        </div>
        {resource.url ? (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-bg text-text/60 transition group-hover:border-primary/40 group-hover:text-primary">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </span>
        ) : (
          <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-text/35" aria-hidden />
        )}
      </div>

      {resource.why ? (
        <p className="mt-2.5 line-clamp-3 text-[13px] leading-relaxed text-text/72">{resource.why}</p>
      ) : null}

      {resource.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Resource tags">
          {resource.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line bg-bg/70 px-2 py-0.5 text-[10px] font-medium text-text/62"
            >
              {tag.replace(/-/g, " ")}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/70 pt-2.5 text-[11px] text-text/55">
        {deadline ? (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            Deadline {deadline}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <BadgeCheck className={`h-3.5 w-3.5 ${resource.verified ? "text-primary" : "text-text/35"}`} aria-hidden />
          {resource.verified ? `Verified${verifiedAt ? ` ${verifiedAt}` : ""}` : "Link check pending"}
        </span>
      </div>
    </>
  );

  const className =
    "group block rounded-2xl border border-line bg-card p-4 shadow-[0_10px_28px_rgba(2,6,23,0.045)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ringBrand";

  return resource.url ? (
    <a href={resource.url} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <article className={className}>{content}</article>
  );
}
