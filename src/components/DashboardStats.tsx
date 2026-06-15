import React from 'react';
import { CheckCircle2, Clock, Plus } from 'lucide-react';

interface DashboardStatsProps {
  approvedHours: number;
  pendingHours: number;
  onOpenDeclaimForm: () => void;
  monthFilter: string;
}

export default function DashboardStats({
  approvedHours,
  pendingHours,
  onOpenDeclaimForm,
  monthFilter
}: DashboardStatsProps) {
  const monthDisplay = monthFilter === 'all' 
    ? 'Tất cả thời gian' 
    : `Tháng ${monthFilter.split('-')[1]}/${monthFilter.split('-')[0]}`;

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm relative overflow-hidden" id="lecturer-summary-panel">
      {/* Abstract lines */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl -mr-10 -mt-10" />
      
      <div className="font-extrabold uppercase tracking-widest text-[9px] text-orange-400">
        Phân bổ cá nhân ({monthDisplay})
      </div>
      <h3 className="text-md font-bold mt-1">Giờ quy đổi nhận định</h3>
      <p className="text-[10px] text-slate-400">Thống kê giờ được ghi nhận của bạn</p>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/30">
          <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-450" />
            Đã duyệt
          </div>
          <div className="text-xl font-black mt-1 text-emerald-455">{approvedHours}h</div>
        </div>
        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/30">
          <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-450" />
            Chờ duyệt
          </div>
          <div className="text-xl font-black mt-1 text-amber-455">{pendingHours}h</div>
        </div>
      </div>

      <button
        onClick={onOpenDeclaimForm}
        className="w-full mt-5 bg-orange-600 hover:bg-orange-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-orange-950/20"
        id="trigger-declaim-form-btn"
      >
        <Plus className="w-4 h-4" />
        Khai báo công việc mới
      </button>
    </div>
  );
}
