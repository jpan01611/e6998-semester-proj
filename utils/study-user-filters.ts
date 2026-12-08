export type StudyUserMetricFilters = {
  minNavigationEvents: number;
  maxNavigationEvents: number | null;
  minLikes: number;
  maxLikes: number | null;
  minLikeRate: number;
  maxLikeRate: number;
};

type FilterableUser = {
  user_label: string;
  email: string | null;
  navigation_events: number;
  like_events: number;
  like_rate: number | null;
};

export function indexStudyUsers<T extends FilterableUser>(rows: T[]) {
  return rows.map((row) => ({
    row,
    search: `${row.user_label} ${row.email ?? ""}`.toLowerCase(),
    percent: row.like_rate === null ? null : Number((row.like_rate * 100).toFixed(1)),
  }));
}

export function filterStudyUsers<T extends FilterableUser>(
  rows: ReturnType<typeof indexStudyUsers<T>>,
  searchText: string,
  filters: StudyUserMetricFilters,
) {
  const query = searchText.trim().toLowerCase();
  const { minNavigationEvents, maxNavigationEvents, minLikes, maxLikes, minLikeRate, maxLikeRate } = filters;
  const hasRateFilter = minLikeRate > 0 || maxLikeRate < 100;
  const matches: T[] = [];

  for (const { row, search, percent } of rows) {
    if (row.navigation_events < minNavigationEvents || row.like_events < minLikes) continue;
    if (maxNavigationEvents !== null && row.navigation_events > maxNavigationEvents) continue;
    if (maxLikes !== null && row.like_events > maxLikes) continue;
    if (query && !search.includes(query)) continue;
    if (hasRateFilter && (percent === null || percent < minLikeRate || percent > maxLikeRate)) continue;
    matches.push(row);
  }
  return matches;
}
