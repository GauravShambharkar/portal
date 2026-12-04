---
name: state-management
description: Enforces hydration-safe persistent Zustand stores, Single Responsibility Principle (SRP) store slices, clean domain-grouped object destructuring, and persistent cross-route UI states for any frontend application.
---

<skill_trigger>
The agent MUST read this file when:

- Designing, modularizing, or modifying client-side global state stores (e.g., Zustand).
- Configuring persistent global Context Providers or localStorage store middlewares.
- Implementing cross-route UI states, authentication sessions, multi-step forms, or state synchronization across components.
  </skill_trigger>

<skill_funnel>

- **Current Phase:** Phase 8: State Store Architecture & Persistence
- **Next Phase:** Phase 9: Dynamic Client Response Caching
- **Next Skill Route:** `../design-pattern/skill.md`
- **Chaining Condition:** Once global Zustand stores integrate hydration-safe storage middlewares and modular feature slices, chain immediately to dynamic persistent caching hooks.
  </skill_funnel>

<critical_guardrails>

- **Single Responsibility Principle (SRP) for Store Slices:** Every Zustand store slice MUST adhere to SRP by maintaining a single, dedicated responsibility (e.g., navigation/filtering vs audio playback vs user auth). Prefer separate dedicated slice files over single large monolithic store files. A feature directory can contain multiple dedicated store slice files.
- **Hydration-Safe Store Persistence:** Persistent Zustand stores MUST use native hydration-safe localStorage middleware. Direct reads/writes to storage must only occur after the client-side mounting phase to avoid hydration mismatch errors.
- **Cross-Route UX Persistence:** Session records, active form wizard indices, and temporary state-dependent configs MUST be stored in global Context Providers or stores synced with localStorage to prevent loss during navigation.
  </critical_guardrails>

<rule_group name="zustand_standards">

- Use `persist` and `createJSONStorage` middlewares explicitly from `zustand/middleware`.
- Ensure all persistent store keys are unique and follow a naming convention: `[feature]-storage`.

### Single Responsibility Principle (SRP) Store Slices Invariant

- Global state stores MUST be decomposed into modular feature slice files (`src/store/slices/navigationSlice.ts`, `src/store/slices/audioSlice.ts`, or domain-specific slice files) adhering strictly to SRP.
- A feature module can contain multiple dedicated store slice files for separate concerns (e.g. navigation/filtering vs audio playback vs search vs user auth).
- Avoid monolithic large store files.

### Clean Grouped Zustand Store Imports Invariant

- Avoid writing repetitive, multi-line single-selector calls for Zustand state and actions (e.g. `useGenreStore((state) => state.x)` line-by-line).
- Use concise domain-grouped object destructuring from the global store (e.g. navigation domain state in one call, audio domain state in another call) exactly as structured in `GenreListPanel`.
  </rule_group>

<strict_prohibitions>

- PROHIBIT large monolithic single-file stores containing multiple unrelated state domain responsibilities.
- PROHIBIT loss of conversational dialog, session state, or active form entries during standard page transitions.
- PROHIBIT raw un-gated storage reads inside store initializers that execute during the SSR/first render frame.
- PROHIBIT high-sensitivity user credentials or secrets prefixed with `NEXT_PUBLIC_` inside unencrypted local state caches.
- PROHIBIT verbose, line-by-line single selector store invocations (`const a = useStore(s => s.a); const b = useStore(s => s.b);`) when consuming multiple store properties in components.
  </strict_prohibitions>

<reference_templates>

#### Hydration-Safe Persistent Store Template

```typescript
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface UserState {
  profile: { id: string; name: string; email: string } | null;
  setProfile: (
    profile: { id: string; name: string; email: string } | null,
  ) => void;
  clearProfile: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
      clearProfile: () => set({ profile: null }),
    }),
    {
      name: "user-profile-storage",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
```

#### Single Responsibility Principle (SRP) Slice Composition Template

```typescript
import { create, StateCreator } from "zustand";

// Feature Slice 1: Navigation & Filtering Responsibility
export interface NavigationSlice {
  activeTab: "map" | "region";
  selectedGenre: string | null;
  selectedContinent: string | null;
  setSelectedRegion: (
    name: string,
    genres: string[],
    continent?: string,
  ) => void;
}

export const createNavigationSlice: StateCreator<NavigationSlice> = (set) => ({
  activeTab: "map",
  selectedGenre: null,
  selectedContinent: null,
  setSelectedRegion: (name, genres, continent) =>
    set({ selectedGenre: name, selectedContinent: continent || null }),
});

// Feature Slice 2: Audio & Playback Responsibility
export interface AudioSlice {
  playingGenre: string | null;
  currentTrack: any | null;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  playGenreTrack: (genreName: string) => Promise<void>;
  togglePlayPause: () => void;
  stopAudio: () => void;
}

export const createAudioSlice: StateCreator<AudioSlice> = (set) => ({
  playingGenre: null,
  currentTrack: null,
  isPlaying: false,
  isLoadingAudio: false,
  playGenreTrack: async (genreName) => {},
  togglePlayPause: () => set((state) => ({ isPlaying: !state.isPlaying })),
  stopAudio: () => set({ isPlaying: false, currentTrack: null }),
});

// Unified Composite Application Store
export type AppStore = NavigationSlice & AudioSlice;

export const useAppStore = create<AppStore>()((...a) => ({
  ...createNavigationSlice(...a),
  ...createAudioSlice(...a),
}));
```

#### Component Consumption Template (Clean Domain-Grouped Destructuring)

```typescript
export function GenreListPanel() {
  // Domain 1: Layout & Region Navigation State
  const {
    activeTab,
    activeGenreList: genreList,
    selectedGenre,
    selectedContinent,
    setSelectedRegion,
  } = useGenreStore()

  // Domain 2: Audio Player State & Controls
  const {
    playingGenre,
    currentTrack,
    isPlaying,
    isLoadingAudio,
    playGenreTrack,
    togglePlayPause,
    stopAudio,
  } = useGenreStore()

  return (
    <div>
      <h3>{selectedGenre} ({selectedContinent})</h3>
      <button onClick={togglePlayPause}>{isPlaying ? 'Pause' : 'Play'}</button>
    </div>
  )
}
```

</reference_templates>
