import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PageId, ProgressState } from '../lib/types';

export type EduMode = 'beginner' | 'guided' | 'free' | 'incident' | 'deep';

/** Pure helpers describing what each education mode actually changes. */
export function autoExplain(mode: EduMode): boolean {
  return mode === 'beginner';
}
export function deepExplain(mode: EduMode): boolean {
  return mode === 'deep';
}
export function showHints(mode: EduMode): boolean {
  return mode !== 'free' && mode !== 'incident';
}
export function autoShowSim(mode: EduMode): boolean {
  return mode === 'beginner' || mode === 'deep';
}
export function scenarioExplain(mode: EduMode): boolean {
  return mode === 'beginner';
}
export const MODE_LABELS: Record<EduMode, string> = {
  beginner: 'Beginner',
  guided: 'Guided',
  free: 'Free Explore',
  incident: 'Incident',
  deep: 'Deep Dive',
};

export const EDU_MODES: EduMode[] = ['beginner', 'guided', 'free', 'incident', 'deep'];

interface AppStore {
  page: PageId;
  nav: (p: PageId) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  eduMode: EduMode;
  setEduMode: (m: EduMode) => void;
  traceFocus: string | null;
  setTraceFocus: (t: string | null) => void;
  scrollTo: string | null;
  setScrollTo: (id: string | null) => void;
}

export const useApp = create<AppStore>((set) => ({
  page: 'dashboard',
  nav: (p) => set({ page: p }),
  searchOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),
  eduMode: 'guided',
  setEduMode: (m) => set({ eduMode: m }),
  traceFocus: null,
  setTraceFocus: (t) => set({ traceFocus: t }),
  scrollTo: null,
  setScrollTo: (id) => set({ scrollTo: id }),
}));

// -------- progress (persisted) --------
interface ProgressStore extends ProgressState {
  complete: (id: string) => void;
  uncomplete: (id: string) => void;
  visit: (page: PageId) => void;
  incidentDone: boolean;
  finishIncidentFlag: () => void;
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      completed: [],
      lastVisited: 'dashboard',
      incidentDone: false,
      complete: (id) => set({ completed: [...new Set([...get().completed, id])] }),
      uncomplete: (id) => set({ completed: get().completed.filter((c) => c !== id) }),
      visit: (page) => set({ lastVisited: page }),
      finishIncidentFlag: () => set({ incidentDone: true }),
    }),
    { name: 'obslab-progress-v1' }
  )
);
