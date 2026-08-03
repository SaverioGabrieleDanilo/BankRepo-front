import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TransactionService } from '../../../../core/transaction/services/transaction.service';

export const transferDataGuard: CanActivateFn = () => {
  const transactionService = inject(TransactionService);
  const router = inject(Router);

  const data = transactionService.transferData();

  if (data !== null) {
    return true;
  }

  return router.createUrlTree(['/transfer/data']);
};
