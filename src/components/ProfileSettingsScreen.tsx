import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  LogOut,
  MailCheck,
  Moon,
  Shield,
  Sun,
  UserCog,
} from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressImageFromSource, uploadPhotoWithProgress } from '../lib/imageUtils';
import { DEPARTMENTS, type ActiveTab, type UserProfile } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';

interface ProfileSettingsScreenProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const ProfileSettingsScreen: React.FC<ProfileSettingsScreenProps> = ({ onNavigate }) => {
  const {
    firebaseUser,
    userProfile,
    activePortal,
    setActivePortal,
    darkMode,
    toggleDarkMode,
    updateUserProfile,
    sendVerification,
    signOutUser,
  } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [nameInput, setNameInput] = useState(userProfile?.fullName || '');
  const [studentIdInput, setStudentIdInput] = useState(userProfile?.studentId || '');
  const [deptInput, setDeptInput] = useState(userProfile?.department || DEPARTMENTS[0]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  // Admin Team Access list (only fetched/rendered when userProfile.role === 'admin')
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [roleToast, setRoleToast] = useState<string | null>(null);
  const [codeSectionOpen, setCodeSectionOpen] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const isAdmin = userProfile?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const loadUsers = async () => {
      setLoadingUsers(true);
      try {
        const snap = await getDocs(query(collection(db, 'users'), limit(30)));
        if (!active) return;
        setUsersList(snap.docs.map((d) => d.data() as UserProfile));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users');
      } finally {
        if (active) setLoadingUsers(false);
      }
    };
    loadUsers();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;
    setUploadingAvatar(true);
    try {
      const compressed = await compressImageFromSource(file, 512, 0.8);
      const url = await uploadPhotoWithProgress(
        compressed.blob,
        'profile-photos',
        `${firebaseUser.uid}-${Date.now()}.jpg`,
        () => {}
      );
      await updateUserProfile({ photoURL: url });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile({
        fullName: nameInput,
        studentId: studentIdInput,
        department: deptInput,
      });
      setEditOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleUserRole = async (target: UserProfile) => {
    if (!isAdmin || target.uid === userProfile?.uid) return;
    const newRole = target.role === 'admin' ? 'student' : 'admin';
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        role: newRole,
        updatedAt: serverTimestamp(),
      });
      setUsersList((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: newRole } : u))
      );
      setRoleToast(`${target.fullName} is now ${newRole === 'admin' ? 'an Admin' : 'a Student'}.`);
      window.setTimeout(() => setRoleToast(null), 4000);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            Profile & Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage your campus identity and CleanCanteen preferences
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNameInput(userProfile?.fullName || '');
            setStudentIdInput(userProfile?.studentId || '');
            setDeptInput(userProfile?.department || DEPARTMENTS[0]);
            setEditOpen(true);
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer"
        >
          Edit Profile
        </button>
      </header>

      {/* Identity Card */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="relative shrink-0">
          <SmartImage
            src={
              userProfile?.photoURL ||
              (isAdmin
                ? '/src/assets/images/avatar_admin_1796991230662.jpg'
                : '/src/assets/images/avatar_student_1796991228931.jpg')
            }
            alt={userProfile?.fullName || 'User avatar'}
            className="w-20 h-20 rounded-full object-cover border-2 border-[#0F766E]"
            fallbackLabel="Avatar"
          />
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => avatarInputRef.current?.click()}
            aria-label="Update profile photo"
            className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#0F766E] text-white flex items-center justify-center shadow-sm hover:bg-[#115E59] cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-xl font-bold text-[#1E293B] dark:text-white">
              {userProfile?.fullName}
            </h2>
            <span className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
              {isAdmin ? '· Canteen Admin' : '· Verified Student'}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{userProfile?.email}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1">
            <span className="font-mono font-semibold">{userProfile?.studentId}</span>
            <span aria-hidden="true">·</span>
            <span>{userProfile?.department}</span>
          </div>
        </div>
      </section>

      {/* Email Verification Notice (for newly registered email/password accounts) */}
      {firebaseUser && !firebaseUser.emailVerified && (
        <section className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <MailCheck className="w-5 h-5 text-[#B45309] dark:text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#1E293B] dark:text-white">
                Verify your college email
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {verifySent
                  ? 'Verification email sent! Check your inbox.'
                  : 'Verify your email address to keep your campus profile secured.'}
              </p>
            </div>
          </div>
          {!verifySent && (
            <button
              type="button"
              onClick={async () => {
                await sendVerification();
                setVerifySent(true);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#F59E0B] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Send Verification
            </button>
          )}
        </section>
      )}

      {/* Preferences & Portal Switcher */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-xs">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {darkMode ? (
              <Moon className="w-5 h-5 text-[#14B8A6]" />
            ) : (
              <Sun className="w-5 h-5 text-[#0F766E]" />
            )}
            <div>
              <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                Dark Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark interface themes
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={toggleDarkMode}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
              darkMode ? 'bg-[#0F766E]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                darkMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {isAdmin && (
          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" />
              <div>
                <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                  {activePortal === 'admin' ? 'Switch to Student View' : 'Switch to Admin Console'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Preview student complaint submission or manage campus operations
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (activePortal === 'admin') {
                  setActivePortal('student');
                  onNavigate('home');
                } else {
                  setActivePortal('admin');
                  onNavigate('admin-dashboard');
                }
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
            >
              {activePortal === 'admin' ? 'Student View' : 'Admin Console'}
            </button>
          </div>
        )}
      </section>

      {/* Admin-Only Access Control Panel */}
      {isAdmin && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCog className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
                Authorized Canteen Staff & Users
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Admin-only RBAC</span>
          </div>

          {roleToast && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 dark:bg-green-950/60 text-[#16A34A] text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{roleToast}</span>
            </div>
          )}

          {loadingUsers ? (
            <p className="text-xs text-slate-500">Loading registered users...</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {usersList.map((u) => (
                <div key={u.uid} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1E293B] dark:text-white truncate">
                      {u.fullName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {u.email} · {u.studentId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 capitalize">
                      {u.role}
                    </span>
                    {u.uid !== userProfile?.uid && (
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer"
                      >
                        {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* DTIL Project Architecture & App Code Reference */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setCodeSectionOpen((prev) => !prev)}
          aria-expanded={codeSectionOpen}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-[#14B8A6] flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                App Code & DTIL Architecture
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Firestore schema, Storage rules, and React/Firebase module map
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${
              codeSectionOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {codeSectionOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-bold text-[#1E293B] dark:text-white mb-1">
                  Core Application Modules
                </p>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                  <li>src/context/AuthContext.tsx</li>
                  <li>src/hooks/useCleanCanteenData.ts</li>
                  <li>src/components/LiveCameraCapture.tsx</li>
                  <li>src/components/AdminManagementScreen.tsx</li>
                  <li>server.ts (/api/analyze-hygiene)</li>
                </ul>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-bold text-[#1E293B] dark:text-white mb-1">
                  Firebase Collections & Storage
                </p>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                  <li>users/{'{uid}'} (RBAC profile)</li>
                  <li>complaints/{'{complaintId}'} (onSnapshot)</li>
                  <li>notifications/{'{notificationId}'}</li>
                  <li>storage: complaint-photos/, resolution-photos/</li>
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                  Real-Time Complaint Listener Snippet (TypeScript)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const snippet = `const q = isAdmin\n  ? query(collection(db, 'complaints'), orderBy('createdAt', 'desc'))\n  : query(collection(db, 'complaints'), where('userId', '==', uid));\n\nonSnapshot(q, (snapshot) => {\n  setComplaints(snapshot.docs.map((d) => d.data()));\n});`;
                    navigator.clipboard?.writeText(snippet);
                    setCopiedSnippet('listener');
                    window.setTimeout(() => setCopiedSnippet(null), 2000);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] dark:text-[#14B8A6] cursor-pointer"
                >
                  {copiedSnippet === 'listener' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 text-teal-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
{`const q = isAdmin
  ? query(collection(db, 'complaints'), orderBy('createdAt', 'desc'))
  : query(collection(db, 'complaints'), where('userId', '==', uid));

onSnapshot(q, (snapshot) => {
  setComplaints(snapshot.docs.map((d) => d.data()));
});`}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="w-full sm:w-auto sm:self-start min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-[#DC2626] dark:text-red-300 font-semibold text-sm hover:bg-red-100/70 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4"
          >
            <h2 className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
              Edit Profile
            </h2>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Full Name
              </span>
              <input
                type="text"
                required
                minLength={2}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Student / Staff ID
              </span>
              <input
                type="text"
                required
                minLength={2}
                value={studentIdInput}
                onChange={(e) => setStudentIdInput(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-mono text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Department
              </span>
              <select
                value={deptInput}
                onChange={(e) => setDeptInput(e.target.value)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="Canteen Operations">Canteen Operations</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[44px] rounded-xl bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logout Dialog */}
      {logoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4 text-center">
            <h2 className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
              Log out of CleanCanteen?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              You will need your college credentials to sign back in.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Stay Signed In
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutOpen(false);
                  signOutUser();
                }}
                className="min-h-[44px] rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
