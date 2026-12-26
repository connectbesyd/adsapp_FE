'use client';

import { shopQrPath } from '@adsapp/shared';
import { Button, Sheet } from '@adsapp/ui';
import { Download } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { ShareButton } from '@/components/share-button';
import { downloadPng, StampQr } from '@/components/stamp-qr';
import { env } from '@/lib/env';

/** What a shop's QR code holds: the link `/s/<shop id>` (16 Dec 2026), which never changes. */
export function shopQrValue(id: string): string {
  return `${env.siteUrl}${shopQrPath(id)}`;
}

/**
 * The shop's QR code: its id as a link to scan, share or download (print it for
 * the counter). Owners open it from a small button in the wizard or the dashboard.
 */
export function ShopQrSheet({
  open,
  onClose,
  id,
  name,
  slug,
  description = `Scan to open ${name} on Adsapp.`,
}: {
  open: boolean;
  onClose: () => void;
  id: string;
  name: string;
  slug: string;
  description?: ReactNode;
}) {
  const stamp = useRef<SVGSVGElement>(null);

  function download() {
    if (stamp.current) void downloadPng(stamp.current, `${slug}-qr.png`);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Shop QR code"
      description={description}
      size="sm"
    >
      <div className="flex flex-col items-center gap-5">
        <StampQr ref={stamp} value={shopQrValue(id)} label={`QR code for ${name}`} />
        <div className="flex flex-wrap justify-center gap-2.5">
          <ShareButton
            variant="button"
            title={name}
            text={`${name} on Adsapp`}
            path={shopQrPath(id)}
          />
          <Button variant="outline" leftIcon={<Download className="size-4" />} onClick={download}>
            Download
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
