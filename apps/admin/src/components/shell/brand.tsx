import { Badge, cn, Logo } from '@adsapp/ui';
import Link from 'next/link';

/** The Adsapp logo with an "Admin" label, on every header. */
export function AdminBrand({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('flex shrink-0 items-center gap-2.5', className)} aria-label="Adsapp admin home">
      <Logo className="h-7" />
      <Badge tone="primary">Admin</Badge>
    </Link>
  );
}
