'use client';

import dynamic from 'next/dynamic';
import { type ComponentProps, useState } from 'react';
import { type ReportSheet as ReportSheetForm } from './report-sheet-form';

const LazyReportSheet = dynamic(() => import('./report-sheet-form').then((m) => m.ReportSheet), {
  ssr: false,
});

/**
 * Report a shop, offer, event, video or reel request (report-sheet-form.tsx). Every post's menu
 * has one, so the form and its libraries load the first time a report is opened, then stay so
 * that closing animates.
 */
export function ReportSheet(props: ComponentProps<typeof ReportSheetForm>) {
  const [used, setUsed] = useState(props.open);
  if (props.open && !used) setUsed(true);
  return used ? <LazyReportSheet {...props} /> : null;
}
