import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateTaskRequest, TaskActivity, TaskItem, TaskItemStatus, TaskPriority, UpdateTaskRequest } from '../../shared/models/models';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tasks`;

  getAll(search?: string, status?: TaskItemStatus, priority?: TaskPriority, assignedTo?: number, dueDate?: string): Observable<TaskItem[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    if (priority) params = params.set('priority', priority);
    if (assignedTo) params = params.set('assignedTo', assignedTo.toString());
    if (dueDate) params = params.set('dueDate', dueDate);

    return this.http.get<TaskItem[]>(this.apiUrl, { params });
  }

  getById(id: number): Observable<TaskItem> {
    return this.http.get<TaskItem>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateTaskRequest): Observable<TaskItem> {
    return this.http.post<TaskItem>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateTaskRequest): Observable<TaskItem> {
    return this.http.put<TaskItem>(`${this.apiUrl}/${id}`, dto);
  }

  updateStatus(id: number, status: TaskItemStatus): Observable<TaskItem> {
    return this.http.patch<TaskItem>(`${this.apiUrl}/${id}/status`, { status });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getActivities(taskId: number): Observable<TaskActivity[]> {
    return this.http.get<TaskActivity[]>(`${this.apiUrl}/${taskId}/activities`);
  }
}
