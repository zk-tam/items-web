import { expect, it } from "vitest";
import { trafficPaths } from "../components/admin/analytics-traffic-paths";

it("keeps the curves within the observed counts and ordered where the two series meet", () => {
  const points = [[0, 0], [20, 5], [9, 9], [9, 9], [13, 12], [2, 0], [0, 0]].map(([pageViews, uniqueVisitors], i) => ({
    start: new Date(i * 3_600_000), pageViews, uniqueVisitors
  }));
  const paths = trafficPaths(points, 20);

  function segments(path: string) {
    return path.split("C ").slice(1).map((command) => command.trim().split(/\s+/).map(Number));
  }

  const views = segments(paths.views);
  const visitors = segments(paths.visitors);
  expect(views).toHaveLength(points.length - 1);
  for (const [index, end] of points.slice(1).entries()) {
    const start = points[index];
    for (const [metric, segment] of [["pageViews", views[index]], ["uniqueVisitors", visitors[index]]] as const) {
      const counts = [segment[1], segment[3], segment[5]].map((y) => 20 * (1 - y / 100));
      for (const value of counts) {
        expect(value).toBeGreaterThanOrEqual(Math.min(start[metric], end[metric]) - 1e-9);
        expect(value).toBeLessThanOrEqual(Math.max(start[metric], end[metric]) + 1e-9);
      }
      expect(counts[2]).toBeCloseTo(end[metric]);
    }
    for (const y of [1, 3, 5]) expect(views[index][y]).toBeLessThanOrEqual(visitors[index][y] + 1e-9);
  }
});

it("places inspection markers on the drawn curves between adjacent buckets", () => {
  const points = [[1, 1], [12, 5], [8, 6], [8, 8]].map(([pageViews, uniqueVisitors], i) => ({
    start: new Date(i * 3_600_000), pageViews, uniqueVisitors
  }));
  const paths = trafficPaths(points, 20);
  for (const [metric, path] of [["pageViews", paths.views], ["uniqueVisitors", paths.visitors]] as const) {
    path.split("C ").slice(1).forEach((segment, i) => {
      const [, y1, , y2, , y3] = segment.trim().split(/\s+/).map(Number);
      const y0 = 100 * (1 - points[i][metric] / 20);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const u = 1 - t;
        const y = u ** 3 * y0 + 3 * u ** 2 * t * y1 + 3 * u * t ** 2 * y2 + t ** 3 * y3;
        expect(paths.sample(i + t)[metric]).toBeCloseTo(20 * (1 - y / 100));
      }
    });
  }
});
