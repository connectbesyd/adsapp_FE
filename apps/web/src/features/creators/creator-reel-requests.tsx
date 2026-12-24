'use client';

import { isApiError } from '@adsapp/api';
import { type CreatorReelRequest } from '@adsapp/shared';
import { Badge, Button, Card, EmptyState, ErrorState, Img, Skeleton } from '@adsapp/ui';
import { Flag, MapPin, Megaphone, MessageCircle, Phone } from '@/components/solid-icons';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ReportSheet } from '@/features/report/report-sheet';
import { useBrowseLocation } from '@/lib/location';
import { date, distance } from '@/lib/format';
import { sendReport, uploadReportPhoto } from '@/queries/account';
import { reelRequestTaps, useCreatorReelRequests } from '@/queries/community';

/**
 * Reel requests near the creator (CR-15): shops asking for an ad reel. The
 * creator calls or WhatsApps the shop's public numbers; each tap and each
 * view is counted by the server (once a day), never shown here.
 */
export function CreatorReelRequests({ enabled }: { enabled: boolean }) {
  const { location, radiusKm, ready } = useBrowseLocation();
  const q = useCreatorReelRequests(location, radiusKm, enabled && ready);
  const [reporting, setReporting] = useState<CreatorReelRequest | null>(null);

  let body: React.ReactNode;
  if (!ready) body = <Skeleton className="h-40" />;
  else if (!location)
    body = (
      <EmptyState
        icon={<MapPin className="size-6" aria-hidden />}
        title="Set your area first"
        body="Reel requests are shown for shops near the area you browse."
        action={
          <Link href="/" className="text-primary-ink font-semibold hover:underline">
            Choose an area
          </Link>
        }
      />
    );
  else if (q.isPending) body = <Skeleton className="h-40" />;
  else if (q.isError)
    body =
      isApiError(q.error) && q.error.code === 'CREATOR_REQUIRED' ? (
        <EmptyState
          icon={<Megaphone className="size-6" aria-hidden />}
          title="Reel requests aren’t open yet"
          body="When Adsapp opens reel requests, shops near you will show up here."
        />
      ) : (
        <ErrorState onRetry={() => void q.refetch()} />
      );
  else {
    const items = q.data.pages.flatMap((p) => p.items);
    body =
      items.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="size-6" aria-hidden />}
          title="No reel requests near you"
          body={`No shop within ${radiusKm} km is asking for a reel right now. Try a wider distance on the home page.`}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((r) => (
            <RequestCard key={r.id} r={r} onReport={() => setReporting(r)} />
          ))}
          {q.hasNextPage && (
            <Button variant="outline" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              Load more
            </Button>
          )}
        </div>
      );
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="reel-requests-h">
      <div>
        <h2 id="reel-requests-h" className="font-semibold">
          Shops asking for a reel
        </h2>
        <p className="text-sm text-muted">
          Call or WhatsApp a shop to agree the reel and payment with them directly. Adsapp takes no part in the deal.
        </p>
      </div>
      {q.isError || !location || (q.data && q.data.pages[0]?.items.length === 0) ? <Card>{body}</Card> : body}
      {reporting && (
        <ReportSheet
          open
          onClose={() => setReporting(null)}
          target={{ type: 'reel_request', id: reporting.id, name: 'this reel request' }}
          onSubmit={sendReport}
          uploadPhoto={uploadReportPhoto}
        />
      )}
    </section>
  );
}

function RequestCard({ r, onReport }: { r: CreatorReelRequest; onReport: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // A view counts once the card is on screen (the server dedupes per day).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        reelRequestTaps.view(r.id);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [r.id]);
  const phone = r.shop.phone ?? r.shop.whatsapp;

  return (
    <div ref={ref} className="rounded-card bg-surface flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        {r.shop.logo ? (
          <Img src={r.shop.logo.sizes.sm} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas font-semibold">
            {r.shop.name.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <Link href={`/s/${r.shop.slug}`} className="line-clamp-2 font-semibold break-words hover:underline">
            {r.shop.name}
          </Link>
          <p className="truncate text-sm text-muted">
            {[r.shop.category, distance(r.distanceM)].filter(Boolean).join(' · ')}
          </p>
        </div>
        <Button variant="ghost" size="sm" aria-label="Report this request" onClick={onReport}>
          <Flag className="size-4" aria-hidden />
        </Button>
      </div>
      <div>
        <h3 className="font-semibold">{r.title}</h3>
        <p className="mt-1 text-sm whitespace-pre-line">{r.details}</p>
      </div>
      {r.creatorOffer && (
        <p className="rounded-[10px] bg-canvas px-3 py-2 text-sm">
          <span className="font-semibold">Shop offers: </span>
          {r.creatorOffer}
        </p>
      )}
      {r.images.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {r.images.map((m) => (
            <Img key={m.key} src={m.sizes.sm} alt="" className="aspect-[4/5] w-24 shrink-0 rounded-[8px] object-cover" />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {r.categories.map((c) => (
          <Badge key={c.id} tone="neutral">
            {c.name}
          </Badge>
        ))}
        <span className="text-sm text-muted">Open till {date(r.endsAt)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {phone && (
          <a
            href={`tel:${phone.replace(/\s/g, '')}`}
            onClick={() => reelRequestTaps.contact(r.id, 'call')}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-canvas px-3 text-sm font-semibold"
          >
            <Phone className="size-4" aria-hidden /> Call
          </a>
        )}
        {r.shop.whatsapp && (
          <a
            href={`https://wa.me/${r.shop.whatsapp.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => reelRequestTaps.contact(r.id, 'whatsapp')}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-success-soft px-3 text-sm font-semibold text-success"
          >
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
