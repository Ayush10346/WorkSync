import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../core/services/dashboard.service';
import { DashboardSummary, TaskActivity, TaskItem } from '../shared/models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container-fluid p-4 p-md-5" style="max-width: 1400px;">
      
      <!-- Page Header -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 pb-3 border-bottom" style="border-color: #e2e8f0 !important;">
        <div>
          <h2 class="fw-bold text-dark mb-1">Response & Operations Dashboard</h2>
          <p class="text-secondary small mb-0">Real-time task tracking, staff productivity, and system execution status</p>
        </div>
        <div class="d-flex gap-2 mt-3 mt-md-0">
          <a routerLink="/tasks" class="btn btn-ws-outline text-dark d-flex align-items-center gap-1">
            <i class="bi bi-list-task"></i> View Task Board
          </a>
          <a routerLink="/tasks" class="btn btn-ws-primary d-flex align-items-center gap-1">
            <i class="bi bi-plus-lg"></i> Manage Tasks
          </a>
        </div>
      </div>

      @if (loading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-dark" role="status"></div>
          <p class="text-secondary small mt-2">Loading performance metrics...</p>
        </div>
      } @else {
        <!-- Key Metrics Cards (Grid) -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-sm-6 col-lg-2-4">
            <div class="ws-card p-3 h-100 border-start border-4 border-dark">
              <div class="text-muted small fw-semibold text-uppercase">Total Tasks</div>
              <div class="fs-2 fw-bold text-dark my-1">{{ summary()?.totalTasks || 0 }}</div>
              <div class="text-secondary micro"><i class="bi bi-layers me-1"></i> Global count</div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-lg-2-4">
            <div class="ws-card p-3 h-100 border-start border-4 border-warning">
              <div class="text-muted small fw-semibold text-uppercase">Pending</div>
              <div class="fs-2 fw-bold text-dark my-1">{{ summary()?.pendingTasks || 0 }}</div>
              <div class="text-secondary micro"><i class="bi bi-hourglass-split me-1"></i> Awaiting execution</div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-lg-2-4">
            <div class="ws-card p-3 h-100 border-start border-4 border-info">
              <div class="text-muted small fw-semibold text-uppercase">In Progress</div>
              <div class="fs-2 fw-bold text-dark my-1">{{ summary()?.inProgressTasks || 0 }}</div>
              <div class="text-secondary micro"><i class="bi bi-arrow-repeat me-1"></i> Actively undergoing</div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-lg-2-4">
            <div class="ws-card p-3 h-100 border-start border-4 border-success">
              <div class="text-muted small fw-semibold text-uppercase">Completed</div>
              <div class="fs-2 fw-bold text-dark my-1">{{ summary()?.completedTasks || 0 }}</div>
              <div class="text-secondary micro"><i class="bi bi-check-circle me-1"></i> Fully resolved</div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-lg-2-4">
            <div class="ws-card p-3 h-100 border-start border-4 border-danger">
              <div class="text-muted small fw-semibold text-uppercase">Overdue</div>
              <div class="fs-2 fw-bold text-danger my-1">{{ summary()?.overdueTasks || 0 }}</div>
              <div class="text-danger micro"><i class="bi bi-exclamation-triangle-fill me-1"></i> Passed due deadline</div>
            </div>
          </div>
        </div>

        <!-- Task Status Breakdown Bar -->
        <div class="ws-card p-4 mb-4">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="fw-bold text-dark mb-0"><i class="bi bi-bar-chart-fill text-muted me-2"></i>Task Execution Breakdown</h6>
            <small class="text-muted">Total: {{ summary()?.totalTasks || 0 }} items</small>
          </div>
          <div class="progress rounded-pill mb-3" style="height: 12px; background-color: #f1f5f9;">
            <div 
              class="progress-bar bg-warning" 
              [style.width.%]="getPercentage(summary()?.pendingTasks || 0)"
              title="Pending"
            ></div>
            <div 
              class="progress-bar bg-info" 
              [style.width.%]="getPercentage(summary()?.inProgressTasks || 0)"
              title="In Progress"
            ></div>
            <div 
              class="progress-bar bg-success" 
              [style.width.%]="getPercentage(summary()?.completedTasks || 0)"
              title="Completed"
            ></div>
          </div>
          <div class="d-flex flex-wrap gap-4 small text-secondary">
            <span class="d-flex align-items-center gap-2">
              <span class="rounded-circle bg-warning d-inline-block" style="width: 10px; height: 10px;"></span>
              Pending ({{ summary()?.pendingTasks }})
            </span>
            <span class="d-flex align-items-center gap-2">
              <span class="rounded-circle bg-info d-inline-block" style="width: 10px; height: 10px;"></span>
              In Progress ({{ summary()?.inProgressTasks }})
            </span>
            <span class="d-flex align-items-center gap-2">
              <span class="rounded-circle bg-success d-inline-block" style="width: 10px; height: 10px;"></span>
              Completed ({{ summary()?.completedTasks }})
            </span>
          </div>
        </div>

        <!-- Tables & Streams Split -->
        <div class="row g-4">
          <!-- Recent Tasks Table -->
          <div class="col-12 col-lg-8">
            <div class="ws-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <h6 class="fw-bold text-dark mb-0">Recent Work Items</h6>
                <a routerLink="/tasks" class="btn btn-ws-outline btn-sm">View All Board</a>
              </div>
              <div class="table-responsive">
                <table class="ws-table align-middle">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Assigned To</th>
                      <th>Priority</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (task of recentTasks(); track task.id) {
                      <tr>
                        <td class="fw-bold text-dark">{{ task.title }}</td>
                        <td class="text-secondary">{{ task.assignedEmployeeName }}</td>
                        <td>
                          <span class="badge-ws" [ngClass]="{
                            'bg-danger text-white': task.priority === 'CRITICAL',
                            'bg-warning text-dark': task.priority === 'HIGH',
                            'bg-primary text-white': task.priority === 'MEDIUM',
                            'bg-secondary text-white': task.priority === 'LOW'
                          }">{{ task.priority }}</span>
                        </td>
                        <td>
                          <span class="badge-ws" [ngClass]="{
                            'bg-success text-white': task.status === 'COMPLETED',
                            'bg-info text-dark': task.status === 'IN_PROGRESS',
                            'bg-warning text-dark': task.status === 'PENDING'
                          }">{{ task.status }}</span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Activity Stream -->
          <div class="col-12 col-lg-4">
            <div class="ws-card p-4 h-100">
              <div class="mb-3 pb-2 border-bottom">
                <h6 class="fw-bold text-dark mb-0">System Activity Stream</h6>
              </div>
              @if (activities().length === 0) {
                <p class="text-muted small">No recent system logs.</p>
              } @else {
                <div class="d-flex flex-column gap-3">
                  @for (act of activities(); track act.id) {
                    <div class="p-3 bg-light rounded border" style="border-color: #f1f5f9 !important;">
                      <div class="fw-semibold text-dark small">
                        <span class="text-primary fw-bold">{{ act.performedByUsername }}</span> {{ act.action }}
                      </div>
                      <div class="text-muted micro mt-1">
                        <i class="bi bi-clock me-1"></i> {{ act.timestamp | date:'medium' }}
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .col-lg-2-4 {
      flex: 0 0 auto;
      width: 20%;
    }
    @media (max-width: 991px) {
      .col-lg-2-4 {
        width: 50%;
      }
    }
    @media (max-width: 575px) {
      .col-lg-2-4 {
        width: 100%;
      }
    }
    .micro {
      font-size: 0.75rem;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  summary = signal<DashboardSummary | null>(null);
  recentTasks = signal<TaskItem[]>([]);
  activities = signal<TaskActivity[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe({
      next: (res) => {
        this.summary.set(res);
        this.recentTasks.set(res.recentTasks);
        this.activities.set(res.recentActivity || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  getPercentage(val: number): number {
    const total = this.summary()?.totalTasks || 1;
    return Math.round((val / total) * 100);
  }
}
