import React, { useState, useEffect } from 'react';
import { X, Check, FileCheck, FileX, Calendar, Clock, Lock, MessageSquare, History, UserCheck, AlertCircle } from 'lucide-react';
import { WorkClaim, WorkStatus, UserRole, WorkHistoryLog } from '../types';
import { reviewWorkClaim, getWorkHistory } from '../lib/services';

interface WorkDetailModalProps {
  work: WorkClaim;
  currentUser: { uid: string; email: string; name: string; role: UserRole };
  onClose: () => void;
  onRefresh: () => void;
}

export default function WorkDetailModal({
  work,
  currentUser,
  onClose,
  onRefresh
}: WorkDetailModalProps) {
  const isHead = currentUser.role === UserRole.HEAD;
  
  // State for Review
  const [headNote, setHeadNote] = useState(work.headNote || '');
  const [members, setMembers] = useState<WorkClaim['members']>([]);
  const [logs, setLogs] = useState<WorkHistoryLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Initialize members with cloned data
  useEffect(() => {
    setMembers(work.members.map(m => ({ ...m })));
    fetchLogs();
  }, [work]);

  const fetchLogs = async () => {
    try {
      const historyLogs = await getWorkHistory(work.id);
      setLogs(historyLogs);
    } catch (e) {
      console.error(e);
    }
  };

  const handleApprovedHourChange = (email: string, val: number) => {
    if (work.status !== WorkStatus.PENDING) return; // Locked unless pending
    setMembers(
      members.map(m => {
        if (m.email === email) {
          return {
            ...m,
            approvedHours: Math.max(0, val)
          };
        }
        return m;
      })
    );
  };

  const currentSumApprovedHours = () => {
    return members.reduce((sum, m) => sum + m.approvedHours, 0);
  };

  const handleReview = async (newStatus: WorkStatus) => {
    setErrorText(null);
    setSubmitting(true);
    
    // Calculate total hours after reviewing values
    const currentSum = currentSumApprovedHours();

    try {
      await reviewWorkClaim(
        work.id,
        newStatus,
        headNote.trim(),
        members,
        currentSum,
        currentUser.name
      );
      onRefresh();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorText("Lỗi khi cập nhật trạng thái phê duyệt. Hãy kiểm tra các quy tắc và kết nối Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (isoStr: string | any) => {
    if (!isoStr) return "-";
    // If it is firestore Timestamp
    if (isoStr && typeof isoStr.toDate === 'function') {
      return isoStr.toDate().toLocaleString('vi-VN');
    }
    return new Date(isoStr).toLocaleString('vi-VN');
  };

  // Badge rendering helper
  const renderStatusBadge = (status: WorkStatus) => {
    switch (status) {
      case WorkStatus.PENDING:
        return (
          <span className="bg-amber-50 text-amber-600 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
            Đang chờ duyệt
          </span>
        );
      case WorkStatus.APPROVED:
        return (
          <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
            Đã duyệt quy đổi
          </span>
        );
      case WorkStatus.REJECTED:
        return (
          <span className="bg-rose-50 text-rose-600 border border-rose-200 px-3 py-1 rounded-full text-xs font-semibold">
            Không chấp nhận duyệt
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto" id="work-detail-modal">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-8 max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
              {work.category}
            </span>
            <h3 className="text-lg font-bold text-slate-800 line-clamp-2" id="modal-title">
              {work.title}
            </h3>
            <p className="text-xs text-slate-500">
              Người khai báo: <strong className="text-slate-700">{work.reporterName}</strong> ({work.reporterEmail}) • Tháng quy đổi: <strong className="text-slate-700">{work.month}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg transition"
            id="modal-close-button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorText && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100" id="modal-error">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorText}</span>
            </div>
          )}

          {/* Status block */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="text-xs text-slate-500">Trạng thái phê duyệt:</div>
              {renderStatusBadge(work.status)}
            </div>
            
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
              <div>Giờ khai báo ban đầu: <span className="text-slate-800 text-sm font-bold">{work.totalHours}h</span></div>
              {work.status !== WorkStatus.PENDING && (
                <div className="border-l border-slate-200 pl-4">
                  Giờ sau phê duyệt: <span className={`${work.status === WorkStatus.APPROVED ? "text-emerald-600" : "text-rose-600"} text-sm font-bold`}>{work.totalHours}h</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {work.description && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1">
                Mô tả & minh chứng công việc:
              </h4>
              <p className="text-sm text-slate-600 bg-slate-50/50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap">
                {work.description}
              </p>
            </div>
          )}

          {/* Allocation Details */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5" id="modal-member-hours-heading">
              <Clock className="w-3.5 h-3.5 text-orange-500" />
              Số giờ phân phối cụ thể cho từng giảng viên:
            </h4>

            <div className="border border-slate-100 rounded-xl overflow-hidden text-sm">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500">
                    <th className="p-3">Họ và tên / Email giảng viên</th>
                    <th className="p-3 text-center w-36">Khai báo ban đầu</th>
                    <th className="p-3 text-center w-40 bg-orange-50/20">Giờ duyệt thực tế</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((member, i) => (
                    <tr key={i} className="hover:bg-slate-50/30">
                      <td className="p-3">
                        <div className="font-semibold text-slate-700">{member.name}</div>
                        <div className="text-xs font-mono text-slate-400">{member.email}</div>
                      </td>
                      <td className="p-3 text-center font-medium text-slate-500">
                        {member.initialHours}h
                      </td>
                      <td className="p-3 text-center bg-orange-50/10">
                        {isHead && work.status === WorkStatus.PENDING ? (
                          <div className="inline-flex items-center gap-1 justify-center">
                            <input
                              type="number"
                              min="0"
                              max="200"
                              value={member.approvedHours}
                              onChange={e => handleApprovedHourChange(member.email, parseInt(e.target.value) || 0)}
                              className="w-16 text-center py-0.5 border border-slate-200 rounded text-sm font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                            />
                            <span className="text-xs text-slate-500">h</span>
                          </div>
                        ) : (
                          <span className={`font-bold ${work.status === WorkStatus.APPROVED ? "text-emerald-600" : "text-slate-600"}`}>
                            {work.status === WorkStatus.REJECTED ? "0" : (member.approvedHours ?? member.initialHours)}h
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {isHead && work.status === WorkStatus.PENDING && (
                    <tr className="bg-slate-50/50 font-semibold text-slate-700">
                      <td className="p-3 text-right">Tổng giờ sau điều chỉnh:</td>
                      <td className="p-3 text-center text-slate-400">{work.totalHours}h</td>
                      <td className="p-3 text-center text-orange-600 font-bold">{currentSumApprovedHours()}h</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Department Head review segment */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              Ghi chú của Chủ nhiệm Bộ môn (ĐT - Nhận xét, Lý do điều chỉnh nếu có):
            </h4>

            {isHead && work.status === WorkStatus.PENDING ? (
              <textarea
                rows={3}
                placeholder="VD: Thông qua khai báo. Điều chỉnh giảm 2 giờ công tác do trùng lặp nội dung..."
                value={headNote}
                onChange={e => setHeadNote(e.target.value)}
                className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-orange-500"
                disabled={submitting}
              />
            ) : (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-600 italic">
                {work.headNote ? (
                  <div>
                    <span className="font-semibold not-italic block text-slate-700 text-xs mb-1">Ghi chú phê duyệt:</span>
                    "{work.headNote}"
                  </div>
                ) : (
                  "Không có ghi chú phê duyệt."
                )}
                {work.approvedAt && (
                  <div className="text-[10px] text-slate-400 not-italic mt-2">
                    Người phê duyệt: Ban Chủ Nhiệm • {formatDate(work.approvedAt)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Verification History Log */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-indigo-500" />
              Lịch sử chỉnh sửa và phê duyệt (Audit trail):
            </h4>
            
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {logs.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Không tìm thấy bản ghi hoạt động.</p>
              ) : (
                <div className="relative border-l border-slate-100 pl-3 ml-1.5 space-y-3">
                  {logs.map((log, i) => (
                    <div key={i} className="text-xs relative">
                      <div className="absolute -left-[17px] top-1 w-2.5 h-2.5 rounded-full border border-white bg-slate-300" />
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <span className="font-semibold text-slate-700">{log.userName}</span>
                        <span>({log.userEmail})</span>
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1 py-0.2 rounded uppercase font-bold">{log.action}</span>
                        <span className="text-[10px] text-slate-400 ml-auto">{formatDate(log.timestamp)}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5 font-medium">{log.details}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Approving Controls */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="text-xs font-semibold px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100 hover:text-slate-800 transition"
            disabled={submitting}
          >
            Đóng
          </button>

          {isHead && work.status === WorkStatus.PENDING && (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <button
                onClick={() => handleReview(WorkStatus.REJECTED)}
                className="text-xs bg-rose-50 text-rose-600 border border-rose-200 font-bold py-2 px-3.5 rounded-lg hover:bg-rose-100 flex items-center gap-1.5 transition"
                disabled={submitting}
              >
                <FileX className="w-3.5 h-3.5" />
                Từ chối duyệt
              </button>
              
              <button
                onClick={() => handleReview(WorkStatus.APPROVED)}
                className="text-xs bg-emerald-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-emerald-500 border border-emerald-700 hover:border-emerald-600 flex items-center gap-1.5 transition"
                disabled={submitting}
              >
                <FileCheck className="w-3.5 h-3.5" />
                Duyệt quy đổi
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
