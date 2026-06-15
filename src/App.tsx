import React, { useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { 
  testConnection, 
  getUserProfile, 
  createUserProfile, 
  getAllUsers, 
  deleteWorkClaim,
  updateUserProfileRole,
  getWorks,
  getCategories
} from './lib/services';
import { UserProfile, WorkClaim, UserRole, WorkStatus } from './types';
import toast, { Toaster } from 'react-hot-toast';

// Subcomponents
import HoursDeclaimForm from './components/HoursDeclaimForm';
import WorkDetailModal from './components/WorkDetailModal';
import MonthlyReport from './components/MonthlyReport';
import LecturerStats from './components/LecturerStats';
import PendingApprovals from './components/PendingApprovals';
import CategoryAdmin from './components/CategoryAdmin';
import AuthGate from './components/AuthGate';
import NavBar from './components/NavBar';
import DashboardStats from './components/DashboardStats';
import TaskFilterHeader from './components/TaskFilterHeader';
import TaskListItem from './components/TaskListItem';

// Icons
import { 
  Plus, 
  SlidersHorizontal
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorString, setErrorString] = useState<string | null>(null);

  // Core Datasets
  const [works, setWorks] = useState<WorkClaim[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'my-tasks' | 'lecturers' | 'reports' | 'approvals' | 'categories'>('my-tasks');

  // Interactive panels state
  const [showDeclaimForm, setShowDeclaimForm] = useState(false);
  const [editingWork, setEditingWork] = useState<WorkClaim | null>(null);
  const [activeSelectedWork, setActiveSelectedWork] = useState<WorkClaim | null>(null);

  // Filters State
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
    setCurrentUser(null);
    setUserProfile(null);
  };

  // Trigger connection validation on initiation
  useEffect(() => {
    testConnection();
  }, []);

  // Monitor Auth Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setErrorString(null);

      if (user) {
        const uEmail = user.email || "";

        try {
          // Config default head emails from .env
          const headEmailsConfig = (import.meta as any).env.VITE_HEAD_EMAILS || 'phongtt35@fpt.edu.vn';
          const headEmails = headEmailsConfig.split(',').map((email: string) => email.trim().toLowerCase());
          const isDefaultHead = headEmails.includes(uEmail.toLowerCase());

          // Check for existing profile by email first
          let profile: UserProfile | null = null;
          
          const usersRef = collection(db, 'users');
          const qUser = query(usersRef, where('email', '==', uEmail.toLowerCase()));
          const querySnapshot = await getDocs(qUser);

          if (!querySnapshot.empty) {
            // Pre-registered profile exists!
            const docFound = querySnapshot.docs[0];
            const foundData = docFound.data() as UserProfile;
            const oldUid = docFound.id;

            if (oldUid !== user.uid) {
              // Migrate old dummy ID to actual Google User Auth ID
              const migratedProfile = {
                ...foundData,
                uid: user.uid,
                updatedAt: serverTimestamp()
              };

              // Save new document under actual user.uid
              await setDoc(doc(db, 'users', user.uid), migratedProfile);
              // Delete temporary dummy pre-registered document
              await deleteDoc(doc(db, 'users', oldUid));
              
              profile = {
                ...migratedProfile,
                updatedAt: new Date().toISOString()
              } as any;
            } else {
              profile = foundData;
            }
          } else if (isDefaultHead) {
            // First time login for default CNBM - auto-create
            profile = await createUserProfile({
              uid: user.uid,
              email: uEmail.toLowerCase(),
              name: user.displayName || uEmail.split('@')[0],
              role: UserRole.HEAD,
              department: "Bộ môn Ứng dụng phần mềm"
            });
          } else {
            // Not in lecturer registry list and not a default CNBM. Access Denied!
            setErrorString("Tài khoản của bạn chưa được Chủ nhiệm bộ môn thêm vào danh sách quản lý giảng viên. Vui lòng liên hệ Chủ nhiệm bộ môn để được cấp quyền truy cập.");
            toast.error("Tài khoản chưa được phê duyệt truy cập. Vui lòng liên hệ Chủ nhiệm bộ môn.");
            await signOut(auth);
            setCurrentUser(null);
            setUserProfile(null);
            setLoading(false);
            return;
          }

          setCurrentUser(user);
          setUserProfile(profile);
          
          if (sessionStorage.getItem('just_logged_in') === 'true') {
            toast.success("Đăng nhập thành công!");
            sessionStorage.removeItem('just_logged_in');
          }
        } catch (e: any) {
          console.error("Auth process error: ", e);
          setErrorString("Không thể xác minh thông tin tài khoản trên cơ sở dữ liệu. Vui lòng thử lại.");
          toast.error("Không thể xác minh thông tin tài khoản trên cơ sở dữ liệu. Vui lòng thử lại.");
          await signOut(auth);
          setCurrentUser(null);
          setUserProfile(null);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Read data whenever user profile changes
  useEffect(() => {
    if (!userProfile) return;
    loadCoreData();
  }, [userProfile]);

  // Safety redirect: If not a HOD, reset active tab away from HOD restricted screens
  useEffect(() => {
    if (userProfile && userProfile.role !== UserRole.HEAD) {
      if (activeTab === 'lecturers' || activeTab === 'approvals' || activeTab === 'categories' || activeTab === 'reports') {
        setActiveTab('my-tasks');
      }
    }
  }, [activeTab, userProfile]);

  const loadCoreData = async () => {
    setLoadingData(true);
    try {
      // 1. Fetch Lecturers list
      const allUsers = await getAllUsers();
      setUsers(allUsers);

      // Fetch dynamic categories
      const cats = await getCategories();
      setCategoriesList(cats);

      // Local bypass hook to read local works instead of firestore
      if (localStorage.getItem('bypass_active') === 'true') {
        const localWorks = await getWorks();
        setWorks(localWorks);
        setLoadingData(false);
        return;
      }

      // 2. Fetch Works with proper partition controls based on role
      if (userProfile?.role === UserRole.HEAD) {
        // HOD sees everything
        const qAll = query(collection(db, 'works'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(qAll, (snapshot) => {
          const loadedWorks: WorkClaim[] = [];
          snapshot.forEach(doc => {
            loadedWorks.push(doc.data() as WorkClaim);
          });
          setWorks(loadedWorks);
        }, (err) => {
          console.error("Firestore onSnapshot error:", err);
        });
        
        setLoadingData(false);
        return () => unsubscribe();
      } else {
        // General lecturer: partition checks
        // Fetch where reporterId == user.uid
        const qCreated = query(
          collection(db, 'works'), 
          where('reporterId', '==', currentUser?.uid)
        );
        
        // Fetch where memberEmails array-contains user.email
        const qJoined = query(
          collection(db, 'works'), 
          where('memberEmails', 'array-contains', currentUser?.email?.toLowerCase())
        );

        const [createdSnap, joinedSnap] = await Promise.all([
          getDocs(qCreated),
          getDocs(qJoined)
        ]);

        const worksMap = new Map<string, WorkClaim>();
        createdSnap.forEach(doc => {
          worksMap.set(doc.id, doc.data() as WorkClaim);
        });
        joinedSnap.forEach(doc => {
          worksMap.set(doc.id, doc.data() as WorkClaim);
        });

        const unifiedList = Array.from(worksMap.values()).sort((a, b) => {
          const aTime = a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.seconds || 0;
          return bTime - aTime;
        });

        setWorks(unifiedList);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingData(false);
    }
  };

  // Google Sign-In helper using popup
  const handleSignIn = async () => {
    setErrorString(null);
    setLoading(true);
    const provider = new GoogleAuthProvider();
    // provider.setCustomParameters({
    //   hd: 'fpt.edu.vn' // suggest school login option
    // });
    
    try {
      sessionStorage.setItem('just_logged_in', 'true');
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      sessionStorage.removeItem('just_logged_in');
      console.error(err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setErrorString("Quá trình kết nối Google Auth thất bại.");
        toast.error("Quá trình kết nối Google Auth thất bại.");
      } else {
        toast.error("Đã hủy đăng nhập.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Switch role helper for testing preview environment
  const toggleTestRole = async () => {
    if (!userProfile) return;
    setLoadingData(true);
    const nextRole = userProfile.role === UserRole.HEAD ? UserRole.LECTURER : UserRole.HEAD;
    try {
      await updateUserProfileRole(userProfile.uid, nextRole);
      // Local state sync
      setUserProfile({
        ...userProfile,
        role: nextRole
      });
    } catch (e) {
      console.error(e);
      alert("Hệ thống bị chặn bởi rules khi thay đổi vai trò hoặc rò rỉ quyền hạn.");
    } finally {
      setLoadingData(false);
    }
  };

  // Delete claims handler
  const handleDeleteClaim = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa khai báo này chứ? Thao tác này không thể hoàn tác.")) return;
    try {
      await deleteWorkClaim(id);
      loadCoreData();
    } catch (e) {
      console.error(e);
      alert("Không thể xóa. Có thể trạng thái công việc đã thay đổi hoặc bạn không có quyền.");
    }
  };

  // UI status helpers
  const getMyHoursInWork = (work: WorkClaim) => {
    if (!userProfile) return 0;
    const match = work.members.find(m => m.email.toLowerCase() === userProfile.email.toLowerCase());
    return match ? (work.status === WorkStatus.APPROVED ? match.approvedHours : match.initialHours) : 0;
  };

  // Extract unique categories and months for filtering
  const categories = Array.from(new Set([...categoriesList, ...works.map(w => w.category)]));
  const months = Array.from(new Set([
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
    ...works.map(w => w.month)
  ])).sort().reverse();

  // Filter local tasks list based on inputs
  const displayedWorks = works.filter(w => {
    const matchesSearch = !searchFilter.trim() || 
      w.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      w.reporterName.toLowerCase().includes(searchFilter.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || w.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
    const matchesMonth = monthFilter === 'all' || w.month === monthFilter;

    return matchesSearch && matchesCategory && matchesStatus && matchesMonth;
  });

  // Calculate high-level counters for dashboard
  const userMyAllocatedApprovedHours = works
    .filter(w => (monthFilter === 'all' || w.month === monthFilter) && w.status === WorkStatus.APPROVED)
    .reduce((sum, w) => sum + getMyHoursInWork(w), 0);

  const userMyAllocatedPendingHours = works
    .filter(w => (monthFilter === 'all' || w.month === monthFilter) && w.status === WorkStatus.PENDING)
    .reduce((sum, w) => sum + getMyHoursInWork(w), 0);

  // Loader state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 space-y-4">
        <Toaster position="top-right" />
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-center">
          <p className="font-bold text-slate-800 text-sm">HourFlow - FPT Polytechnic</p>
          <p className="text-xs text-slate-400 mt-1">Đang kết nối dịch vụ...</p>
        </div>
      </div>
    );
  }

  // Auth gate page
  if (!currentUser || !userProfile) {
    return (
      <>
        <Toaster position="top-right" />
        <AuthGate
          errorString={errorString}
          handleSignIn={handleSignIn}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800" id="dashboard-layout">
      <Toaster position="top-right" />
      {/* Main Bar Navigation */}
      <NavBar
        userProfile={userProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleSignOut={handleSignOut}
        works={works}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full" id="main-content-section">
        {activeTab === 'my-tasks' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* Left Hand: Works Declaim form */}
            {(showDeclaimForm || editingWork) ? (
              <div className="xl:col-span-1">
                <HoursDeclaimForm
                  currentUser={userProfile}
                  allLecturers={users.map(u => ({ email: u.email, name: u.name }))}
                  editWork={editingWork}
                  categoriesList={categoriesList}
                  onCancel={() => {
                    setShowDeclaimForm(false);
                    setEditingWork(null);
                  }}
                  onSuccess={() => {
                    setShowDeclaimForm(false);
                    setEditingWork(null);
                    loadCoreData();
                  }}
                />
              </div>
            ) : (
              // Mini stats side panel when form is closed
              <div className="xl:col-span-1">
                <DashboardStats
                  approvedHours={userMyAllocatedApprovedHours}
                  pendingHours={userMyAllocatedPendingHours}
                  onOpenDeclaimForm={() => setShowDeclaimForm(true)}
                  monthFilter={monthFilter}
                />
              </div>
            )}

            {/* Right Hand: Tasks feed and operations */}
            <div className="xl:col-span-2 space-y-4">
              
              {/* Filter top shelf */}
              <TaskFilterHeader
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                searchFilter={searchFilter}
                setSearchFilter={setSearchFilter}
                monthFilter={monthFilter}
                setMonthFilter={setMonthFilter}
                categories={categories}
                months={months}
              />

              {/* Tasks List feed */}
              <div className="space-y-3" id="tasks-feed">
                {loadingData ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 space-y-2">
                    <div className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs text-slate-400">Đang truy vấn danh mục hoạt động...</p>
                  </div>
                ) : displayedWorks.length === 0 ? (
                  <div className="bg-white py-14 px-6 rounded-2xl border border-slate-100 text-center space-y-3" id="empty-tasks-panel">
                    <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto border border-slate-100">
                      <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-sm">Chưa có công việc quy đổi</p>
                      <p className="text-xs text-slate-400 mt-1">Không thấy mục khai báo công việc nào phù hợp.</p>
                    </div>
                  </div>
                ) : (
                  displayedWorks.map((w) => {
                    const myHours = getMyHoursInWork(w);

                    return (
                      <TaskListItem
                        key={w.id}
                        work={w}
                        userId={userProfile.uid}
                        userEmail={userProfile.email}
                        onSelectWork={() => setActiveSelectedWork(w)}
                        onEdit={() => setEditingWork(w)}
                        onDelete={() => handleDeleteClaim(w.id)}
                        myHours={myHours}
                      />
                    );
                  })
                )}
              </div>

            </div>

          </div>
        )}

        {/* Tab 2: Lecturers list */}
        {activeTab === 'lecturers' && userProfile.role === UserRole.HEAD && (
          <LecturerStats
            users={users}
            currentUser={userProfile}
            onRefresh={loadCoreData}
          />
        )}

        {/* Tab 3: Monthly Reports & exports */}
        {activeTab === 'reports' && (
          <MonthlyReport
            works={works}
            monthFilter={monthFilter}
            setMonthFilter={setMonthFilter}
            months={months}
          />
        )}

        {/* Tab 4: Pending Approvals for HOD */}
        {activeTab === 'approvals' && userProfile?.role === UserRole.HEAD && (
          <PendingApprovals
            works={works}
            currentUser={userProfile}
            onSelectWork={(w) => setActiveSelectedWork(w)}
            onRefresh={loadCoreData}
            monthFilter={monthFilter}
            setMonthFilter={setMonthFilter}
            months={months}
          />
        )}

        {/* Tab 5: Dynamic Categories configuration */}
        {activeTab === 'categories' && userProfile?.role === UserRole.HEAD && (
          <CategoryAdmin
            initialCategories={categoriesList}
            onRefresh={loadCoreData}
          />
        )}
      </main>

      {/* Active Work Details overlay dialog modal */}
      {activeSelectedWork && (
        <WorkDetailModal
          work={activeSelectedWork}
          currentUser={userProfile}
          onClose={() => setActiveSelectedWork(null)}
          onRefresh={() => {
            loadCoreData();
            // Re-fetch detail to refresh history log list if updated
            const updated = works.find(x => x.id === activeSelectedWork.id);
            if (updated) setActiveSelectedWork(updated);
          }}
        />
      )}

      {/* Corporate footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Bộ môn Ứng dụng Phần mềm - FPT Polytechnic</p>
        </div>
      </footer>

    </div>
  );
}
