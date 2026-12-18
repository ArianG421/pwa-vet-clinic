"use client";

import { useSyncExternalStore } from "react";
import { installMethod, subscribeInstall, type InstallMethod } from "./install";

// The install method for this browser; "unavailable" during server render.
export function useInstallMethod(): InstallMethod {
  return useSyncExternalStore(subscribeInstall, installMethod, () => "unavailable");
}
