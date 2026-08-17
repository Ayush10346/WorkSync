export type UserRole = 'ADMIN' | 'EMPLOYEE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskItemStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  employeeId?: number | null;
  createdAt: string;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  phone: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  joiningDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  phone: string;
  departmentId: number;
  designation: string;
  joiningDate: string;
}

export interface UpdateEmployeeRequest {
  name: string;
  email: string;
  phone: string;
  departmentId: number;
  designation: string;
  joiningDate: string;
  isActive: boolean;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskItemStatus;
  dueDate: string;
  isOverdue: boolean;
  assignedTo: number;
  assignedEmployeeName: string;
  createdBy: number;
  creatorUsername: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskItemStatus;
  dueDate: string;
  assignedTo: number;
}

export interface UpdateTaskRequest {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskItemStatus;
  dueDate: string;
  assignedTo: number;
}

export interface TaskActivity {
  id: number;
  taskId: number;
  action: string;
  performedBy: number;
  performedByUsername: string;
  timestamp: string;
}

export interface DashboardSummary {
  totalEmployees: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  recentTasks: TaskItem[];
  recentActivity: TaskActivity[];
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  userId: number;
  username: string;
  role: UserRole;
  employeeId?: number | null;
}
