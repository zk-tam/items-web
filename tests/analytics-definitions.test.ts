import { describe, expect, it } from "vitest";
import { extractExternalReferrerHost, getAnalyticsDateRange, isKnownCrawler, isTrackablePublicPath, normalizeAnalyticsPath, normalizeCountryCode, parseAnalyticsPageView } from "../lib/analytics/definitions";

describe("analytics event handling", () => {
  it("normalizes public paths while keeping item and artist slugs distinct", () => {
    expect(normalizeAnalyticsPath("/products/thunder-vase/?utm_source=instagram#details")).toBe("/products/thunder-vase");
    expect(normalizeAnalyticsPath("/artists/k3%40n")).toBe("/artists/k3%40n");
    expect(isTrackablePublicPath("/products/thunder-vase")).toBe(true);
    expect(isTrackablePublicPath("/admin/analytics")).toBe(false);
    expect(normalizeAnalyticsPath("https://example.com/products/thunder-vase")).toBeNull();
  });

  it("records a referrer only for a landing page view", () => {
    const eventId = "70e6fda4-d0f7-4ccb-8e1a-ec028efb16fe";
    expect(parseAnalyticsPageView({ eventId, path: "/products/thunder-vase", isLanding: true, referrer: "https://www.instagram.com/items.art/" })).toMatchObject({
      path: "/products/thunder-vase",
      isLanding: true,
      referrer: "https://www.instagram.com/items.art/"
    });
    expect(parseAnalyticsPageView({ eventId, path: "/artists", isLanding: false, referrer: "https://www.instagram.com/items.art/" })?.referrer).toBeNull();
  });

  it("keeps only an external referral hostname", () => {
    expect(extractExternalReferrerHost("https://WWW.Instagram.com/items.art/?x=1", "catalog.example")).toBe("www.instagram.com");
    expect(extractExternalReferrerHost("https://catalog.example/products/thunder-vase", "catalog.example")).toBeNull();
    expect(extractExternalReferrerHost("https://www.catalog.example/products/thunder-vase", "catalog.example")).toBeNull();
    expect(extractExternalReferrerHost("not a URL", "catalog.example")).toBeNull();
  });

  it("filters known crawlers", () => {
    expect(isKnownCrawler("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isKnownCrawler("Mozilla/5.0")).toBe(false);
  });

  it("accepts only two-letter country codes from the hosting provider", () => {
    expect(normalizeCountryCode("my")).toBe("MY");
    expect(normalizeCountryCode("MYS")).toBeNull();
    expect(normalizeCountryCode(null)).toBeNull();
  });
});

describe("analytics date ranges", () => {
  const now = new Date("2026-08-18T16:30:12.345Z");

  it("defaults to exactly the preceding 24 hours across midnight in Malaysia", () => {
    expect(getAnalyticsDateRange({}, now)).toEqual({
      selection: "24h",
      from: new Date("2026-08-17T16:30:12.345Z"),
      until: now,
      fromDate: "2026-08-18",
      toDate: "2026-08-19"
    });
  });

  it.each([["7d", "2026-08-13"], ["30d", "2026-07-21"], ["90d", "2026-05-22"]])(
    "anchors the %s preset to today in Malaysia",
    (preset, fromDate) => {
      expect(getAnalyticsDateRange({ range: preset }, now)).toMatchObject({
        selection: preset, fromDate, toDate: "2026-08-19", until: new Date("2026-08-19T16:00:00Z")
      });
    }
  );

  it("includes the full end date for a bookmarked custom range", () => {
    expect(getAnalyticsDateRange({ from: "2026-07-31", to: "2026-07-31" }, now)).toMatchObject({
      selection: "custom", from: new Date("2026-07-30T16:00:00Z"), until: new Date("2026-07-31T16:00:00Z")
    });
  });

  it.each([
    { from: "2026-02-30", to: "2026-03-01" },
    { from: "2026-08-19", to: "2026-08-18" },
    { from: "2025-08-18", to: "2026-08-19" },
    { range: "unknown" }
  ])("falls back to the last 24 hours for an invalid range", (params) => {
    expect(getAnalyticsDateRange(params, now)).toEqual(getAnalyticsDateRange({}, now));
  });
});
