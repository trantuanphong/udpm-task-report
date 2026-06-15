import React from 'react';
import { Search } from 'lucide-react';
import { WorkStatus } from '../types';

interface TaskFilterHeaderProps {
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  searchFilter: string;
  setSearchFilter: (value: string) => void;
  monthFilter: string;
  setMonthFilter: (value: string) => void;
  categories: string[];
  months: string[];
}

export default function TaskFilterHeader({
  categoryFilter,
  setCategoryFilter,
  statusFilter,
  setStatusFilter,
  searchFilter,
  setSearchFilter,
  monthFilter,
  setMonthFilter,
  categories,
  months
}: TaskFilterHeaderProps) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={monthFilter}
          onChange={e => setMonthFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 focus:outline-none focus:border-orange-500"
        >
          <option value="all">Tất cả thời gian</option>
          {months.map((m, i) => (
            <option key={i} value={m}>Tháng {m.split('-')[1]}/{m.split('-')[0]}</option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 focus:outline-none focus:border-orange-500"
        >
          <option value="all">Tất cả danh mục</option>
          {categories.map((cat, i) => (
            <option key={i} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 focus:outline-none focus:border-orange-500"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value={WorkStatus.PENDING}>Đang chờ duyệt</option>
          <option value={WorkStatus.APPROVED}>Đã duyệt</option>
          <option value={WorkStatus.REJECTED}>Từ chối</option>
        </select>
      </div>

      <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50/50 w-full md:w-60">
        <Search className="w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          placeholder="Tìm theo tên hoạt động..."
          value={searchFilter}
          onChange={e => setSearchFilter(e.target.value)}
          className="text-xs bg-transparent focus:outline-none w-full"
        />
      </div>
    </div>
  );
}
