import { Card, Notice } from '@adsapp/ui';
import { type Metadata } from 'next';
import { PageHeader } from '@/components/page-header';

export const metadata: Metadata = { title: 'Terms of use' };

/** U-20. The legal text comes from the company (PRD §10); this is the page frame. */
export default function TermsPage() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <PageHeader title="Terms of use" />
      <Card className="flex flex-col gap-4 p-5 text-[15px] leading-relaxed sm:p-8">
        <Notice tone="warning">Draft: the final terms come from the company's legal review before launch.</Notice>
        <p>Offers and coupons are made by the shops. Each shop is responsible for honouring its offers. Report a shop or offer that isn't genuine and our team will check it.</p>
        <p>Orders are home delivery, paid in cash on delivery, and are between you and the shop.</p>
      </Card>
    </div>
  );
}
