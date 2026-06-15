import React, { useState } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Eye, 
  Clock, 
  AlertCircle, 
  Search, 
  Calendar, 
  Users, 
  MessageSquare 
} from 'lucide-react';
import { WorkClaim, WorkStatus } from '../types';
import { reviewWorkClaim } from '../lib/services';

interface PendingApprovalsProps {
  works: WorkClaim[];
  currentUser: { uid: string; email: string; name: string };
  onSelectWork: (work: WorkClaim) => void;
  onRefresh: () => void;
  monthFilter: string;
  setMonthFilter: (value: string) => void;
  months: string[];
}

export default function PendingApprovals({
  works,
  currentUser,
  onSelectWork,
  onRefresh,
  monthFilter,
  setMonthFilter,
  months
}: PendingApprovalsProps) {
  const pendingWorks = works.filter(w => w.status === WorkStatus.PENDING && (monthFilter === 'all' || w.month === monthFilter));
  
  // Filtering states
  const [searchTerm, setSearchTerm] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectFormId, setShowRejectFormId] = useState<string | null>(null);

  // Apply search filtering
  const filteredPending = pendingWorks.filter(w => {
    const query = searchTerm.toLowerCase();
    return (
      w.title.toLowerCase().includes(query) ||
      w.reporterName.toLowerCase().includes(query) ||
      w.reporterEmail.toLowerCase().includes(query) ||
      w.category.toLowerCase().includes(query) ||
      w.month.includes(query)
    );
  });

  // Calculate stats
  const totalPendingHours = filteredPending.reduce((sum, w) => sum + w.totalHours, 0);

  // Quick action: approve with original hours
  const handleQuickApprove = async (work: WorkClaim) => {
    setLocalError(null);
    setProcessingId(work.id);
    try {
      // Set all members' approvedHours to their initialHours
      const approvedMembers = work.members.map(m => ({
        ...m,
        approvedHours: m.initialHours
      }));
      
      await reviewWorkClaim(
        work.id,
        WorkStatus.APPROVED,
        'Duyệt nhanh (giờ công giữ nguyên như khai báo)',
        approvedMembers,
        work.totalHours,
        currentUser.name
      );
      
      onRefresh();
    } catch (e: any) {
      console.error(e);
      setLocalError("Không thể duyệt nhanh công việc này. Vui lòng kiểm tra lại cấu hình kết nối.");
    } finally {
      setProcessingId(null);
    }
  };

  // Quick action: reject with simple custom feedback
  const handleQuickReject = async (work: WorkClaim) => {
    if (!rejectNote.trim()) {
      setLocalError("Vui lòng ghi lý do từ chối.");
      return;
    }
    setLocalError(null);
    setProcessingId(work.id);
    try {
      // Set approvedHours of everyone to 0 on rejection
      const zeroMembers = work.members.map(m => ({
        ...m,
        approvedHours: 0
      }));
      
      await reviewWorkClaim(
        work.id,
        WorkStatus.REJECTED,
        rejectNote.trim(),
        zeroMembers,
        0,
        currentUser.name
      );
      
      setRejectNote('');
      setShowRejectFormId(null);
      onRefresh();
    } catch (e: any) {
      console.error(e);
      setLocalError("Không thể từ chối phê duyệt công việc. Vui lòng kết nối server.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6" id="pending-approvals-tab">
      
      {/* Top Banner stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-orange-50 border border-orange-100 p-5 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-orange-500/10 text-orange-700 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-orange-950">{pendingWorks.length}</div>
            <div className="text-xs text-orange-700 font-medium font-sans">Tổng hồ sơ chờ duyệt</div>
          </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl flex items-center gap-4 shadow-xs">
          <div className="p-3 bg-indigo-500/10 text-indigo-700 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-indigo-950">
              {pendingWorks.reduce((set, w) => { w.memberEmails.forEach(e => set.add(e)); return set; }, new Set<string>()).size}
            </div>
            <div className="text-xs text-indigo-700 font-medium font-sans">Giảng viên liên đới</div>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl flex items-center gap-4 shadow-xs font-sans">
          <div className="p-3 bg-emerald-500/10 text-emerald-700 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-emerald-950">{totalPendingHours}h</div>
            <div className="text-xs text-emerald-700 font-medium">Tổng giờ khai báo chờ ghi nhận</div>
          </div>
        </div>
      </div>

      {localError && (
        <div className="p-3.5 bg-red-50 text-red-650 rounded-xl border border-red-100 text-xs font-semibold flex items-center gap-2" id="approval-error-toast">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}

      {/* Filter and control shelf */}
      <div className="bg-white p-4 rounded-2xl border border-slate-150/70 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-bold text-slate-800">
          Hồ sơ công việc cần xử lý ({filteredPending.length})
        </div>

        <div className="flex items-center gap-2">
          <select
            value={monthFilter}
            onChange={e => setMonthFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 font-medium text-slate-600 focus:outline-none focus:border-orange-500"
          >
            <option value="all">Tất cả thời gian</option>
            {months.map((m, i) => (
              <option key={i} value={m}>Tháng {m.split('-')[1]}/{m.split('-')[0]}</option>
            ))}
          </select>

          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50/50 w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo giảng viên, hoạt động..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="text-xs bg-transparent focus:outline-none w-full font-sans"
            />
          </div>
        </div>
      </div>

      {/* Approvals list */}
      {filteredPending.length === 0 ? (
        <div className="bg-slate-50 border border-slate-100 p-12 text-center rounded-2xl space-y-3" id="approval-empty-state">
          <div className="w-12 h-12 bg-slate-200/50 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-slate-500 text-sm font-medium">Giao diện sạch sẽ! Không có hồ sơ khai báo nào đang chờ phê duyệt.</p>
        </div>
      ) : (
        <div className="space-y-4" id="approvals-cards-grid">
          {filteredPending.map(w => (
            <div
              key={w.id}
              className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:border-slate-200 transition space-y-4"
              id={`approval-card-${w.id}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-50 pb-3">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full inline-block">
                    {w.category}
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm md:text-base tracking-tight leading-snug">
                    {w.title}
                  </h3>
                  <div className="flex items-center gap-3 text-slate-400 text-xs">
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-slate-350" /> {w.month}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-600">
                      Gửi bởi: {w.reporterName} ({w.reporterEmail})
                    </span>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-xs text-slate-400">Giờ khai báo</div>
                  <div className="text-lg font-black text-slate-800">{w.totalHours}h</div>
                </div>
              </div>

              {/* Members contribution summary */}
              <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100 text-xs space-y-2">
                <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Thành viên tham gia ghi nhận:</p>
                <div className="flex flex-wrap gap-2">
                  {w.members.map((m, idx) => (
                    <div key={idx} className="bg-white border border-slate-150 px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-2xs font-sans">
                      <span className="font-bold text-slate-700">{m.name || m.email.split('@')[0]}</span>
                      <span className="text-slate-300">|</span>
                      <span className="font-mono text-indigo-700 font-extrabold">{m.initialHours}h</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action layout */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  onClick={() => onSelectWork(w)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5 border border-slate-200/60 cursor-pointer"
                  title="Mở bảng phân bổ giờ công và xem lịch sử chỉnh sửa để duyệt"
                >
                  <Eye className="w-4 h-4 text-slate-500" />
                  Xem & Phân bổ chi tiết
                </button>

                <div className="flex items-center gap-2">
                  {showRejectFormId === w.id ? (
                    <div className="flex items-center gap-2 animate-fade-in w-full md:w-auto">
                      <input
                        type="text"
                        placeholder="Nhập lý do từ chối..."
                        value={rejectNote}
                        onChange={e => setRejectNote(e.target.value)}
                        className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl focus:outline-none focus:border-rose-500 bg-white w-48 md:w-64"
                      />
                      <button
                        onClick={() => handleQuickReject(w)}
                        disabled={processingId === w.id}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        Xác nhận loại
                      </button>
                      <button
                        onClick={() => {
                          setShowRejectFormId(null);
                          setRejectNote('');
                        }}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg bg-slate-100 transition cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => setShowRejectFormId(w.id)}
                        disabled={processingId !== null}
                        className="p-2 text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-xl transition flex items-center gap-1 cursor-pointer text-xs font-extrabold"
                      >
                        <XCircle className="w-4 h-4 text-rose-500" />
                        Từ chối
                      </button>
                      
                      <button
                        onClick={() => handleQuickApprove(w)}
                        disabled={processingId !== null}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Duyệt nhanh
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
