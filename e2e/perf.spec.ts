import { test, expect } from '@playwright/test';
import { endSession, importWorkbook, launch, newSession } from './helpers';

// Startup baseline: reloads the app N times against the Go server and prints median timings.
// Opt-in, never gates CI (timings vary by machine):  npm run perf
// Numbers are only comparable on the same machine, so compare a before and an after run.
test.skip(!process.env.PERF, 'set PERF=1 (npm run perf) to measure startup');

const RUNS = 9;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

test('startup timings (median of reloads)', async () => {
  const s = newSession();
  try {
    const { page } = await launch(s, { width: 1360, height: 860 });
    await importWorkbook(page, 'Watching_Tracker.xlsx');
    await importWorkbook(page, 'Reading_Tracker.xlsx');

    const fcp: number[] = [];
    const dcl: number[] = [];
    const ready: number[] = [];
    const libReady: number[] = [];
    const heap: number[] = [];
    for (let i = 0; i < RUNS; i++) {
      // the last route is persisted, so land on the dashboard before each reload
      await page.getByRole('button', { name: 'Dashboard', exact: true }).first().click();
      await page.getByText('Total titles').first().waitFor();
      await page.reload();
      await page.getByText('Total titles').first().waitFor();
      await page.waitForFunction(
        () => performance.getEntriesByName('first-contentful-paint').length > 0,
      );
      const m = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        const paint = performance.getEntriesByName('first-contentful-paint')[0];
        return {
          fcp: paint?.startTime ?? 0,
          dcl: nav.domContentLoadedEventEnd,
          ready: performance.now(),
        };
      });
      fcp.push(m.fcp);
      dcl.push(m.dcl);
      ready.push(m.ready);

      const t0 = await page.evaluate(() => performance.now());
      await page.getByRole('button', { name: 'Library', exact: true }).first().click();
      await page.locator('.trow').first().waitFor();
      libReady.push((await page.evaluate(() => performance.now())) - t0);
      heap.push(
        await page.evaluate(
          () =>
            ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
              ?.usedJSHeapSize ?? 0) / 1048576,
        ),
      );
    }
    const line = (k: string, xs: number[], unit = 'ms') =>
      console.log(`PERF ${k.padEnd(34)} ${median(xs).toFixed(1)} ${unit}`);
    console.log(`PERF runs=${RUNS} (median)`);
    line('first contentful paint', fcp);
    line('DOMContentLoaded', dcl);
    line('dashboard ready (Total titles)', ready);
    line('dashboard to library rows', libReady);
    line('JS heap after library', heap, 'MB');
    expect(median(ready)).toBeGreaterThan(0);
  } finally {
    await endSession(s);
  }
});
