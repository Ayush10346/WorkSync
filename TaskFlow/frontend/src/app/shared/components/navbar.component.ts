import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    @if (authService.isLoggedIn()) {
      <nav class="navbar navbar-expand-lg navbar-light bg-white border-bottom sticky-top px-4 py-2" style="border-color: #e2e8f0 !important;">
        <div class="container-fluid">
          <!-- Corporate Logo & Brand -->
          <a class="navbar-brand d-flex align-items-center gap-2 me-4" routerLink="/dashboard">
            <div class="bg-dark text-white rounded d-flex align-items-center justify-content-center" style="width: 32px; height: 32px; font-weight: 800; font-size: 1rem; background-color: #991b1b !important;">
              W
            </div>
            <span class="fs-4 fw-bold tracking-tight text-dark mb-0">Work<span style="color: #991b1b;">Sync</span></span>
          </a>

          <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarMain">
            <span class="navbar-toggler-icon"></span>
          </button>

          <div class="collapse navbar-collapse" id="navbarMain">
            <!-- Navigation Links -->
            <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1">
              <li class="nav-item">
                <a class="nav-link px-3 py-2 rounded fw-medium" routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">
                  <i class="bi bi-grid-1x2-fill me-1 small"></i> Dashboard
                </a>
              </li>
              <li class="nav-item">
                <a class="nav-link px-3 py-2 rounded fw-medium" routerLink="/tasks" routerLinkActive="active">
                  <i class="bi bi-check-square-fill me-1 small"></i> Tasks
                </a>
              </li>
              @if (authService.isAdmin()) {
                <li class="nav-item">
                  <a class="nav-link px-3 py-2 rounded fw-medium" routerLink="/employees" routerLinkActive="active">
                    <i class="bi bi-people-fill me-1 small"></i> Employees
                  </a>
                </li>
              }
            </ul>

            <!-- User Info & Logout -->
            <div class="d-flex align-items-center gap-3">
              <div class="text-end d-none d-sm-block pe-2 border-end" style="border-color: #e2e8f0 !important;">
                <div class="fw-bold text-dark small mb-0">{{ user()?.username }}</div>
                <span class="badge bg-light text-secondary border fw-semibold micro">{{ authService.getRole() }}</span>
              </div>

              <button class="btn btn-ws-outline btn-sm d-flex align-items-center gap-1" (click)="logout()">
                <i class="bi bi-box-arrow-right"></i> Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
    }
  `,
  styles: [`
    .nav-link {
      color: #475569 !important;
      font-size: 0.9rem;
      transition: all 0.15s ease;
    }
    .nav-link:hover {
      color: #0f172a !important;
      background-color: #f1f5f9;
    }
    .nav-link.active {
      background-color: #0f172a !important;
      color: #ffffff !important;
    }
    .micro {
      font-size: 0.7rem;
      letter-spacing: 0.05em;
    }
  `]
})
export class NavbarComponent {
  authService = inject(AuthService);
  user = this.authService.currentUser;

  logout(): void {
    this.authService.logout();
  }
}
