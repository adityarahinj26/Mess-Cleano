import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import type {
  AppNotification,
  ComplaintCategory,
  ComplaintLocation,
  ComplaintRecord,
  ComplaintSeverity,
  ComplaintStatus,
} from '../types/cleancanteen';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number') {
    return val;
  }
  return Date.now();
}

function mapComplaintDoc(data: DocumentData): ComplaintRecord {
  return {
    complaintId: String(data.complaintId || ''),
    userId: String(data.userId || ''),
    studentName: String(data.studentName || 'Student'),
    studentId: String(data.studentId || ''),
    category: (data.category as ComplaintCategory) || 'Other',
    location: (data.location as ComplaintLocation) || 'Canteen Hall',
    zoneDetail: typeof data.zoneDetail === 'string' ? data.zoneDetail : '',
    severity: (data.severity as ComplaintSeverity) || 'Medium',
    description: String(data.description || ''),
    photoURL: String(data.photoURL || ''),
    status: (data.status as ComplaintStatus) || 'Pending',
    assignedTo: String(data.assignedTo || ''),
    managerRemarks: String(data.managerRemarks || ''),
    resolutionPhotoURL: String(data.resolutionPhotoURL || ''),
    aiSummary: typeof data.aiSummary === 'string' ? data.aiSummary : '',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    resolvedAtMs: data.resolvedAt ? toMillis(data.resolvedAt) : null,
  };
}

function mapNotificationDoc(data: DocumentData): AppNotification {
  return {
    notificationId: String(data.notificationId || ''),
    userId: String(data.userId || ''),
    targetRole: data.targetRole === 'admin' ? 'admin' : 'student',
    complaintId: String(data.complaintId || ''),
    title: String(data.title || 'Update'),
    message: String(data.message || ''),
    type: (data.type as AppNotification['type']) || 'submitted',
    isRead: Boolean(data.isRead),
    createdAtMs: toMillis(data.createdAt),
  };
}

export interface SubmitComplaintInput {
  category: ComplaintCategory;
  location: ComplaintLocation;
  zoneDetail?: string;
  severity: ComplaintSeverity;
  description: string;
  photoURL: string;
  aiSummary?: string;
}

export interface AdminUpdateComplaintInput {
  complaint: ComplaintRecord;
  status: ComplaintStatus;
  assignedTo: string;
  managerRemarks: string;
  resolutionPhotoURL?: string;
}

export function useCleanCanteenData() {
  const { authReady, firebaseUser, userProfile } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);
  const [loadingNotifications, setLoadingNotifications] = useState(true);

  const uid = firebaseUser?.uid || null;
  const isAdmin = userProfile?.role === 'admin';

  // Real-time Firestore listener for complaints
  useEffect(() => {
    if (!authReady || !uid || !userProfile) {
      setComplaints([]);
      setLoadingComplaints(false);
      return;
    }

    setLoadingComplaints(true);
    const complaintsRef = collection(db, 'complaints');
    const q = isAdmin
      ? query(complaintsRef, orderBy('createdAt', 'desc'), limit(150))
      : query(complaintsRef, where('userId', '==', uid), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => mapComplaintDoc(d.data()));
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setComplaints(rows);
        setLoadingComplaints(false);
      },
      (error) => {
        setLoadingComplaints(false);
        handleFirestoreError(error, OperationType.LIST, 'complaints');
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAdmin, userProfile]);

  // Real-time Firestore listener for notifications
  useEffect(() => {
    if (!authReady || !uid || !userProfile) {
      setNotifications([]);
      setLoadingNotifications(false);
      return;
    }

    setLoadingNotifications(true);
    const notifRef = collection(db, 'notifications');
    const q = isAdmin
      ? query(notifRef, where('targetRole', '==', 'admin'), limit(50))
      : query(notifRef, where('userId', '==', uid), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => mapNotificationDoc(d.data()));
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(rows);
        setLoadingNotifications(false);
      },
      (error) => {
        setLoadingNotifications(false);
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAdmin, userProfile]);

  const submitComplaint = async (input: SubmitComplaintInput): Promise<string> => {
    if (!firebaseUser || !userProfile) {
      throw new Error('You must be signed in to submit a complaint.');
    }

    const codeNum = Math.floor(2051 + (Date.now() % 7900));
    const complaintId = `CC-${codeNum}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const complaintRef = doc(db, 'complaints', complaintId);

    const payload: Record<string, unknown> = {
      complaintId,
      userId: firebaseUser.uid,
      studentName: userProfile.fullName.slice(0, 80),
      studentId: userProfile.studentId.slice(0, 32),
      category: input.category,
      location: input.location,
      severity: input.severity,
      description: input.description.trim().slice(0, 1000),
      photoURL: input.photoURL.slice(0, 2048),
      status: 'Pending',
      assignedTo: '',
      managerRemarks: '',
      resolutionPhotoURL: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (input.zoneDetail && input.zoneDetail.trim().length > 0) {
      payload.zoneDetail = input.zoneDetail.trim().slice(0, 80);
    }
    if (input.aiSummary && input.aiSummary.trim().length > 0) {
      payload.aiSummary = input.aiSummary.trim().slice(0, 300);
    }

    const studentNotifId = `notif_s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const adminNotifId = `notif_a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const batch = writeBatch(db);
    batch.set(complaintRef, payload);

    batch.set(doc(db, 'notifications', studentNotifId), {
      notificationId: studentNotifId,
      userId: firebaseUser.uid,
      targetRole: 'student',
      complaintId,
      title: 'Complaint Submitted',
      message: `Report #${complaintId} (${input.category} at ${input.location}) is now queued for cleanup.`,
      type: 'submitted',
      isRead: false,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', adminNotifId), {
      notificationId: adminNotifId,
      userId: 'admin',
      targetRole: 'admin',
      complaintId,
      title: input.severity === 'Critical' ? 'Critical Hygiene Alert' : 'New Hygiene Complaint',
      message: `${userProfile.fullName} reported ${input.category} at ${input.location} (#${complaintId}).`,
      type: input.severity === 'Critical' ? 'critical' : 'submitted',
      isRead: false,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return complaintId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `complaints/${complaintId}`);
    }
  };

  const adminUpdateComplaint = async (input: AdminUpdateComplaintInput): Promise<void> => {
    if (!firebaseUser || !isAdmin) {
      throw new Error('Only authorized canteen administrators can update complaints.');
    }

    const { complaint, status, assignedTo, managerRemarks, resolutionPhotoURL } = input;
    const complaintRef = doc(db, 'complaints', complaint.complaintId);

    const updates: Record<string, unknown> = {
      status,
      assignedTo: assignedTo.trim().slice(0, 80),
      managerRemarks: managerRemarks.trim().slice(0, 1000),
      resolutionPhotoURL: (resolutionPhotoURL ?? complaint.resolutionPhotoURL ?? '').slice(0, 2048),
      updatedAt: serverTimestamp(),
    };

    if (status === 'Resolved') {
      updates.resolvedAt = serverTimestamp();
    }

    const batch = writeBatch(db);
    batch.update(complaintRef, updates);

    if (status === 'In Progress' || status === 'Resolved') {
      const notifId = `notif_u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      batch.set(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        userId: complaint.userId,
        targetRole: 'student',
        complaintId: complaint.complaintId,
        title: status === 'Resolved' ? 'Complaint Resolved' : 'Cleanup In Progress',
        message:
          status === 'Resolved'
            ? `#${complaint.complaintId} (${complaint.category}) has been cleaned and verified.`
            : `${assignedTo || 'Cleaning staff'} has been assigned to #${complaint.complaintId}.`,
        type: status === 'Resolved' ? 'resolved' : 'in_progress',
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `complaints/${complaint.complaintId}`);
    }
  };

  const markNotificationRead = async (notificationId: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  };

  const markAllNotificationsRead = async (): Promise<void> => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.slice(0, 25).forEach((n) => {
      batch.update(doc(db, 'notifications', n.notificationId), { isRead: true });
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  return {
    complaints,
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
    loadingComplaints,
    loadingNotifications,
    submitComplaint,
    adminUpdateComplaint,
    markNotificationRead,
    markAllNotificationsRead,
  };
}
