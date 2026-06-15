import React from 'react';
import { GraduationCap, ShieldCheck, LogOut } from 'lucide-react';
import { UserProfile, UserRole, WorkClaim, WorkStatus } from '../types';

interface NavBarProps {
  userProfile: UserProfile;
  activeTab: 'my-tasks' | 'lecturers' | 'reports' | 'approvals' | 'categories';
  setActiveTab: (tab: 'my-tasks' | 'lecturers' | 'reports' | 'approvals' | 'categories') => void;
  handleSignOut: () => void;
  works: WorkClaim[];
}

export default function NavBar({
  userProfile,
  activeTab,
  setActiveTab,
  handleSignOut,
  works
}: NavBarProps) {
  const pendingApprovalsCount = works.filter(w => w.status === WorkStatus.PENDING).length;

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs" id="dashboard-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="bg-orange-600 text-white p-2.5 rounded-xl shadow-md shrink-0 shadow-orange-100 flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-md sm:text-lg font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              FPL UDPM
              <span className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded font-black uppercase tracking-wider">
                FPT Polytechnic
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Bộ môn Ứng dụng Phần mềm
            </p>
          </div>
        </div>

        {/* User badge */}
        <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100 ml-auto md:ml-0 shadow-2xs">
          <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-sm shrink-0 uppercase border border-orange-200">
            {userProfile.name[0]}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1 select-none">
              {userProfile.name}
              {userProfile.role === UserRole.HEAD ? (
                <span className="bg-indigo-50 border border-indigo-100 text-[10px] text-indigo-600 px-1.5 py-0.2 rounded font-black flex items-center gap-0.5">
                  <ShieldCheck className="w-2.5 h-2.5 text-indigo-500" />
                  Chủ nhiệm
                </span>
              ) : (
                <span className="bg-slate-200 text-[10px] text-slate-600 px-1.5 py-0.2 rounded font-bold">
                  Giảng viên
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{userProfile.email}</div>
          </div>
          <button
            onClick={handleSignOut}
            className="text-slate-450 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition shrink-0 ml-1"
            title="Đăng xuất"
            id="logout-btn"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Tab selection */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-100 flex gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab('my-tasks')}
          className={`text-xs font-bold py-3 px-1 border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'my-tasks' 
              ? 'border-orange-500 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Danh sách Công việc
        </button>
        {userProfile && userProfile.role === UserRole.HEAD && (
          <>
            <button
              onClick={() => setActiveTab('approvals')}
              className={`text-xs font-bold py-3 px-1 border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'approvals' 
                  ? 'border-orange-500 text-orange-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Phê duyệt Hoạt động
              {pendingApprovalsCount > 0 && (
                <span className="bg-orange-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('lecturers')}
              className={`text-xs font-bold py-3 px-1 border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'lecturers' 
                  ? 'border-orange-500 text-orange-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Quản lý Giảng viên
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`text-xs font-bold py-3 px-1 border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'categories' 
                  ? 'border-orange-500 text-orange-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Quản lý Danh mục
            </button>
          </>
        )}
        {userProfile && userProfile.role === UserRole.HEAD && (
          <button
            onClick={() => setActiveTab('reports')}
            className={`text-xs font-bold py-3 px-1 border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'reports' 
                ? 'border-orange-500 text-orange-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Thống kê
          </button>
        )}
      </div>
    </header>
  );
}
