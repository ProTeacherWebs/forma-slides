"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/store/workspace-store";

export function WorkspaceHydrator() {
  const hydrate = useWorkspaceStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return null;
}
