import { signal } from '@angular/core';

export function createBusySet<T>() {
  const ids = signal<Set<T>>(new Set());

  function isBusy(id: T): boolean {
    return ids().has(id);
  }

  function start(id: T): void {
    ids.update((current) => new Set(current).add(id));
  }

  function stop(id: T): void {
    ids.update((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  return { isBusy, start, stop };
}
