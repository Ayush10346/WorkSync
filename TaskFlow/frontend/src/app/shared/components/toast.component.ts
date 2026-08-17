import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" style="z-index: 1100;">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast show align-items-center text-white bg-{{ toast.type }} border-0 shadow mb-2" role="alert">
          <div class="d-flex">
            <div class="toast-body d-flex align-items-center gap-2 fs-6">
              @if (toast.type === 'success') { <i class="bi bi-check-circle-fill"></i> }
              @if (toast.type === 'danger') { <i class="bi bi-exclamation-triangle-fill"></i> }
              @if (toast.type === 'info') { <i class="bi bi-info-circle-fill"></i> }
              @if (toast.type === 'warning') { <i class="bi bi-exclamation-circle-fill"></i> }
              <span>{{ toast.text }}</span>
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" (click)="toastService.remove(toast.id)"></button>
          </div>
        </div>
      }
    </div>
  `
})
export class ToastComponent {
  toastService = inject(ToastService);
}
