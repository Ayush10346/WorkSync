import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastService = inject(ToastService);
  const token = authService.getToken();

  const isLoginReq = req.url.includes('/auth/login');

  let authReq = req;
  if (token && !isLoginReq) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isLoginReq) {
        toastService.showError('Session expired or unauthorized. Please log in again.');
        authService.logout();
      } else if (error.status === 403) {
        toastService.showError("Forbidden: You don't have permission to perform this action.");
      }
      return throwError(() => error);
    })
  );
};
