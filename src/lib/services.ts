import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp, 
  getDocFromServer,
  addDoc
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { UserProfile, WorkClaim, WorkHistoryLog, UserRole, WorkStatus, LogAction } from '../types';

// Helper to check if local offline bypass mode is active
export function isBypassActive(): boolean {
  return false;
}

// Connection Test
export async function testConnection() {
  if (isBypassActive()) {
    console.log("Mock Firestore connection check passed in bypass mode.");
    return;
  }
  try {
    const testDocRef = doc(db, 'test', 'connection');
    await getDocFromServer(testDocRef);
    console.log("Firestore connection test passed.");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration. The client is offline.");
    } else {
      console.log("Firestore connection check completed.", error);
    }
  }
}

// Helper to get local mock users
function getLocalUsers(): UserProfile[] {
  const mockUsersStr = localStorage.getItem('mock_users');
  if (!mockUsersStr) {
    const defaultUsers: UserProfile[] = [
      {
        uid: 'mock-phongtt',
        email: 'phongtt35@fpt.edu.vn',
        name: 'Trịnh Thế Phong (Bypass)',
        role: UserRole.HEAD,
        department: 'Bộ môn Ứng dụng phần mềm',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        uid: 'mock-teacher1',
        email: 'gv_an@fpt.edu.vn',
        name: 'Nguyễn Văn An (Giảng viên)',
        role: UserRole.LECTURER,
        department: 'Bộ môn Ứng dụng phần mềm',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    localStorage.setItem('mock_users', JSON.stringify(defaultUsers));
    return defaultUsers;
  }
  return JSON.parse(mockUsersStr);
}

// Helper to get local mock works
function getLocalWorks(): WorkClaim[] {
  const mockWorksStr = localStorage.getItem('mock_works');
  if (!mockWorksStr) {
    const defaultWorks: WorkClaim[] = [
      {
        id: 'mock_w1',
        reporterId: 'mock-teacher1',
        reporterEmail: 'gv_an@fpt.edu.vn',
        reporterName: 'Nguyễn Văn An',
        title: 'Biên soạn Ngân hàng câu hỏi môn Ứng dụng phần mềm cơ bản (C#)',
        description: 'Khai báo theo đúng khung đề xuất hoạt động bộ môn học kỳ Summer 2026.',
        category: 'Biên soạn đề án / bài kiểm tra',
        month: '2026-06',
        status: WorkStatus.PENDING,
        totalHours: 8,
        memberEmails: ['gv_an@fpt.edu.vn', 'phongtt35@fpt.edu.vn'],
        members: [
          { email: 'gv_an@fpt.edu.vn', name: 'Nguyễn Văn An', initialHours: 5, approvedHours: 5 },
          { email: 'phongtt35@fpt.edu.vn', name: 'Trịnh Thế Phong (Bypass)', initialHours: 3, approvedHours: 3 }
        ],
        createdAt: { seconds: Math.floor(Date.now() / 1000) - 86400 } as any,
        updatedAt: { seconds: Math.floor(Date.now() / 1000) - 86400 } as any
      }
    ];
    localStorage.setItem('mock_works', JSON.stringify(defaultWorks));
    return defaultWorks;
  }
  return JSON.parse(mockWorksStr);
}

// User Profile Services
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isBypassActive()) {
    const users = getLocalUsers();
    return users.find(u => u.uid === uid) || null;
  }
  const path = `users/${uid}`;
  try {
    const docSnap = await getDoc(doc(db, 'users', uid));
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function createUserProfile(profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>): Promise<UserProfile> {
  if (isBypassActive()) {
    const users = getLocalUsers();
    const fullProfile = {
      ...profile,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any;
    
    // Check if profile already exists, if so update it, otherwise add
    const index = users.findIndex(u => u.uid === profile.uid);
    if (index >= 0) {
      users[index] = fullProfile;
    } else {
      users.push(fullProfile);
    }
    localStorage.setItem('mock_users', JSON.stringify(users));
    return fullProfile;
  }
  const path = `users/${profile.uid}`;
  try {
    const fullProfile = {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', profile.uid), fullProfile);
    return {
      ...profile,
      createdAt: new Date(),
      updatedAt: new Date()
    } as any;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function updateUserProfileRole(uid: string, role: UserRole): Promise<void> {
  if (isBypassActive()) {
    const users = getLocalUsers();
    const updatedUsers = users.map(u => u.uid === uid ? { ...u, role, updatedAt: new Date().toISOString() } : u);
    localStorage.setItem('mock_users', JSON.stringify(updatedUsers));
    return;
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  if (isBypassActive()) {
    const users = getLocalUsers();
    const updatedUsers = users.map(u => u.uid === uid ? { ...u, ...data, updatedAt: new Date().toISOString() } : u);
    localStorage.setItem('mock_users', JSON.stringify(updatedUsers));
    return;
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...data,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function deleteUserProfile(uid: string): Promise<void> {
  if (isBypassActive()) {
    const users = getLocalUsers();
    const filteredUsers = users.filter(u => u.uid !== uid);
    localStorage.setItem('mock_users', JSON.stringify(filteredUsers));
    return;
  }
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function getAllUsers(): Promise<UserProfile[]> {
  if (isBypassActive()) {
    return getLocalUsers();
  }
  const path = 'users';
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      users.push(doc.data() as UserProfile);
    });
    return users;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

// Work Claims Services
export async function createWorkClaim(
  data: Omit<WorkClaim, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'approvedAt' | 'approvedBy' | 'headNote'>
): Promise<WorkClaim> {
  if (isBypassActive()) {
    const works = getLocalWorks();
    const id = 'mock_work_' + Date.now();
    const workData: WorkClaim = {
      ...data,
      id,
      status: WorkStatus.PENDING,
      createdAt: { seconds: Math.floor(Date.now() / 1000) } as any,
      updatedAt: { seconds: Math.floor(Date.now() / 1000) } as any
    };
    works.push(workData);
    localStorage.setItem('mock_works', JSON.stringify(works));
    await createHistoryLog(id, LogAction.CREATE, `Khai báo công việc mới: ${data.title} với ${data.totalHours} giờ quy đổi.`);
    return workData;
  }
  const workRef = doc(collection(db, 'works'));
  const id = workRef.id;
  const path = `works/${id}`;

  const workData: WorkClaim = {
    ...data,
    id,
    status: WorkStatus.PENDING,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(workRef, workData);
    
    // Add create history
    await createHistoryLog(id, LogAction.CREATE, `Khai báo công việc mới: ${data.title} với ${data.totalHours} giờ quy đổi.`);
    
    return workData;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function updateWorkClaim(
  id: string,
  updates: Partial<Omit<WorkClaim, 'id' | 'createdAt' | 'updatedAt' | 'reporterId' | 'reporterEmail'>>,
  editorName: string
): Promise<void> {
  if (isBypassActive()) {
    const works = getLocalWorks();
    const updatedWorks = works.map(w => w.id === id ? {
      ...w,
      ...updates,
      updatedAt: { seconds: Math.floor(Date.now() / 1000) } as any
    } : w);
    localStorage.setItem('mock_works', JSON.stringify(updatedWorks));
    await createHistoryLog(id, LogAction.UPDATE, `${editorName} cập nhật thông tin công việc.`);
    return;
  }
  const path = `works/${id}`;
  try {
    const formattedUpdates = {
      ...updates,
      updatedAt: serverTimestamp()
    };
    await updateDoc(doc(db, 'works', id), formattedUpdates);
    
    // Log history
    await createHistoryLog(id, LogAction.UPDATE, `${editorName} cập nhật thông tin công việc.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function reviewWorkClaim(
  id: string,
  status: WorkStatus,
  headNote: string,
  members: WorkClaim['members'],
  totalHours: number,
  headName: string
): Promise<void> {
  if (isBypassActive()) {
    const works = getLocalWorks();
    const updatedWorks = works.map(w => w.id === id ? {
      ...w,
      status,
      headNote,
      members,
      totalHours,
      approvedAt: { seconds: Math.floor(Date.now() / 1000) } as any,
      approvedBy: 'mock-phongtt',
      updatedAt: { seconds: Math.floor(Date.now() / 1000) } as any
    } : w);
    localStorage.setItem('mock_works', JSON.stringify(updatedWorks));
    
    const actionLabel = status === WorkStatus.APPROVED ? "DUYỆT" : "TỪ CHỐI";
    const details = `Chủ nhiệm Bộ môn ${headName} đã ${actionLabel} công việc. Số giờ duyệt tổng: ${totalHours}h. Ghi chú: ${headNote || "không có"}`;
    await createHistoryLog(id, status === WorkStatus.APPROVED ? LogAction.APPROVE : LogAction.REJECT, details);
    return;
  }
  const path = `works/${id}`;
  const currentUser = auth.currentUser;
  try {
    const updates: any = {
      status,
      headNote,
      members,
      totalHours,
      approvedAt: serverTimestamp(),
      approvedBy: currentUser?.uid || '',
      updatedAt: serverTimestamp()
    };
    await updateDoc(doc(db, 'works', id), updates);
    
    // Log history
    const actionLabel = status === WorkStatus.APPROVED ? "DUYỆT" : "TỪ CHỐI";
    const details = `Chủ nhiệm Bộ môn ${headName} đã ${actionLabel} công việc. Số giờ duyệt tổng: ${totalHours}h. Ghi chú: ${headNote || "không có"}`;
    await createHistoryLog(id, status === WorkStatus.APPROVED ? LogAction.APPROVE : LogAction.REJECT, details);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function deleteWorkClaim(id: string): Promise<void> {
  if (isBypassActive()) {
    const works = getLocalWorks();
    const updatedWorks = works.filter(w => w.id !== id);
    localStorage.setItem('mock_works', JSON.stringify(updatedWorks));
    return;
  }
  const path = `works/${id}`;
  try {
    await deleteDoc(doc(db, 'works', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function getWorks(): Promise<WorkClaim[]> {
  if (isBypassActive()) {
    return getLocalWorks();
  }
  const path = 'works';
  try {
    const q = query(collection(db, 'works'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const works: WorkClaim[] = [];
    snapshot.forEach((doc) => {
      works.push(doc.data() as WorkClaim);
    });
    return works;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

// History Logs Services
export async function createHistoryLog(workId: string, action: string, details: string): Promise<void> {
  if (isBypassActive()) {
    const logsKey = `mock_history_${workId}`;
    const mockLogsStr = localStorage.getItem(logsKey) || '[]';
    const mockLogs: WorkHistoryLog[] = JSON.parse(mockLogsStr);
    const currentEmail = localStorage.getItem('bypass_role') === 'head' ? 'phongtt35@fpt.edu.vn' : 'gv_an@fpt.edu.vn';
    const currentName = localStorage.getItem('bypass_role') === 'head' ? 'Trịnh Thế Phong (Bypass)' : 'Nguyễn Văn An';
    const currentUid = localStorage.getItem('bypass_role') === 'head' ? 'mock-phongtt' : 'mock-teacher1';
    
    const newLog: WorkHistoryLog = {
      id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      userId: currentUid,
      userEmail: currentEmail,
      userName: currentName,
      action,
      timestamp: { seconds: Math.floor(Date.now() / 1000) } as any,
      details
    };
    mockLogs.push(newLog);
    localStorage.setItem(logsKey, JSON.stringify(mockLogs));
    return;
  }
  const path = `works/${workId}/history`;
  const currentUser = auth.currentUser;
  
  try {
    const logRef = doc(collection(db, 'works', workId, 'history'));
    const logData: WorkHistoryLog = {
      id: logRef.id,
      userId: currentUser?.uid || 'system',
      userEmail: currentUser?.email || 'system@fpt.edu.vn',
      userName: currentUser?.displayName || 'Hệ thống',
      action,
      timestamp: serverTimestamp(),
      details
    };
    await setDoc(logRef, logData);
  } catch (error) {
    // If the works write just happened, log error to console but don't crash
    console.error(`Failed to write history log under ${path}:`, error);
  }
}

export async function getWorkHistory(workId: string): Promise<WorkHistoryLog[]> {
  if (isBypassActive()) {
    const logsKey = `mock_history_${workId}`;
    const mockLogsStr = localStorage.getItem(logsKey);
    if (!mockLogsStr) {
      const defaultLogs: WorkHistoryLog[] = [
        {
          id: 'log_default',
          userId: 'mock-teacher1',
          userEmail: 'gv_an@fpt.edu.vn',
          userName: 'Nguyễn Văn An',
          action: LogAction.CREATE,
          timestamp: { seconds: Math.floor(Date.now() / 1000) - 86450 } as any,
          details: 'Tạo công việc ban đầu trên hệ thống.'
        }
      ];
      localStorage.setItem(logsKey, JSON.stringify(defaultLogs));
      return defaultLogs;
    }
    return JSON.parse(mockLogsStr);
  }
  const path = `works/${workId}/history`;
  try {
    const q = query(collection(db, 'works', workId, 'history'), orderBy('timestamp', 'asc'));
    const snapshot = await getDocs(q);
    const logs: WorkHistoryLog[] = [];
    snapshot.forEach((doc) => {
      logs.push(doc.data() as WorkHistoryLog);
    });
    return logs;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

// Config Settings - Categories Persistence
export async function getCategories(): Promise<string[]> {
  const defaultCategories = [
    'Cuộc thi',
    'Tutor/Phụ đạo',
    'Seminar/Workshop/Talkshow',
    'Xưởng',
    'Khác'
  ];
  if (isBypassActive()) {
    const local = localStorage.getItem('custom_categories');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        return defaultCategories;
      }
    }
    localStorage.setItem('custom_categories', JSON.stringify(defaultCategories));
    return defaultCategories;
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'categories'));
    if (snap.exists() && snap.data()?.list) {
      return snap.data().list;
    } else {
      // Initialize it in firestore if not exists
      try {
        await setDoc(doc(db, 'settings', 'categories'), { list: defaultCategories });
      } catch (e) {
        console.warn("Failed to auto-initialize settings document, returning defaults:", e);
      }
      return defaultCategories;
    }
  } catch (error) {
    console.error("Error loading categories from Firestore, holding default:", error);
    return defaultCategories;
  }
}

export async function saveCategories(list: string[]): Promise<void> {
  if (isBypassActive()) {
    localStorage.setItem('custom_categories', JSON.stringify(list));
    return;
  }
  const path = 'settings/categories';
  try {
    await setDoc(doc(db, 'settings', 'categories'), { list, updatedAt: new Date().toISOString() });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.WRITE, path);
  }
}
