import { signal, computed } from '@angular/core';

/**
 * Reusable pagination state for client-side paginated lists.
 * Each admin page that loads a sample and paginates client-side can use this.
 */
export function createPaginationState<T>(
  items: () => T[],
  rowsPerPage: number,
) {
  const currentPage = signal(0);

  const totalFilteredPages = computed(() =>
    Math.max(1, Math.ceil(items().length / rowsPerPage)),
  );

  const pagedItems = computed(() => {
    const start = currentPage() * rowsPerPage;
    return items().slice(start, start + rowsPerPage);
  });

  const showingRange = computed(() => {
    const shown = pagedItems().length;
    if (shown === 0) return { start: 0, end: 0 };
    const start = currentPage() * rowsPerPage + 1;
    return { start, end: start + shown - 1 };
  });

  // Sliding window of up to 5 page numbers centered on the current page,
  // clamped so it doesn't run past the start/end of the total page range.
  const visiblePages = computed(() => {
    const total = totalFilteredPages();
    const current = currentPage();
    const windowSize = Math.min(5, total);
    let start = Math.max(0, current - Math.floor(windowSize / 2));
    const end = Math.min(total, start + windowSize);
    start = Math.max(0, end - windowSize);
    return Array.from({ length: end - start }, (_, i) => start + i);
  });

  function goToPage(page: number): void {
    if (page < 0 || page >= totalFilteredPages() || page === currentPage()) return;
    currentPage.set(page);
  }

  function prevPage(): void {
    goToPage(currentPage() - 1);
  }

  function nextPage(): void {
    goToPage(currentPage() + 1);
  }

  function resetPage(): void {
    currentPage.set(0);
  }

  return {
    currentPage,
    totalFilteredPages,
    pagedItems,
    showingRange,
    visiblePages,
    goToPage,
    prevPage,
    nextPage,
    resetPage,
  };
}
