"use client";

import { useEffect } from "react";
import { LibraryBig, Sparkles } from "lucide-react";

import ConversationResourceCard from "./ConversationResourceCard";
import ResourceFilters from "./ResourceFilters";
import type { ConversationResourceStore } from "./useConversationResources";

export default function ResourcePanel({ store }: { store: ConversationResourceStore }) {
  const { markRead, unreadCount } = store;

  useEffect(() => {
    if (unreadCount === 0 || typeof window === "undefined") return;
    if (window.matchMedia("(min-width: 1024px)").matches) markRead();
  }, [markRead, unreadCount]);

  if (store.totalCount === 0) return null;

  return (
    <aside
      aria-label="Conversation resources"
      className="sticky top-[4.75rem] hidden max-h-[calc(100dvh-6rem)] min-h-[24rem] w-[22rem] shrink-0 flex-col overflow-hidden rounded-[1.75rem] border border-line bg-card/95 shadow-[0_24px_70px_rgba(2,6,23,0.08)] backdrop-blur lg:flex"
    >
      <div className="border-b border-line bg-[radial-gradient(circle_at_top_right,rgb(var(--primary)/0.12),transparent_52%)] px-4 pb-3.5 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <LibraryBig className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-heading">Conversation resources</h2>
              <p className="text-[11px] text-text/55">{store.totalCount} saved from this chat</p>
            </div>
          </div>
          <span className="rounded-full border border-primary/20 bg-primary/8 px-2 py-1 text-[10px] font-bold text-primary">
            Live
          </span>
        </div>

        <div className="mt-3.5">
          <ResourceFilters
            filters={store.filters}
            selectedFilter={store.selectedFilter}
            onSelect={store.selectFilter}
          />
        </div>

        <div className="h-5 pt-1" aria-live="polite" aria-atomic="true">
          {store.announcementVersion > 0 ? (
            <p
              key={store.announcementVersion}
              className="flex animate-[fade-in_180ms_ease-out] items-center gap-1.5 text-[11px] font-semibold text-primary"
            >
              <Sparkles className="h-3 w-3" aria-hidden />
              {store.announcement}
            </p>
          ) : null}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3.5">
        {store.filteredResources.length > 0 ? (
          store.filteredResources.map((resource) => (
            <ConversationResourceCard key={resource.key} resource={resource} />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-text/55">
            No resources match this filter.
          </div>
        )}
      </div>
    </aside>
  );
}
