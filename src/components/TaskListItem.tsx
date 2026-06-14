import React from 'react';
import { Eye, Edit2, Trash2 } from 'lucide-react';
import { WorkClaim, WorkStatus } from '../types';

interface TaskListItemProps {
  key?: string | React.Key;
  work: WorkClaim;
  userId: string;
  userEmail: string;
  onSelectWork: () => void | Promise<void>;
  onEdit: () => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  myHours: number;
}

export default function TaskListItem({
  work,
  userId,
  userEmail,
  onSelectWork,
  onEdit,
  onDelete,
  myHours
}: TaskListItemProps) {
  const isMyClaim = work.reporterId === userId;
  const isAllocated = work.memberEmails.includes(userEmail.toLowerCase());

  return (
    <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-2xs hover:shadow-xs transition flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative overflow-hidden">
      {/* Status bar marker on left */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${
        work.status === WorkStatus.APPROVED ? "bg-emerald-500" : work.status === WorkStatus.REJECTED ? "bg-rose-500" : "bg-amber-500"
      }`} />

      <div className="space-y-1.5 md:max-w-[70%]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[9px] bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.2 rounded font-bold uppercase tracking-wider">
            {work.category}
          </span>
          
          {/* Status indicator badge */}
          {work.status === WorkStatus.APPROVED ? (
            <span className="text-[9px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-0.2 rounded font-semibold">
              Đã phê duyệt
            </span>
          ) : work.status === WorkStatus.REJECTED ? (
            <span className="text-[9px] bg-rose-55 hover:bg-rose-100 bg-rose-50 text-rose-600 border border-rose-100 px-2 py-0.2 rounded font-semibold">
              Từ chối
            </span>
          ) : (
            <span className="text-[9px] bg-amber-50 text-amber-600 border border-amber-100 px-2 py-0.2 rounded font-semibold">
              Đang chờ duyệt
            </span>
          )}

          {isMyClaim && (
            <span className="text-[9px] bg-orange-50 text-orange-600 border border-orange-100 px-2 py-0.2 rounded font-bold">
              Khai báo bởi tôi
            </span>
          )}
        </div>

        <h3 className="font-bold text-slate-800 text-sm line-clamp-1 hover:text-orange-600 cursor-pointer" onClick={onSelectWork}>
          {work.title}
        </h3>

        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400 font-medium">
          <div>Tháng quy đổi: <strong className="text-slate-600">{work.month}</strong></div>
          <div className="border-l border-slate-200 h-3" />
          <div>Người khai báo: <strong className="text-slate-600">{work.reporterName}</strong></div>
          <div className="border-l border-slate-200 h-3" />
          <div>Cộng sự tham dự: <strong className="text-slate-600">{work.members.length} người</strong></div>
        </div>
      </div>

      {/* Converted Hours Summary Card */}
      <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end">
        <div className="text-right">
          <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Giờ quy đổi</div>
          <div className="text-md font-extrabold text-slate-800">
            {work.status === WorkStatus.APPROVED ? (
              <span className="text-emerald-600">+{work.totalHours}h</span>
            ) : (
              <span>{work.totalHours}h</span>
            )}
          </div>
          
          {/* Indication of current user hours if participates */}
          {isAllocated && (
            <div className="text-[9px] text-orange-600 font-semibold mt-0.5">
              Ghi nhận bạn: {myHours}h
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onSelectWork}
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-lg transition"
            title="Xem chi tiết"
          >
            <Eye className="w-4 h-4" />
          </button>

          {/* Edit / Delete only allowable if reporter && pending */}
          {isMyClaim && work.status === WorkStatus.PENDING && (
            <>
              <button
                onClick={onEdit}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-lg transition"
                title="Chỉnh sửa công việc"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={onDelete}
                className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition"
                title="Xóa khai báo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
