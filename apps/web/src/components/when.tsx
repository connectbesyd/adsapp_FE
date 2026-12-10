/**
 * Time-relative text ("Ends in 3 days", "5 min ago") can differ between the
 * server render and the browser by a minute; that difference is expected.
 */
export function When({ children }: { children: string }) {
  return <span suppressHydrationWarning>{children}</span>;
}
