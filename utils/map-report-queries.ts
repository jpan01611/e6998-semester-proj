const MAX_CONCURRENT_REPORT_QUERIES = 4;

export async function mapReportQueries<T, R>(
  items: T[],
  runQuery: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  const pending = items.entries();
  const workers = items.slice(0, MAX_CONCURRENT_REPORT_QUERIES).map(async () => {
    for (const [index, item] of pending) {
      results[index] = await runQuery(item);
    }
  });

  await Promise.all(workers);
  return results;
}
