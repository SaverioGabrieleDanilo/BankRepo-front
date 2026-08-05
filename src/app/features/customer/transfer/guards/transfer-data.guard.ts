import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TransactionService } from '../../../../core/transaction/services/transaction.service';

/**
 * Protects /transfer/summary and /transfer/success from being opened directly
 * (bookmark, back/forward, manual URL) without having gone through step 1 first,
 * since those pages read their data from TransactionService.transferData()
 * rather than the URL.
 */
export const transferDataGuard: CanActivateFn = () => {
  const transactionService = inject(TransactionService);
  const router = inject(Router);

  const data = transactionService.transferData();

  if (data !== null) {
    return true;
  }

  return router.createUrlTree(['/transfer/data']);
};
