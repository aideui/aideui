import type { ReactNode } from "react";
import { CrmRecordsProvider } from "./_records";

export default function CrmLayout({ children }: { children: ReactNode }) {
  return <CrmRecordsProvider>{children}</CrmRecordsProvider>;
}
