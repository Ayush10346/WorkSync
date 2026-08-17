import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { UserRole } from '../../shared/models/models';

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    const userRole = authService.getRole();
    if (userRole && allowedRoles.includes(userRole)) {
      return true;
    }

    toastService.showError("Access Denied: You don't have access to this page.");
    return router.createUrlTree(['/dashboard']);
  };
};
