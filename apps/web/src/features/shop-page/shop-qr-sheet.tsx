'use client';

import { Button, Sheet } from '@adsapp/ui';
import { Download } from 'lucide-react';
import { useRef } from 'react';
import { ShareButton } from '@/components/share-button';
import { downloadPng, StampQr } from '@/components/stamp-qr';
import { env } from '@/lib/env';

/** "Share QR code": the shop link as a QR to scan, share or download (print it for the counter). */
export function ShopQrSheet({ open, onClose, name, slug }: { open: boolean; onClose: () => void; name: string; slug: string }) {
  const stamp = useRef<SVGSVGElement>(null);
  const path = `/s/${slug}`;

  function download() {
    if (stamp.current) void downloadPng(stamp.current, `${slug}-qr.png`);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Shop QR code" description={`Scan to open ${name} on Adsapp.`} size="sm">
      <div className="flex flex-col items-center gap-5">
        <StampQr ref={stamp} value={`${env.siteUrl}${path}`} label={`QR code for ${name}`} />
        <div className="flex flex-wrap justify-center gap-2.5">
          <ShareButton variant="button" title={name} text={`${name} on Adsapp`} path={path} />
          <Button variant="outline" leftIcon={<Download className="size-4" />} onClick={download}>
            Download
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
