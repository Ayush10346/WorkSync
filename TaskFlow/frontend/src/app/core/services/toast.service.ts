import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  type: 'success' | 'danger' | 'info' | 'warning';
  text: string;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  toasts = signal<ToastMessage[]>([]);
  private nextId = 1;

  showSuccess(message: string): void {
    this.addToast('success', message);
  }

  showError(message: string): void {
    this.addToast('danger', message);
  }

  showInfo(message: string): void {
    this.addToast('info', message);
  }

  showWarning(message: string): void {
    this.addToast('warning', message);
  }

  remove(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  private addToast(type: 'success' | 'danger' | 'info' | 'warning', text: string): void {
    const toast: ToastMessage = { id: this.nextId++, type, text };
    this.toasts.update(list => [...list, toast]);

    setTimeout(() => {
      this.remove(toast.id);
    }, 4000);
  }
}
