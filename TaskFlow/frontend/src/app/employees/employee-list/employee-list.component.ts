import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';
import { Employee } from '../../shared/models/models';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container-fluid p-4 p-md-5" style="max-width: 1400px;">
      
      <!-- Page Header -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 pb-3 border-bottom" style="border-color: #e2e8f0 !important;">
        <div>
          <h2 class="fw-bold text-dark mb-1">Organization Employee Directory</h2>
          <p class="text-secondary small mb-0">Manage staff members, active designations, and department assignments</p>
        </div>
        <button class="btn btn-ws-primary d-flex align-items-center gap-2 mt-3 mt-md-0" (click)="openCreateModal()">
          <i class="bi bi-person-plus-fill"></i> Add New Employee
        </button>
      </div>

      <!-- Filters Bar -->
      <div class="ws-card p-3 mb-4">
        <div class="row g-3">
          <div class="col-12 col-md-5">
            <div class="input-group">
              <span class="input-group-text bg-light text-muted border-end-0"><i class="bi bi-search"></i></span>
              <input 
                type="text" 
                class="form-control border-start-0" 
                placeholder="Search by name or email address..."
                [value]="searchQuery()"
                (input)="onSearchInput($event)"
              />
            </div>
          </div>
          <div class="col-6 col-md-3">
            <select class="form-select" [value]="selectedDepartment()" (change)="onDepartmentChange($event)">
              <option value="">All Departments</option>
              <option value="1">IT</option>
              <option value="2">HR</option>
              <option value="3">Finance</option>
              <option value="4">Operations</option>
            </select>
          </div>
          <div class="col-6 col-md-3">
            <select class="form-select" [value]="selectedStatus()" (change)="onStatusChange($event)">
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div class="col-12 col-md-1 text-end">
            <button class="btn btn-ws-outline w-100" (click)="resetFilters()" title="Reset Filters">
              <i class="bi bi-arrow-counterclockwise"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Employees Directory Table -->
      <div class="ws-card p-4">
        @if (loading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-dark" role="status"></div>
            <p class="text-secondary small mt-2">Loading directory...</p>
          </div>
        } @else if (employees().length === 0) {
          <div class="text-center py-5">
            <i class="bi bi-people text-muted fs-1 mb-2 d-block"></i>
            <h6 class="text-dark fw-bold">No employees found</h6>
            <p class="text-secondary small">Adjust search parameters or add a new record.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="ws-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Employee Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (emp of employees(); track emp.id) {
                  <tr>
                    <td class="fw-bold text-dark">{{ emp.name }}</td>
                    <td class="text-secondary">{{ emp.email }}</td>
                    <td><span class="badge bg-light text-dark border fw-semibold micro">{{ emp.departmentName }}</span></td>
                    <td class="text-dark font-medium">{{ emp.designation }}</td>
                    <td class="text-secondary">{{ emp.joiningDate | date:'mediumDate' }}</td>
                    <td>
                      <span class="badge-ws" [ngClass]="emp.isActive ? 'bg-success text-white' : 'bg-secondary text-white'">
                        {{ emp.isActive ? 'Active' : 'Inactive' }}
                      </span>
                    </td>
                    <td class="text-end">
                      <div class="btn-group btn-group-sm">
                        <button class="btn btn-ws-outline px-2 py-1" (click)="openEditModal(emp)" title="Edit Employee">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-ws-outline text-danger px-2 py-1" (click)="confirmDelete(emp)" title="Delete Employee">
                          <i class="bi bi-trash"></i>
                        </button>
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

    <!-- Employee Form Modal -->
    @if (showModal()) {
      <div class="modal fade show d-block" tabindex="-1" style="background: rgba(0,0,0,0.4); backdrop-filter: blur(2px);">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content ws-card border-0 p-3">
            <div class="modal-header border-bottom pb-2">
              <h5 class="modal-title fw-bold text-dark">
                {{ isEditing() ? 'Edit Employee Record' : 'Create Employee Record' }}
              </h5>
              <button type="button" class="btn-close" (click)="closeModal()"></button>
            </div>
            <form [formGroup]="empForm" (ngSubmit)="saveEmployee()">
              <div class="modal-body py-3">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Full Name</label>
                  <input type="text" formControlName="name" class="form-control" placeholder="Rahul Sharma" />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Email Address</label>
                  <input type="email" formControlName="email" class="form-control" placeholder="rahul@worksync.com" />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Phone Number</label>
                  <input type="text" formControlName="phone" class="form-control" placeholder="+91 9876543210" />
                </div>
                <div class="row g-3 mb-3">
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Department</label>
                    <select formControlName="departmentId" class="form-select">
                      <option [value]="1">IT</option>
                      <option [value]="2">HR</option>
                      <option [value]="3">Finance</option>
                      <option [value]="4">Operations</option>
                    </select>
                  </div>
                  <div class="col-6">
                    <label class="form-label small fw-semibold text-dark">Designation</label>
                    <input type="text" formControlName="designation" class="form-control" placeholder="Senior Engineer" />
                  </div>
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-dark">Joining Date</label>
                  <input type="date" formControlName="joiningDate" class="form-control" />
                </div>
                @if (!isEditing()) {
                  <div class="p-3 bg-light rounded border mb-3" style="border-color: #e2e8f0 !important;">
                    <h6 class="fw-bold text-dark mb-2 small"><i class="bi bi-shield-lock me-1"></i> Account Credentials</h6>
                    <div class="row g-2">
                      <div class="col-6">
                        <label class="form-label micro text-muted">Login Username</label>
                        <input type="text" formControlName="username" class="form-control form-control-sm" placeholder="e.g. rahul" />
                      </div>
                      <div class="col-6">
                        <label class="form-label micro text-muted">Initial Password</label>
                        <input type="password" formControlName="password" class="form-control form-control-sm" placeholder="Default: Employee@123" />
                      </div>
                    </div>
                  </div>
                }
                @if (isEditing()) {
                  <div class="form-check form-switch mb-3">
                    <input class="form-check-input" type="checkbox" formControlName="isActive" id="isActiveCheck">
                    <label class="form-check-label text-dark fw-semibold small" for="isActiveCheck">Active Employee Record</label>
                  </div>
                }
              </div>
              <div class="modal-footer border-top pt-2">
                <button type="button" class="btn btn-ws-outline" (click)="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-ws-primary" [disabled]="saving() || empForm.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Save Record
                </button>
              </div>
            </form>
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
export class EmployeeListComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  employees = signal<Employee[]>([]);
  loading = signal(true);
  saving = signal(false);

  searchQuery = signal('');
  selectedDepartment = signal('');
  selectedStatus = signal('');

  showModal = signal(false);
  isEditing = signal(false);
  editingEmployeeId = signal<number | null>(null);

  empForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    departmentId: [1, Validators.required],
    designation: ['', Validators.required],
    joiningDate: [new Date().toISOString().substring(0, 10), Validators.required],
    username: [''],
    password: [''],
    isActive: [true]
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading.set(true);
    const dept = this.selectedDepartment() ? parseInt(this.selectedDepartment()) : undefined;
    const active = this.selectedStatus() ? this.selectedStatus() === 'true' : undefined;

    this.employeeService.getAll(this.searchQuery(), dept, active).subscribe({
      next: (res) => {
        this.employees.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.loadEmployees();
  }

  onDepartmentChange(event: Event): void {
    this.selectedDepartment.set((event.target as HTMLSelectElement).value);
    this.loadEmployees();
  }

  onStatusChange(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
    this.loadEmployees();
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedDepartment.set('');
    this.selectedStatus.set('');
    this.loadEmployees();
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingEmployeeId.set(null);
    this.empForm.reset({
      name: '',
      email: '',
      phone: '',
      departmentId: 1,
      designation: '',
      joiningDate: new Date().toISOString().substring(0, 10),
      username: '',
      password: '',
      isActive: true
    });
    this.showModal.set(true);
  }

  openEditModal(emp: Employee): void {
    this.isEditing.set(true);
    this.editingEmployeeId.set(emp.id);
    this.empForm.patchValue({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      departmentId: emp.departmentId,
      designation: emp.designation,
      joiningDate: emp.joiningDate ? emp.joiningDate.substring(0, 10) : new Date().toISOString().substring(0, 10),
      isActive: emp.isActive
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveEmployee(): void {
    if (this.empForm.invalid) return;

    this.saving.set(true);
    const formVal = { ...this.empForm.value };
    if (typeof formVal.departmentId === 'string') {
      formVal.departmentId = parseInt(formVal.departmentId, 10);
    }

    if (this.isEditing() && this.editingEmployeeId()) {
      this.employeeService.update(this.editingEmployeeId()!, formVal).subscribe({
        next: () => {
          this.saving.set(false);
          this.toastService.showSuccess('Employee record updated successfully!');
          this.closeModal();
          this.loadEmployees();
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.showError(err.error?.message || 'Failed to update employee.');
        }
      });
    } else {
      this.employeeService.create(formVal).subscribe({
        next: () => {
          this.saving.set(false);
          this.toastService.showSuccess('Employee record created successfully!');
          this.closeModal();
          this.loadEmployees();
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.showError(err.error?.message || 'Failed to create employee.');
        }
      });
    }
  }

  confirmDelete(emp: Employee): void {
    if (confirm(`Are you sure you want to delete ${emp.name}?`)) {
      this.employeeService.delete(emp.id).subscribe({
        next: () => {
          this.toastService.showSuccess('Employee deleted successfully.');
          this.loadEmployees();
        },
        error: () => this.toastService.showError('Failed to delete employee.')
      });
    }
  }
}
