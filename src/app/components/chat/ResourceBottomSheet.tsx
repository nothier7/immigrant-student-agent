"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronUp, LibraryBig, X } from "lucide-react";

import ConversationResourceCard from "./ConversationResourceCard";
import ResourceFilters from "./ResourceFilters";
import type { ConversationResourceStore } from "./useConversationResources";

export default function ResourceBottomSheet({ store }: { store: ConversationResourceStore }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const dialogId = useId();
  const { markRead } = store;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      markRead();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [markRead, open]);

  if (store.totalCount === 0) return null;

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/25 bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-[0_14px_34px_rgb(var(--primary)/0.3)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ringBrand focus-visible:ring-offset-2 motion-reduce:transform-none"
      >
        <LibraryBig className="h-4 w-4" aria-hidden />
        Resources · {store.totalCount}
        {store.unreadCount > 0 ? (
          <span className="flex min-w-5 items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-[10px] text-primary">
            +{store.unreadCount}
          </span>
        ) : (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden />
        )}
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={titleId}
        onCancel={() => setOpen(false)}
        onClose={() => {
          setOpen(false);
          window.requestAnimationFrame(() => triggerRef.current?.focus());
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 ml-0 h-[min(78dvh,44rem)] w-full max-w-none flex-col overflow-hidden rounded-t-[2rem] border border-line bg-card p-0 text-text shadow-[0_-24px_70px_rgba(2,6,23,0.18)] backdrop:bg-heading/30 backdrop:backdrop-blur-sm open:flex motion-safe:open:animate-[slide-up_180ms_ease-out]"
        style={{ backgroundColor: "rgb(var(--card))", color: "rgb(var(--text))" }}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-text/18" aria-hidden />
        <div className="border-b border-line px-4 pb-3 pt-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-base font-bold tracking-tight text-heading">
                Conversation resources
              </h2>
              <p className="mt-0.5 text-xs text-text/55">{store.totalCount} unique resources from this chat</p>
            </div>
            <button
              type="button"
              aria-label="Close resources"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-bg text-text/65 hover:border-primary/35 hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ringBrand"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="mt-3">
            <ResourceFilters
              filters={store.filters}
              selectedFilter={store.selectedFilter}
              onSelect={store.selectFilter}
              revealKey={open}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-bg/45 p-4">
          {store.filteredResources.length > 0 ? (
            store.filteredResources.map((resource) => (
              <ConversationResourceCard key={resource.key} resource={resource} />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-card px-4 py-10 text-center text-sm text-text/55">
              No resources match this filter.
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
