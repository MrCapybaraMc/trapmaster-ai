import { ReactNode } from "react";

// The update tools are now embedded in the classic homepage tabs.
// Keep legacy direct URLs renderable without adding a second navigation shell.
export default function UpdateOneLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
