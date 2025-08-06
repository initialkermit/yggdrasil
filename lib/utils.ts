import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateSlug(text: string): string {
  // 1. Convert to lowercase
  // 2. Replace non-alphanumeric characters (except hyphens) with hyphens
  // 3. Replace multiple hyphens with a single hyphen
  // 4. Trim leading/trailing hyphens
  return text
    .toLowerCase()
    // Example: Replace non-word characters (except hyphens) with a single hyphen
    // This regex matches any character that is not a letter, number, or hyphen.
    .replace(/[^\w-]+/g, '-') 
    // Example: Replace multiple hyphens with a single hyphen
    .replace(/--+/g, '-')
    // Example: Trim leading/trailing hyphens
    .replace(/^-+|-+$/g, '');
}
