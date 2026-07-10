import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TransferStateService } from '../services/transfer-state.service';

export const transferDataGuard: CanActivateFn = () => {
  // Inject the state service and the Router
  const transferState = inject(TransferStateService);
  const router = inject(Router);

  // Read the current value of the Signal
  const data = transferState.transferData();

  // If data exists (user completed step 1), allow navigation
  if (data !== null) {
    return true;
  }

  // If data is missing (user typed URL manually), redirect to step 1
  return router.createUrlTree(['/transfer/data']);
};