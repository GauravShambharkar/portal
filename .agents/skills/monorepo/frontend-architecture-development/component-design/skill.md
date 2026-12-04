---
name: component-design
description: Enforces lean route page shells, button debouncing loading states, and CLS visual layout shift mitigation shimmers.
---

<skill_trigger>
The agent MUST read this file when:
- Creating, modifying, or auditing React/Next.js UI components.
- Designing route page components (e.g., `page.tsx` under the `app/` directory).
- Implementing interactive elements like buttons, forms, or clickable controls that trigger state changes or API calls.
- Handling asynchronous visual updates, loading spinners, glassmorphic shimmers, or mitigations for visual layout shifts/Cumulative Layout Shift (CLS).
</skill_trigger>

<skill_funnel>
- **Current Phase:** Phase 7: UI Components & Debounced Buttons Layout
- **Next Phase:** Phase 8: State Store Persistence
- **Next Skill Route:** `../state-management/skill.md`
- **Chaining Condition:** Once UI components page shells align with the structural parent wrapper rules and button clicks debouncing spinner resolves safely, chain immediately to Zustand state stores.
</skill_funnel>

<critical_guardrails>
- **Button Debouncing standard:** Any interactive button executing mutations, transactions, or network requests MUST implement click debouncing. Disable button immediately and render a high-quality loading spinner. Keep disabled state active for a minimum of 1.5 seconds or until the underlying asynchronous Promise/API call resolves or rejects (whichever is longer).
- **Lean Route Page Shells:** All route entrypoint files (`page.tsx`) MUST remain structural shells. Code inside `page.tsx` is strictly prohibited from containing inline UI sub-components, local styling, or detailed page layout definitions. It MUST only contain a single top-level semantic or dimensions wrapper container (e.g., `<div className="w-full h-screen">`) and delegate all rendering to a single feature-level parent component.
- **Zero Logical Code in Components:** React components (views/render files) MUST NOT contain complex state logic, side-effects management (`useEffect`), timers, keyboard event listeners, API integrations (`fetch`), list rotators, or state machines. All logic MUST be strictly delegated to dedicated custom hooks, services, or stateless utility modules. Components must remain pure declarative representation shells mapping props or custom controller hook states to JSX.
- **Max 4-Props Guardrail:** To prevent prop-drilling, code clutter, and maintain scalable state flows, React components MUST NOT accept more than 4 prop arguments (e.g., `interface Props` must have at most 4 fields). For complex state sharing, data mutations, or deep component hierarchies, components must strictly consume states from global stores (such as Zustand) or dedicated custom state hooks.
- **Visual CLS Gate Check:** All client-side reads from localStorage, sessionStorage, or dynamic state contexts during the initial render frame MUST be gated behind a `mounted` check state (`const [mounted, setMounted] = useState(false)`). While `!mounted` or during API loading states, render a glassmorphic shimmer skeleton matching the exact pixel layout of the target state. Direct raw render shifts are strictly prohibited.
</critical_guardrails>

<rule_group name="button_debouncing">
- Inject high-quality inline loading spinner to replace button icon/text during active states.
- Retain disabled attribute and spinner style during async network promise resolution.
</rule_group>

<rule_group name="logic_delegation">
- Move all raw fetch sequences, data-mutating promises, and hook interactions out of components.
- Delegate timer loops, event bindings, and keyboard handlers to custom hooks (e.g., `use[Feature]Controller`).
</rule_group>

<rule_group name="page_conventions">
- Use React Fragments (`<>`) inside the root page component wrappers where possible.
- Delegate all child layout sections (e.g., headers, content lists, banners) to the imported modular parent component.
</rule_group>

<strict_prohibitions>
- PROHIBIT React components from accepting more than 4 prop fields; rely strictly on global state/hooks.
- PROHIBIT complex business, event listener, or asynchronous logic directly in UI component bodies.
- PROHIBIT generic, un-debounced button actions for data-modifying mutations.
- PROHIBIT inline visual orchestration or mapping lists inside standard `page.tsx`.
- PROHIBIT visual layout jumping or Cumulative Layout Shift (CLS) on dynamic page loads.
</strict_prohibitions>
