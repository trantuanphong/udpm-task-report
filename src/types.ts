export enum UserRole {
  LECTURER = 'lecturer',
  HEAD = 'head'
}

export enum WorkStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export enum LogAction {
  CREATE = 'create',
  UPDATE = 'update',
  APPROVE = 'approve',
  REJECT = 'reject'
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
}

export interface WorkMember {
  email: string;
  name: string;
  initialHours: number;
  approvedHours: number;
}

export interface WorkClaim {
  id: string;
  reporterId: string;
  reporterEmail: string;
  reporterName: string;
  title: string;
  description: string;
  category: string;
  month: string; // YYYY-MM
  status: WorkStatus;
  totalHours: number;
  memberEmails: string[];
  members: WorkMember[];
  headNote?: string;
  approvedAt?: any; // Firestore Timestamp
  approvedBy?: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
}

export interface WorkHistoryLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: LogAction | string;
  timestamp: any; // Firestore Timestamp
  details: string;
}
