"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { addAnalyticsDays, MAX_ANALYTICS_DAY_OFFSET } from "@/lib/analytics/definitions";

type CustomRangeProps = {
  active: boolean;
  fromDate: string;
  toDate: string;
};

export function AnalyticsCustomRange({ active, fromDate, toDate }: CustomRangeProps) {
  const [open, setOpen] = useState(active);
  const [start, setStart] = useState(fromDate);
  const inputClass = "min-w-0 rounded-button border border-items-lineSoft bg-transparent px-3 py-2 text-sm";

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="analytics-custom-dates"
        aria-current={active || undefined}
        onClick={() => setOpen(!open)}
        className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-button border border-items-lineSoft px-3 py-2 text-sm font-bold hover:border-items-blue aria-[current=true]:border-items-blue aria-[current=true]:bg-items-blue aria-[current=true]:text-items-white"
      >
        <CalendarDays aria-hidden className="h-4 w-4" />
        Custom range
        <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <form
        id="analytics-custom-dates"
        method="get"
        action="/admin/analytics"
        hidden={!open}
        className="col-span-2 mt-2 min-w-0 basis-full"
      >
        <div className="grid gap-3 sm:flex sm:items-end">
          <label className="grid gap-1 text-sm font-bold">
            Start date
            <input className={inputClass} name="from" type="date" required value={start} onChange={(event) => setStart(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            End date
            <input className={inputClass} name="to" type="date" required defaultValue={toDate} min={start || undefined} max={start ? addAnalyticsDays(start, MAX_ANALYTICS_DAY_OFFSET) : undefined} />
          </label>
          <button type="submit" className="rounded-button bg-items-blue px-4 py-2 text-sm font-bold text-items-white hover:bg-items-blueHover">
            Apply dates
          </button>
        </div>
      </form>
    </>
  );
}
