import type { Metadata } from "next";
import Link from "next/link";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { formatYen } from "@/components/trades/trade-format";
import { Card, CardContent } from "@/components/ui/card";
import { formatNumber } from "@/lib/i18n/format";
import { getLocale, getT, pageMetadata } from "@/lib/i18n/server";
import { MOCK_INCENTIVE_PERIODS } from "@/lib/mock/sample-mock-screen-data";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("mock.pages.incentiveDetail");

/** SCR-mock-screens P4 (/mock/incentive/{buyer}?period=): one buyer's sample result (E40, Mock). */
export default async function MockIncentiveBuyerPage({ params, searchParams }: PageProps<"/mock/incentive/[buyer]">) {
  const [t, locale] = [await getT(), await getLocale()];
  const { buyer } = await params;
  const requested = (await searchParams).period;
  const period = MOCK_INCENTIVE_PERIODS.find((entry) => entry.period === requested) ?? MOCK_INCENTIVE_PERIODS[0];
  const row = period.rows.find((entry) => entry.buyerCode === buyer);
  const facts = row && [
    { label: t("mock.incentive.buyer"), value: `${row.buyerCode} ${row.buyerName}` },
    { label: t("mock.incentive.period"), value: period.period },
    { label: t("mock.incentive.eligibleAmount"), value: formatYen(locale, row.eligibleAmount) },
    { label: t("mock.incentive.rate"), value: `${formatNumber(locale, row.rate)}%` },
    { label: t("mock.incentive.result"), value: row.eligible ? t("mock.incentive.eligible") : t("mock.incentive.notEligible") },
    { label: t("mock.incentive.amount"), value: formatYen(locale, row.incentive) },
    { label: t("mock.incentive.ruleVersion"), value: period.ruleVersion },
    { label: t("mock.incentive.carryOver"), value: formatYen(locale, row.carryOver) },
  ];

  return (
    <MockPageShell titleKey="mock.pages.incentiveDetail">
      <Link href="/mock/incentive" className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← {t("mock.incentive.back")}
      </Link>
      <Card>
        <CardContent>
          {facts ? (
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {facts.map((fact) => (
                <div key={fact.label} className="flex flex-col gap-1">
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="font-medium tabular-nums">{fact.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p role="alert" className="text-sm">
              {t("mock.incentive.notFound")}
            </p>
          )}
        </CardContent>
      </Card>
    </MockPageShell>
  );
}
