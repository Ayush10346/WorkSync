import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TaskService } from '../../core/services/task.service';
import { EmployeeService } from '../../core/services/employee.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Employee, TaskActivity, TaskItem, TaskItemStatus, TaskPriority } from '../../shared/models/models';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container-fluid p-4 p-md-5" style="max-width: 1400px;">
      
      <!-- Page Header -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 pb-3 border-bottom" style="border-color: #e2e8f0 !important;">
        <div>
          <h2 class="fw-bold text-dark mb-1">Task Execution Board</h2>
          <p class="text-secondary small mb-0">Track workload distribution, set operational priorities, and audit timelines</p>
        </div>
        @if (authService.isAdmin()) {
          <button class="btn btn-ws-primary d-flex align-items-center gap-2 mt-3 mt-md-0" (click)="openCreateModal()">
            <i class="bi bi-plus-lg"></i> Create Task
          </button>
        }
      </div>

      <!-- Filters & Search Bar -->
      <div class="ws-card p-3 mb-4">
        <div class="row g-3">
          <div class="col-12 col-md-4">
            <div class="input-group">
              <span class="input-group-text bg-light text-muted border-end-0"><i class="bi bi-search"></i></span>
              <input 
                type="text" 
                class="form-control border-start-0" 
                placeholder="Search by title or description..."
                [value]="searchQuery()"
                (input)="onSearchInput($event)"
              />
            </div>
          </div>
          <div class="col-6 col-md-2">
            <select class="form-select" [value]="selectedStatus()" (change)="onStatusFilterChange($event)">
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
          <div class="col-6 col-md-2">
            <select class="form-select" [value]="selectedPriority()" (change)="onPriorityFilterChange($event)">
              <option value="">All Priorities</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
          <div class="col-12 col-md-3">
            <select class="form-select" [value]="selectedEmployee()" (change)="onEmployeeFilterChange($event)">
              <option value="">All Assigned Staff</option>
              @for (emp of employees(); track emp.id) {
                <option [value]="emp.id">{{ emp.name }}</option>
              }
            </select>
          </div>
          <div class="col-12 col-md-1 text-end">
            <button class="btn btn-ws-outline w-100" (click)="resetFilters()" title="Reset Filters">
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Tasks Board Table -->
      <div class="ws-card p-4">
        @if (loading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-dark" role="status"></div>
            <p class="text-secondary small mt-2">Loading tasks...</p>
          </div>
        } @else if (tasks().length === 0) {
          <div class="text-center py-5">
            <i class="bi bi-card-checklist text-muted fs-1 mb-2 d-block"></i>
            <h6 class="text-dark fw-bold">No tasks matching criteria</h6>
            <p class="text-secondary small">Adjust active filters or create a new task.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="ws-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Task Details</th>
                  <th>Assigned To</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (task of tasks(); track task.id) {
                  <tr>
                    <td>
                      <div class="fw-bold text-dark fs-6">
                        {{ task.title }}
                        @if (task.isOverdue) {
                          <span class="badge bg-danger ms-1 micro">OVERDUE</span>
                        }
                      </div>
                      <small class="text-secondary text-truncate d-inline-block" style="max-width: 320px;">
                        {{ task.description }}
                      </small>
                    </td>
                    <td class="text-dark font-medium"><i class="bi bi-person text-muted me-1"></i> {{ task.assignedEmployeeName }}</td>
                    <td>
                      <span class="badge-ws" [ngClass]="{
                        'bg-danger text-white': task.priority === 'CRITICAL',
                        'bg-warning text-dark': task.priority === 'HIGH',
                        'bg-primary text-white': task.priority === 'MEDIUM',
                        'bg-secondary text-white': task.priority === 'LOW'
                      }">{{ task.priority }}</span>
                    </td>
                    <td>
                      @if (canUpdateTaskStatus(task)) {
                        <select 
                          class="form-select form-select-sm d-inline-block w-auto border fw-semibold micro"
                          [value]="task.status"
                          (change)="onStatusChange(task.id, $event)"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                      } @else {
                        <span class="badge-ws" [ngClass]="{
                          'bg-success text-white': task.status === 'COMPLETED',
                          'bg-info text-dark': task.status === 'IN_PROGRESS',
                          'bg-warning text-dark': task.status === 'PENDING'
                        }">{{ task.status }}</span>
                      }
                    </td>
                    <td [ngClass]="{ 'text-danger fw-bold': task.isOverdue, 'text-secondary': !task.isOverdue }">
                      {{ task.dueDate | date:'mediumDate' }}
                    </td>
                    <td class="text-end">
                      <div class="btn-group btn-group-sm">
                        <button class="btn btn-ws-outline px-2 py-1" (click)="openTimelineModal(task)" title="Audit History Timeline">
                          <i class="bi bi-clock-history"></i>
                        </button>
                        @if (authService.isAdmin()) {
                          <button class="btn btn-ws-outline px-2 py-1" (click)="openEditModal(task)" title="Edit Task">
                            <i class="bi bi-pencil"></i>
                          </button>
                          <button class="btn btn-ws-outline text-danger px-2 py-1" (click)="confirmDelete(task)" title="Delete Task">
                            <i class="bi bi-trash"></i>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>

    <!-- Create/Edit Task Modal -->
    @if (showModal()) {
      <div class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.4); backdrop-filter: blur(2px);">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content ws-card border-0 p-3">
            <div class="modal-header border-bottom pb-2">
              <h5 class="modal-title fw-bold text-dark">
                {{ isEditing() ? 'Edit Task Specifications' : 'Create New Work Task' }}
              </h5>
              <button type="button" class="btn-close" (click)="closeModal()"></button>
            </div>
            <form [formGroup]="taskForm" (ngSubmit)="saveTask()">
              <div class="modal-body py-3">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Task Title</label>
                  <input type="text" formControlName="title" class="form-control" placeholder="e.g. Implement OAuth Endpoint" />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Description</label>
                  <textarea formControlName="description" class="form-control" rows="3" placeholder="Provide detailed instructions..."></textarea>
                </div>
                <div class="row g-3 mb-3">
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Priority Level</label>
                    <select formControlName="priority" class="form-select">
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Execution Status</label>
                    <select formControlName="status" class="form-select">
                      <option value="PENDING">PENDING</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                </div>
                <div class="row g-3 mb-3">
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Assigned Staff</label>
                    <select formControlName="assignedTo" class="form-select">
                      @for (emp of employees(); track emp.id) {
                        <option [value]="emp.id">{{ emp.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Target Due Date</label>
                    <input type="date" formControlName="dueDate" class="form-control" />
                  </div>
                </div>
              </div>
              <div class="modal-footer border-top pt-2">
                <button type="button" class="btn btn-ws-outline" (click)="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-ws-primary" [disabled]="saving() || taskForm.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }

    <!-- Activity Timeline Modal -->
    @if (showTimelineModal()) {
      <div class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.4); backdrop-filter: blur(2px);">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content ws-card border-0 p-3">
            <div class="modal-header border-bottom pb-2">
              <h5 class="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                <i class="bi bi-clock-history text-danger"></i> Audit Log Timeline
              </h5>
              <button type="button" class="btn-close" (click)="closeTimelineModal()"></button>
            </div>
            <div class="modal-body py-3">
              <h6 class="fw-bold text-dark mb-3">{{ selectedTaskTitle() }}</h6>
              @if (loadingActivities()) {
                <div class="text-center py-3">
                  <div class="spinner-border spinner-border-sm text-dark"></div>
                </div>
              } @else if (activities().length === 0) {
                <p class="text-secondary small">No audit history entries found.</p>
              } @else {
                <div class="timeline position-relative ps-3 border-start border-2" style="border-color: #cbd5e1 !important;">
                  @for (act of activities(); track act.id) {
                    <div class="mb-3 ms-2 position-relative">
                      <div class="position-absolute bg-dark rounded-circle" style="width: 8px; height: 8px; left: -20px; top: 6px;"></div>
                      <div class="fw-semibold text-dark small">
                        <span class="fw-bold" style="color: #991b1b;">{{ act.performedByUsername }}</span> {{ act.action }}
                      </div>
                      <small class="text-muted micro">{{ act.timestamp | date:'medium' }}</small>
                    </div>
                  }
                </div>
              }
            </div>
            <div class="modal-footer border-top pt-2">
              <button type="button" class="btn btn-ws-outline" (click)="closeTimelineModal()">Close</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .micro {
      font-size: 0.75rem;
    }
  `]
})
export class TaskListComponent implements OnInit {
  private taskService = inject(TaskService);
  private employeeService = inject(EmployeeService);
  authService = inject(AuthService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  tasks = signal<TaskItem[]>([]);
  employees = signal<Employee[]>([]);
  activities = signal<TaskActivity[]>([]);
  
  loading = signal(true);
  saving = signal(false);
  loadingActivities = signal(false);

  searchQuery = signal('');
  selectedStatus = signal('');
  selectedPriority = signal('');
  selectedEmployee = signal('');

  showModal = signal(false);
  isEditing = signal(false);
  editingTaskId = signal<number | null>(null);

  showTimelineModal = signal(false);
  selectedTaskTitle = signal('');

  taskForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    priority: ['MEDIUM', Validators.required],
    status: ['PENDING', Validators.required],
    assignedTo: [null, Validators.required],
    dueDate: [new Date().toISOString().substring(0, 10), Validators.required]
  });

  ngOnInit(): void {
    this.loadEmployees();
    this.loadTasks();
  }

  loadEmployees(): void {
    this.employeeService.getAll().subscribe({
      next: (res) => this.employees.set(res)
    });
  }

  loadTasks(): void {
    this.loading.set(true);
    const status = this.selectedStatus() ? (this.selectedStatus() as TaskItemStatus) : undefined;
    const priority = this.selectedPriority() ? (this.selectedPriority() as TaskPriority) : undefined;
    const assignedTo = this.selectedEmployee() ? parseInt(this.selectedEmployee()) : undefined;

    this.taskService.getAll(this.searchQuery(), status, priority, assignedTo).subscribe({
      next: (res) => {
        this.tasks.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  canUpdateTaskStatus(task: TaskItem): boolean {
    if (this.authService.isAdmin()) return true;
    const user = this.authService.currentUser();
    return user?.employeeId === task.assignedTo;
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.loadTasks();
  }

  onStatusFilterChange(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
    this.loadTasks();
  }

  onPriorityFilterChange(event: Event): void {
    this.selectedPriority.set((event.target as HTMLSelectElement).value);
    this.loadTasks();
  }

  onEmployeeFilterChange(event: Event): void {
    this.selectedEmployee.set((event.target as HTMLSelectElement).value);
    this.loadTasks();
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('');
    this.selectedPriority.set('');
    this.selectedEmployee.set('');
    this.loadTasks();
  }

  onStatusChange(taskId: number, event: Event): void {
    const newStatus = (event.target as HTMLSelectElement).value as TaskItemStatus;
    this.taskService.updateStatus(taskId, newStatus).subscribe({
      next: () => {
        this.toastService.showSuccess(`Task status updated to ${newStatus}`);
        this.loadTasks();
      },
      error: (err) => {
        this.toastService.showError(err.error?.message || 'Failed to update task status.');
        this.loadTasks();
      }
    });
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingTaskId.set(null);
    const firstEmp = this.employees()[0]?.id || null;

    this.taskForm.reset({
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'PENDING',
      assignedTo: firstEmp,
      dueDate: new Date().toISOString().substring(0, 10)
    });
    this.showModal.set(true);
  }

  openEditModal(task: TaskItem): void {
    this.isEditing.set(true);
    this.editingTaskId.set(task.id);
    this.taskForm.patchValue({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      assignedTo: task.assignedTo,
      dueDate: task.dueDate ? task.dueDate.substring(0, 10) : new Date().toISOString().substring(0, 10)
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveTask(): void {
    if (this.taskForm.invalid) return;

    this.saving.set(true);
    const formVal = { ...this.taskForm.value };
    if (typeof formVal.assignedTo === 'string') {
      formVal.assignedTo = parseInt(formVal.assignedTo, 10);
    }

    if (this.isEditing() && this.editingTaskId()) {
      this.taskService.update(this.editingTaskId()!, formVal).subscribe({
        next: () => {
          this.saving.set(false);
          this.toastService.showSuccess('Task updated successfully!');
          this.closeModal();
          this.loadTasks();
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.showError(err.error?.message || 'Failed to update task.');
        }
      });
    } else {
      this.taskService.create(formVal).subscribe({
        next: () => {
          this.saving.set(false);
          this.toastService.showSuccess('Task created successfully!');
          this.closeModal();
          this.loadTasks();
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.showError(err.error?.message || 'Failed to create task.');
        }
      });
    }
  }

  confirmDelete(task: TaskItem): void {
    if (confirm(`Are you sure you want to delete "${task.title}"?`)) {
      this.taskService.delete(task.id).subscribe({
        next: () => {
          this.toastService.showSuccess('Task deleted successfully.');
          this.loadTasks();
        },
        error: () => this.toastService.showError('Failed to delete task.')
      });
    }
  }

  openTimelineModal(task: TaskItem): void {
    this.selectedTaskTitle.set(task.title);
    this.showTimelineModal.set(true);
    this.loadingActivities.set(true);

    this.taskService.getActivities(task.id).subscribe({
      next: (res) => {
        this.activities.set(res);
        this.loadingActivities.set(false);
      },
      error: () => this.loadingActivities.set(false)
    });
  }

  closeTimelineModal(): void {
    this.showTimelineModal.set(false);
  }
}
