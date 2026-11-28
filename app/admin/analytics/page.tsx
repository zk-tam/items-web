import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AnalyticsTrafficChart } from "@/components/admin/AnalyticsTrafficChart";
import { AnalyticsCustomRange } from "@/components/admin/AnalyticsCustomRange";
import { ANALYTICS_DAY_PRESETS, ANALYTICS_TIME_ZONE, getAnalyticsDateRange } from "@/lib/analytics/definitions";
import { getAnalyticsReport } from "@/lib/analytics/repository";
import { requireAdmin } from "@/lib/auth/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AnalyticsPageProps = {
  searchParams: Promise<{
    range?: string | string[];
    from?: string | string[];
    to?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function number(value: number) {
  return new Intl.NumberFormat("en-MY").format(value);
}

function countryLabel(countryCode: string | null) {
  if (!countryCode) return "Unknown";
  try {
    return `${new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode) ?? countryCode} (${countryCode})`;
  } catch {
    return countryCode;
  }
}

export default async function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  const [admin, params] = await Promise.all([requireAdmin(), searchParams]);
  const range = getAnalyticsDateRange({
    range: firstValue(params.range),
    from: firstValue(params.from),
    to: firstValue(params.to)
  });
  const rolling = range.selection === "24h";
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: ANALYTICS_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: rolling ? "short" : undefined
  });
  const rangeLabel = formatter.formatRange(range.from, rolling ? range.until : new Date(range.until.getTime() - 1));
  const report = await getAnalyticsReport(range);

  return (
    <>
      <AdminHeader admin={admin} />
      <main className="mx-auto max-w-6xl px-6 py-10 lg:px-10">
        <p className="text-sm font-bold uppercase">User analysis</p>
        <h1 className="text-4xl font-black">Analytics</h1>

        <section aria-labelledby="analytics-range" className="mt-8 border-y border-items-lineSoft py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="analytics-range" className="font-black">Date range</h2>
            <p className="text-sm tabular-nums">{rangeLabel} MYT</p>
          </div>
          <div className="mt-3 flex flex-wrap items-start gap-2">
            {[{ value: "24h", label: "Last 24 hours" }, ...ANALYTICS_DAY_PRESETS.map((days) => ({
              value: `${days}d`, label: `Last ${days} days`
            }))].map(({ value, label }) => (
              <Link
                key={value}
                href={value === "24h" ? "/admin/analytics" : `/admin/analytics?range=${value}`}
                scroll={false}
                aria-current={range.selection === value ? "true" : undefined}
                className="rounded-button border border-items-lineSoft px-3 py-2 text-sm font-bold hover:border-items-blue aria-[current=true]:border-items-blue aria-[current=true]:bg-items-blue aria-[current=true]:text-items-white"
              >
                {label}
              </Link>
            ))}
            <AnalyticsCustomRange key={`${range.selection}-${range.fromDate}-${range.toDate}`} active={range.selection === "custom"} fromDate={range.fromDate} toDate={range.toDate} />
          </div>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="border border-items-blue p-5"><p className="text-sm font-bold uppercase">Unique visitors</p><p className="mt-3 text-5xl font-black">{number(report.summary.uniqueVisitors)}</p></div>
          <div className="border border-items-blue p-5"><p className="text-sm font-bold uppercase">Page views</p><p className="mt-3 text-5xl font-black">{number(report.summary.pageViews)}</p></div>
        </section>

        <AnalyticsTrafficChart key={`${range.from.getTime()}-${range.until.getTime()}`} points={report.traffic} hourly={report.hourly} />

        <section className="mt-10">
          <h2 className="text-2xl font-black">Pages</h2>
          <div className="mt-4 overflow-x-auto border border-items-blue">
            <table className="w-full min-w-[620px] text-left"><thead className="border-b border-items-blue text-sm uppercase"><tr><th className="p-3">Page</th><th className="p-3">Page views</th><th className="p-3">Unique visitors</th></tr></thead><tbody>{report.pages.length > 0 ? report.pages.map((page) => <tr key={page.pagePath} className="border-b border-items-blue last:border-0"><td className="p-3 font-bold">{page.pagePath}</td><td className="p-3">{number(page.pageViews)}</td><td className="p-3">{number(page.uniqueVisitors)}</td></tr>) : <tr><td className="p-3" colSpan={3}>No page views in this range.</td></tr>}</tbody></table>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-black">Referral sources</h2>
          <p className="mt-2 text-sm font-bold">Sources are credited to the page where the visit started.</p>
          <div className="mt-4 overflow-x-auto border border-items-blue">
            <table className="w-full min-w-[760px] text-left"><thead className="border-b border-items-blue text-sm uppercase"><tr><th className="p-3">Source</th><th className="p-3">Landing page</th><th className="p-3">Landing views</th><th className="p-3">Unique visitors</th></tr></thead><tbody>{report.referrals.length > 0 ? report.referrals.map((referral) => <tr key={`${referral.referrerHost ?? "direct"}-${referral.pagePath}`} className="border-b border-items-blue last:border-0"><td className="p-3 font-bold">{referral.referrerHost ?? "Direct / unknown"}</td><td className="p-3">{referral.pagePath}</td><td className="p-3">{number(referral.pageViews)}</td><td className="p-3">{number(referral.uniqueVisitors)}</td></tr>) : <tr><td className="p-3" colSpan={4}>No landing visits in this range.</td></tr>}</tbody></table>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-black">Countries</h2>
          <p className="mt-2 text-sm font-bold">Country codes are derived by Vercel from the visitor&apos;s IP address; raw IP addresses are not retained.</p>
          <div className="mt-4 overflow-x-auto border border-items-blue">
            <table className="w-full min-w-[620px] text-left"><thead className="border-b border-items-blue text-sm uppercase"><tr><th className="p-3">Country</th><th className="p-3">Page views</th><th className="p-3">Unique visitors</th></tr></thead><tbody>{report.countries.length > 0 ? report.countries.map((country) => <tr key={country.countryCode ?? "unknown"} className="border-b border-items-blue last:border-0"><td className="p-3 font-bold">{countryLabel(country.countryCode)}</td><td className="p-3">{number(country.pageViews)}</td><td className="p-3">{number(country.uniqueVisitors)}</td></tr>) : <tr><td className="p-3" colSpan={3}>No country data in this range.</td></tr>}</tbody></table>
          </div>
        </section>
      </main>
    </>
  );
}
