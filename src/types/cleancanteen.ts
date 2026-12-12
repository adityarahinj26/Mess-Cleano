export type UserRole = 'student' | 'admin';

export const COMPLAINT_CATEGORIES = [
  'Dirty Tables',
  'Dirty Floors',
  'Overflowing Dustbins',
  'Dirty Washbasins',
  'Food Counter Hygiene',
  'Drinking Water Area',
  'Washroom Cleanliness',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export interface HygieneAiSuggestion {
  visibleIssue: string;
  category: ComplaintCategory;
  location: ComplaintLocation;
  severity: ComplaintSeverity;
  recommendedAction: string;
  description: string;
  summary: string;
}

export const COMPLAINT_LOCATIONS = [
  'Canteen Hall',
  'Mess Area',
  'Kitchen',
  'Dining Tables',
  'Washing Area',
  'Washroom',
  'Other',
] as const;

export type ComplaintLocation = (typeof COMPLAINT_LOCATIONS)[number];

export const COMPLAINT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type ComplaintSeverity = (typeof COMPLAINT_SEVERITIES)[number];

export const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved'] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const CLEANING_STAFF = [
  'Ramesh Kumar (Shift A)',
  'Sunita Devi (Shift A)',
  'Manoj Yadav (Sanitation)',
  'Deepak Verma (Shift B)',
] as const;

export const DEPARTMENTS = [
  'Computer Science (CSE)',
  'Electronics (ECE)',
  'Mechanical (ME)',
  'Civil Engineering (CE)',
  'Biotechnology (BIO)',
  'Information Tech (IT)',
] as const;

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  role: UserRole;
  photoURL?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComplaintRecord {
  complaintId: string;
  userId: string;
  studentName: string;
  studentId: string;
  category: ComplaintCategory;
  location: ComplaintLocation;
  zoneDetail?: string;
  severity: ComplaintSeverity;
  description: string;
  photoURL: string;
  status: ComplaintStatus;
  assignedTo: string;
  managerRemarks: string;
  resolutionPhotoURL: string;
  aiSummary?: string;
  createdAtMs: number;
  updatedAtMs: number;
  resolvedAtMs?: number | null;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  targetRole: 'student' | 'admin';
  complaintId: string;
  title: string;
  message: string;
  type: 'submitted' | 'in_progress' | 'resolved' | 'critical';
  isRead: boolean;
  createdAtMs: number;
}

export type ActiveTab =
  | 'home'
  | 'my-complaints'
  | 'raise'
  | 'profile'
  | 'admin-dashboard'
  | 'admin-manage'
  | 'admin-analytics';
