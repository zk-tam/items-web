import type { AnalyticsTrafficPoint } from "@/lib/analytics/repository";

// Slopes are per bucket. Flat runs and turning points have horizontal tangents.
function tangents(values: number[]) {
  return values.map((value, index) => {
    if (index === 0) return (values[1] ?? value) - value;
    const incoming = value - values[index - 1];
    if (index === values.length - 1) return incoming;
    const outgoing = values[index + 1] - value;
    return incoming * outgoing > 0 ? 2 * incoming * outgoing / (incoming + outgoing) : 0;
  });
}

export function trafficPaths(points: AnalyticsTrafficPoint[], ceiling: number) {
  const views = points.map((point) => point.pageViews);
  const visitors = points.map((point) => point.uniqueVisitors);
  const viewSlopes = tangents(views);
  const visitorSlopes = tangents(visitors);

  // Keep the two curves ordered even where their counts meet. Bézier handles
  // sit one third of a bucket either side of each sample.
  points.forEach((point, index) => {
    const difference = Math.abs(viewSlopes[index] - visitorSlopes[index]);
    const limit = 3 * (point.pageViews - point.uniqueVisitors);
    if (difference > limit) {
      viewSlopes[index] *= limit / difference;
      visitorSlopes[index] *= limit / difference;
    }
  });

  function path(values: number[], slopes: number[]) {
    if (!values.length) return "";
    const width = 100 / Math.max(1, values.length - 1);
    const y = (value: number) => 100 * (1 - value / ceiling);
    const segments = [`M 0 ${y(values[0])}`];
    for (let index = 1; index < values.length; index++) {
      const first = y(values[index - 1] + slopes[index - 1] / 3);
      const second = y(values[index] - slopes[index] / 3);
      segments.push(`C ${(index - 2 / 3) * width} ${first} ${(index - 1 / 3) * width} ${second} ${index * width} ${y(values[index])}`);
    }
    return segments.join(" ");
  }

  // Sample the same cubic used by the SVG. Its x handles are evenly spaced,
  // so the fractional bucket position is also the Bézier parameter.
  function valueAt(values: number[], slopes: number[], position: number) {
    const i = Math.floor(position);
    const t = position - i;
    if (!t) return values[i];
    const u = 1 - t;
    const a = values[i];
    const b = values[i + 1];
    return u * u * ((1 + 2 * t) * a + t * slopes[i])
      + t * t * ((1 + 2 * u) * b - u * slopes[i + 1]);
  }

  return {
    views: path(views, viewSlopes),
    visitors: path(visitors, visitorSlopes),
    sample(position: number) {
      return {
        pageViews: valueAt(views, viewSlopes, position),
        uniqueVisitors: valueAt(visitors, visitorSlopes, position)
      };
    }
  };
}
