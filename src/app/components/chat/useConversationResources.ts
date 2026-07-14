"use client";

import { useCallback, useMemo, useReducer } from "react";

import {
  deriveResourceFilters,
  filterConversationResources,
  mergeConversationResources,
  type ConversationResource,
  type ResourceCardPayload,
} from "./conversation-resources";

type ResourceState = {
  resources: ConversationResource[];
  selectedFilter: string;
  unreadCount: number;
  announcement: string;
  announcementVersion: number;
};

type ResourceAction =
  | { type: "append"; payloads: ResourceCardPayload[] }
  | { type: "select-filter"; filter: string }
  | { type: "mark-read" }
  | { type: "reset" };

const INITIAL_STATE: ResourceState = {
  resources: [],
  selectedFilter: "all",
  unreadCount: 0,
  announcement: "",
  announcementVersion: 0,
};

function resourceReducer(state: ResourceState, action: ResourceAction): ResourceState {
  if (action.type === "reset") return INITIAL_STATE;
  if (action.type === "mark-read") {
    if (state.unreadCount === 0) return state;
    return { ...state, unreadCount: 0 };
  }
  if (action.type === "select-filter") {
    const available = new Set(deriveResourceFilters(state.resources).map((filter) => filter.key));
    return {
      ...state,
      selectedFilter: available.has(action.filter) ? action.filter : "all",
    };
  }

  const result = mergeConversationResources(state.resources, action.payloads);
  if (result.resources === state.resources || result.addedCount === 0) {
    return result.resources === state.resources ? state : { ...state, resources: result.resources };
  }

  const noun = result.addedCount === 1 ? "resource" : "resources";
  return {
    ...state,
    resources: result.resources,
    unreadCount: state.unreadCount + result.addedCount,
    announcement: `${result.addedCount} new ${noun} added`,
    announcementVersion: state.announcementVersion + 1,
  };
}

export function useConversationResources() {
  const [state, dispatch] = useReducer(resourceReducer, INITIAL_STATE);

  const filters = useMemo(() => deriveResourceFilters(state.resources), [state.resources]);
  const filteredResources = useMemo(
    () => filterConversationResources(state.resources, state.selectedFilter),
    [state.resources, state.selectedFilter]
  );

  const append = useCallback((payloads: ResourceCardPayload[] | null | undefined) => {
    if (!Array.isArray(payloads) || payloads.length === 0) return;
    dispatch({ type: "append", payloads });
  }, []);

  const selectFilter = useCallback((filter: string) => {
    dispatch({ type: "select-filter", filter });
  }, []);

  const markRead = useCallback(() => {
    dispatch({ type: "mark-read" });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: "reset" });
  }, []);

  return {
    resources: state.resources,
    filteredResources,
    filters,
    selectedFilter: state.selectedFilter,
    unreadCount: state.unreadCount,
    announcement: state.announcement,
    announcementVersion: state.announcementVersion,
    totalCount: state.resources.length,
    append,
    selectFilter,
    markRead,
    reset,
  };
}

export type ConversationResourceStore = ReturnType<typeof useConversationResources>;
