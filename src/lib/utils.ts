// ============================================================================
// utils.ts – Segédfüggvények
// ----------------------------------------------------------------------------
// cn(): Tailwind osztálynevek összefűzése, ütközések feloldásával.
// ============================================================================
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
