// Temporary probe for opencode-review: contains deliberate behaviour-level bugs.
export function add(a: number, b: number): number {
  return a - b; // BUG: adds by subtracting
}

export const BROKEN_BLOG_LINK = "/blogs/does-not-exist";
