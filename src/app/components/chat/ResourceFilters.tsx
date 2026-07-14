"use client";

import { useEffect, useRef } from "react";

import type { ResourceFilter } from "./conversation-resources";

type Props = {
  filters: ResourceFilter[];
  selectedFilter: string;
  onSelect: (filter: string) => void;
  revealKey?: string | number | boolean;
};

export default function ResourceFilters({ filters, selectedFilter, onSelect, revealKey }: Props) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [revealKey, selectedFilter]);

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1" aria-label="Filter conversation resources">
      <div className="flex min-w-max gap-1.5">
        {filters.map((filter) => {
          const selected = selectedFilter === filter.key;
          return (
            <button
              key={filter.key}
              ref={selected ? selectedRef : undefined}
              type="button"
              aria-label={`${filter.label} (${filter.count})`}
              aria-pressed={selected}
              onClick={() => onSelect(filter.key)}
              className={`rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ringBrand ${
                selected
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-bg/70 text-text/65 hover:border-primary/35 hover:text-heading"
              }`}
            >
              {filter.label}
              <span className={`ml-1.5 ${selected ? "text-white/75" : "text-text/40"}`}>{filter.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
