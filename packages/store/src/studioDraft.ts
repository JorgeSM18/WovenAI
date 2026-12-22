import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { memoryStorage } from './memoryStorage';

export type CanvasItem = {
  garmentId: string;
  posX: number;
  posY: number;
  zIndex: number;
  scale: number;
  rotation: number;
};

type Draft = { items: CanvasItem[]; name: string; outfitId: string | null };

type StudioDraftState = Draft & {
  past: CanvasItem[][];
  future: CanvasItem[][];
  setName: (name: string) => void;
  /** Opens the Studio for a new look: keeps the one in progress, but not a saved look
   *  that was being edited. Optionally adds a garment to it. */
  startNew: (garment?: { id: string; at: Pick<CanvasItem, 'posX' | 'posY' | 'scale'> }) => void;
  /** Starts from a saved look, to edit it. */
  load: (draft: Draft) => void;
  addItem: (garmentId: string, at: Pick<CanvasItem, 'posX' | 'posY' | 'scale'>) => void;
  /** Moves, resizes or rotates one garment. */
  updateItem: (garmentId: string, change: Partial<Omit<CanvasItem, 'garmentId'>>) => void;
  bringToFront: (garmentId: string) => void;
  sendToBack: (garmentId: string) => void;
  removeItem: (garmentId: string) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
};

export const MIN_SCALE = 0.5;
export const MAX_SCALE = 2.5;
const HISTORY = 50;
const EMPTY: Draft = { items: [], name: '', outfitId: null };

/** Applies a new items array, recording the previous one for undo. */
const withHistory = (state: StudioDraftState, items: CanvasItem[]) => ({
  items,
  past: [...state.past, state.items].slice(-HISTORY),
  future: [],
});

/** Layers are always 0..n-1: the database requires them unique per look. */
const relayer = (items: CanvasItem[]) => items.map((item, zIndex) => ({ ...item, zIndex }));

/**
 * Studio draft (T-0605/T-0606): the look being composed, lowest layer first. Survives
 * leaving the Studio and, once the app provides its storage (`persistStores`),
 * restarting it. Every edit can be undone and redone.
 */
export const useStudioDraft = create<StudioDraftState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      past: [],
      future: [],

      setName: (name) => set({ name }),
      load: (draft) => set({ ...draft, items: relayer(draft.items), past: [], future: [] }),

      startNew: (garment) => {
        if (get().outfitId) get().reset();
        if (garment) get().addItem(garment.id, garment.at);
      },

      addItem: (garmentId, at) =>
        set((state) => {
          if (state.items.some((item) => item.garmentId === garmentId)) return state;
          const item: CanvasItem = { garmentId, ...at, zIndex: state.items.length, rotation: 0 };
          return withHistory(state, [...state.items, item]);
        }),

      updateItem: (garmentId, change) =>
        set((state) =>
          withHistory(
            state,
            state.items.map((item) =>
              item.garmentId === garmentId
                ? {
                    ...item,
                    ...change,
                    scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, change.scale ?? item.scale)),
                  }
                : item,
            ),
          ),
        ),

      bringToFront: (garmentId) => set((state) => reorder(state, garmentId, 'front')),
      sendToBack: (garmentId) => set((state) => reorder(state, garmentId, 'back')),

      removeItem: (garmentId) =>
        set((state) =>
          withHistory(state, relayer(state.items.filter((item) => item.garmentId !== garmentId))),
        ),

      undo: () =>
        set((state) => {
          const previous = state.past.at(-1);
          if (!previous) return state;
          return {
            items: previous,
            past: state.past.slice(0, -1),
            future: [state.items, ...state.future],
          };
        }),

      redo: () =>
        set((state) => {
          const [next, ...future] = state.future;
          if (!next) return state;
          return { items: next, past: [...state.past, state.items], future };
        }),

      reset: () => set({ ...EMPTY, past: [], future: [] }),
    }),
    {
      name: 'woven-studio',
      storage: createJSONStorage(() => memoryStorage),
      partialize: ({ items, name, outfitId }) => ({ items, name, outfitId }),
      skipHydration: true,
    },
  ),
);

function reorder(state: StudioDraftState, garmentId: string, to: 'front' | 'back') {
  const item = state.items.find((candidate) => candidate.garmentId === garmentId);
  if (!item) return state;
  const others = state.items.filter((candidate) => candidate !== item);
  return withHistory(state, relayer(to === 'front' ? [...others, item] : [item, ...others]));
}
