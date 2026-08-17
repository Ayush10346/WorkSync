import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-vh-100 d-flex align-items-center justify-content-center py-5 px-3" style="background-color: #f8fafc;">
      <div class="ws-card p-4 p-md-5 w-100 shadow-sm" style="max-width: 440px;">
        
        <!-- Header -->
        <div class="text-center mb-4">
          <div class="d-inline-flex align-items-center justify-content-center bg-dark text-white rounded mb-3" style="width: 44px; height: 44px; font-weight: 800; font-size: 1.3rem; background-color: #991b1b !important;">
            W
          </div>
          <h3 class="fw-bold text-dark mb-1">Work<span style="color: #991b1b;">Sync</span></h3>
          <p class="text-secondary small">Enterprise Employee & Task Operations Portal</p>
        </div>

        <!-- Form -->
        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="mb-3">
            <label for="username" class="form-label small fw-semibold text-dark">Username</label>
            <input 
              id="username"
              type="text" 
              formControlName="username" 
              class="form-control"
              placeholder="e.g. admin or employee"
            />
          </div>

          <div class="mb-4">
            <label for="password" class="form-label small fw-semibold text-dark">Password</label>
            <div class="input-group">
              <input 
                id="password"
                [type]="showPassword() ? 'text' : 'password'" 
                formControlName="password" 
                class="form-control"
                placeholder="Enter password"
              />
              <button 
                type="button" 
                class="btn btn-outline-secondary" 
                (click)="togglePassword()"
              >
                <i class="bi" [ngClass]="showPassword() ? 'bi-eye-slash' : 'bi-eye'"></i>
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            class="btn btn-ws-primary w-100 mb-3 shadow-sm"
            [disabled]="loading() || loginForm.invalid"
          >
            @if (loading()) {
              <span class="spinner-border spinner-border-sm me-2" role="status"></span> Sign in...
            } @else {
              Sign In to WorkSync
            }
          </button>
        </form>

        <!-- Demo Accounts Hint -->
        <div class="mt-4 pt-3 border-top text-center" style="border-color: #e2e8f0 !important;">
          <small class="text-muted fw-semibold d-block mb-2">SYSTEM DEMO ACCOUNTS</small>
          <div class="d-flex justify-content-center gap-2">
            <button class="btn btn-sm btn-ws-outline text-muted micro" (click)="fillCredentials('admin', 'Admin@123')">
              <i class="bi bi-shield-check text-danger me-1"></i> Admin User
            </button>
            <button class="btn btn-sm btn-ws-outline text-muted micro" (click)="fillCredentials('employee', 'Employee@123')">
              <i class="bi bi-person me-1"></i> Employee User
            </button>
          </div>
        </div>

      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  loading = signal(false);
  showPassword = signal(false);

  loginForm: FormGroup = this.fb.group({
    username: ['admin', Validators.required],
    password: ['Admin@123', Validators.required]
  });

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  fillCredentials(user: string, pass: string): void {
    this.loginForm.patchValue({
      username: user,
      password: pass
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;

    this.loading.set(true);
    const { username, password } = this.loginForm.value;

    this.authService.login(username, password).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toastService.showSuccess(`Welcome back, ${res.username}!`);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err.error?.message || 'Invalid username or password.';
        this.toastService.showError(msg);
      }
    });
  }
}
