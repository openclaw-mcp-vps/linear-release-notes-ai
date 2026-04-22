import { Check } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PricingCardProps {
  compact?: boolean;
}

const includedFeatures = [
  "Connect your Linear workspace in under a minute",
  "Generate polished notes from sprint cycles or date windows",
  "Group updates by feature area with AI rewrites",
  "Copy markdown changelog ready for release posts",
  "Webhook-driven paid access synced from Stripe",
];

export function PricingCard({ compact = false }: PricingCardProps) {
  const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;

  return (
    <Card className="border-white/15 bg-[#0f1726]/90 backdrop-blur">
      <CardHeader>
        <CardTitle className="text-2xl text-white">Pro Plan</CardTitle>
        <CardDescription className="text-slate-300">
          Auto-publish release notes your customers can actually read.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <p className="text-4xl font-semibold tracking-tight text-white">$9</p>
          <p className="text-sm text-slate-400">per month</p>
        </div>

        <ul className="space-y-3">
          {includedFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm text-slate-200">
              <Check className="mt-0.5 size-4 shrink-0 text-teal-300" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="flex flex-col items-start gap-3 border-white/10 bg-[#0d1423]">
        <a
          href={paymentLink}
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-teal-300 px-4 text-sm font-semibold text-slate-900 transition hover:bg-teal-200"
          target="_blank"
          rel="noreferrer"
        >
          Buy Pro Access
        </a>

        {!compact ? (
          <p className="text-xs text-slate-400">
            After checkout, click “I already paid” on the dashboard to sync access.
          </p>
        ) : null}
      </CardFooter>
    </Card>
  );
}
