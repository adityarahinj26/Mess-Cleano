/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminAnalyticsScreen } from './components/AdminAnalyticsScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminManagementScreen } from './components/AdminManagementScreen';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { ComplaintDetailsModal } from './components/ComplaintDetailsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveCameraCapture } from './components/LiveCameraCapture';
import { MyComplaintsScreen } from './components/MyComplaintsScreen';
import { NotificationsPanel } from './components/NotificationsPanel';
import { ProfileSettingsScreen } from './components/ProfileSettingsScreen';
import { SplashScreen } from './components/SplashScreen';
import { StudentDashboard } from './components/StudentDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useCleanCanteenData } from './hooks/useCleanCanteenData';
import type { ActiveTab, ComplaintRecord } from './types/cleancanteen';

const CleanCanteenApp: React.FC = () => {
  const { authReady, firebaseUser, userProfile, activePortal } = useAuth();
  const {
    complaints,
    notifications,
    unreadCount,
    loadingComplaints,
    submitComplaint,
    adminUpdateComplaint,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCleanCanteenData();

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const isAdminMode = userProfile?.role === 'admin' && activePortal === 'admin';

  // Keep activeTab aligned when switching between Student and Admin portals
  useEffect(() => {
    if (!userProfile) return;
    if (isAdminMode) {
      if (activeTab === 'home' || activeTab === 'my-complaints' || activeTab === 'raise') {
        setActiveTab('admin-dashboard');
      }
    } else {
      if (
        activeTab === 'admin-dashboard' ||
        activeTab === 'admin-manage' ||
        activeTab === 'admin-analytics'
      ) {
        setActiveTab('home');
      }
    }
  }, [isAdminMode, userProfile, activeTab]);

  // Keep open ComplaintDetailsModal synced with real-time Firestore updates
  useEffect(() => {
    if (!selectedComplaint) return;
    const latest = complaints.find((c) => c.complaintId === selectedComplaint.complaintId);
    if (latest) {
      setSelectedComplaint(latest);
    }
  }, [complaints, selectedComplaint]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1215] flex flex-col items-center justify-center gap-3 text-[#0F766E] dark:text-[#14B8A6]">
        <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-200">
          Loading CleanCanteen...
        </p>
      </div>
    );
  }

  if (!firebaseUser || !userProfile) {
    if (showSplash) {
      return <SplashScreen onGetStarted={() => setShowSplash(false)} />;
    }
    return <AuthScreen onBackToSplash={() => setShowSplash(true)} />;
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={unreadCount}
        onOpenNotifications={() => setNotifOpen(true)}
      >
        {isAdminMode ? (
          <>
            {activeTab === 'admin-dashboard' && (
              <AdminDashboard
                complaints={complaints}
                loading={loadingComplaints}
                onNavigate={setActiveTab}
                onSelectComplaint={setSelectedComplaint}
              />
            )}
            {activeTab === 'admin-manage' && (
              <AdminManagementScreen
                complaints={complaints}
                loading={loadingComplaints}
                onUpdateComplaint={adminUpdateComplaint}
                onSelectComplaint={setSelectedComplaint}
              />
            )}
            {activeTab === 'admin-analytics' && (
              <AdminAnalyticsScreen complaints={complaints} />
            )}
            {activeTab === 'profile' && <ProfileSettingsScreen onNavigate={setActiveTab} />}
          </>
        ) : (
          <>
            {activeTab === 'home' && (
              <StudentDashboard
                complaints={complaints}
                notifications={notifications}
                loading={loadingComplaints}
                onNavigate={setActiveTab}
                onSelectComplaint={setSelectedComplaint}
                onOpenNotifications={() => setNotifOpen(true)}
              />
            )}
            {activeTab === 'my-complaints' && (
              <MyComplaintsScreen
                complaints={complaints}
                loading={loadingComplaints}
                onNavigate={setActiveTab}
                onSelectComplaint={setSelectedComplaint}
              />
            )}
            {activeTab === 'raise' && (
              <LiveCameraCapture
                onSubmitComplaint={submitComplaint}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'profile' && <ProfileSettingsScreen onNavigate={setActiveTab} />}
          </>
        )}
      </AppShell>

      <NotificationsPanel
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkRead={markNotificationRead}
        onMarkAllRead={markAllNotificationsRead}
        onSelectComplaint={(complaintId) => {
          const match = complaints.find((c) => c.complaintId === complaintId);
          if (match) {
            setSelectedComplaint(match);
          } else {
            setActiveTab(isAdminMode ? 'admin-manage' : 'my-complaints');
          }
        }}
      />

      <ComplaintDetailsModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CleanCanteenApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
