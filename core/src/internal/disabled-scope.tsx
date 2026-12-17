"use client";

import { createContext, useContext, type ReactNode } from "react";

// Kept free of Base UI so lightweight entrypoints (the agent bridge, plain controls) can read the
// scope `Fieldset` / `FormField` `disabled` sets without pulling in the form machinery.
const InheritedDisabledContext = createContext(false);

/** Disables every control below, on top of whatever an outer scope already disabled. */
export function DisabledScope({ disabled, children }: { disabled?: boolean; children: ReactNode }) {
  const parent = useContext(InheritedDisabledContext);
  return <InheritedDisabledContext.Provider value={parent || Boolean(disabled)}>{children}</InheritedDisabledContext.Provider>;
}

/** A control's effective disabled state: its own, or a surrounding `Fieldset` / `FormField`. */
export function useInheritedDisabled(own = false) {
  return useContext(InheritedDisabledContext) || own;
}
