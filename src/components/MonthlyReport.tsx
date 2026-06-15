import React, { useState } from 'react';
import { FileDown, Calendar, Search, Filter, BookOpen, Layers, Users, TrendingUp, CheckSquare, Printer } from 'lucide-react';
import { WorkClaim, WorkStatus } from '../types';

interface MonthlyReportProps {
  works: WorkClaim[];
  monthFilter: string;
  setMonthFilter: (value: string) => void;
  months: string[];
}

export default function MonthlyReport({ works, monthFilter, setMonthFilter, months }: MonthlyReportProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [printPreviewMode, setPrintPreviewMode] = useState(false);

  // Categories list
  const categories = Array.from(new Set(works.map(w => w.category)));

  // Filter works by selectors
  const filteredWorks = works.filter(w => {
    const matchesMonth = monthFilter === 'all' || w.month === monthFilter;
    const matchesCategory = selectedCategory === 'all' || w.category === selectedCategory;
    
    const searchLower = searchQuery.toLowerCase().trim();
    const matchesSearch = !searchLower || 
      w.title.toLowerCase().includes(searchLower) ||
      w.reporterName.toLowerCase().includes(searchLower) ||
      w.reporterEmail.toLowerCase().includes(searchLower) ||
      w.members.some(m => 
        m.name.toLowerCase().includes(searchLower) || 
        m.email.toLowerCase().includes(searchLower)
      );

    return matchesMonth && matchesCategory && matchesSearch;
  });

  // Calculate statistics for filtered works
  const stats = {
    totalClaims: filteredWorks.length,
    approved: filteredWorks.filter(w => w.status === WorkStatus.APPROVED).length,
    pending: filteredWorks.filter(w => w.status === WorkStatus.PENDING).length,
    rejected: filteredWorks.filter(w => w.status === WorkStatus.REJECTED).length,
    
    // Sum of initial proposed hours vs approved converted hours
    totalDeclaredHours: filteredWorks.reduce((sum, w) => sum + w.totalHours, 0),
    totalApprovedHours: filteredWorks.reduce((sum, w) => {
      if (w.status === WorkStatus.APPROVED) {
        return sum + w.totalHours;
      }
      return sum;
    }, 0)
  };

  // Compile detailed list of hours per collaborator for the selected filters
  const lecturerMap: { [email: string]: { name: string, declared: number, approved: number } } = {};
  filteredWorks.forEach(w => {
    w.members.forEach(m => {
      if (!lecturerMap[m.email]) {
        lecturerMap[m.email] = { name: m.name, declared: 0, approved: 0 };
      }
      lecturerMap[m.email].declared += m.initialHours;
      if (w.status === WorkStatus.APPROVED) {
        lecturerMap[m.email].approved += m.approvedHours;
      }
    });
  });

  const aggregateLecturers = Object.entries(lecturerMap).map(([email, info]) => ({
    email,
    ...info
  })).sort((a, b) => b.approved - a.approved);

  // Export to Excel / UTF-8 CSV Function
  const exportToExcel = () => {
    // CSV Header row
    let csvContent = "\uFEFF"; // UTF-8 BOM for Excel compatibility with Vietnamese characters
    csvContent += "BÁO CÁO TỔNG HỢP GIỜ CÔNG TÁC QUY ĐỔI - BỘ MÔN ỨNG DỤNG PHẦN MỀM\n";
    csvContent += `Tháng báo cáo: ${monthFilter === 'all' ? "Tất cả" : monthFilter}\n\n`;
    
    // Section 1: Aggregate per lecturer
    csvContent += "--- THỐNG KÊ GIỜ CÔNG THEO GIẢNG VIÊN ---\n";
    csvContent += "Họ và tên,Email Giảng viên,Tháng,Tổng giờ khai báo (h),Tổng giờ duyệt quy đổi (h)\n";
    aggregateLecturers.forEach(item => {
      csvContent += `"${item.name}","${item.email}","${monthFilter === 'all' ? 'Tổng hợp' : monthFilter}",${item.declared},${item.approved}\n`;
    });
    csvContent += "\n\n";

    // Section 2: Detailed tasks
    csvContent += "--- CHI TIẾT DANH SÁCH HOẠT ĐỘNG KHAI BÁO ---\n";
    csvContent += "Tên hoạt động,Danh mục,Người khai báo,Email,Thành viên & Giờ nhận,Trạng thái khai báo,Tổng giờ hoạt động,Ghi chú của Bộ môn\n";
    
    filteredWorks.forEach(w => {
      const memberHoursDesc = w.members.map(m => `${m.name} (${m.email}): ${m.initialHours}h/${m.approvedHours}h`).join("; ");
      const statusText = w.status === WorkStatus.APPROVED ? "Đã duyệt" : w.status === WorkStatus.REJECTED ? "Từ chối" : "Đang chờ";
      csvContent += `"${w.title.replace(/"/g, '""')}","${w.category}","${w.reporterName}","${w.reporterEmail}","${memberHoursDesc}","${statusText}",${w.totalHours},"${(w.headNote || '').replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `BaoCao_GioCong_BomonUDPM_${monthFilter === 'all' ? "Tonghop" : monthFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerPrint = () => {
    setPrintPreviewMode(true);
    setTimeout(() => {
      window.print();
      setPrintPreviewMode(false);
    }, 500);
  };

  return (
    <div className="space-y-6" id="report-view-root">
      
      {/* Search and Filters panel */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5" id="report-panel-title">
              <Filter className="w-4 h-4 text-orange-500" />
              Bộ lọc & Trích xuất Báo cáo tháng
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Thống kê tổng hợp số liệu để phục vụ kiểm toán bộ môn và xuất tài liệu.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportToExcel}
              className="text-xs bg-emerald-50 text-emerald-600 font-semibold px-3 py-1.5 rounded-lg border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1.5 transition"
              id="btn-export-excel"
            >
              <FileDown className="w-3.5 h-3.5" />
              Xuất Excel
            </button>
            <button
              onClick={triggerPrint}
              className="text-xs bg-slate-800 text-white font-semibold px-3 py-1.5 rounded-lg hover:bg-slate-700 flex items-center gap-1.5 transition"
              id="btn-print-pdf"
            >
              <Printer className="w-3.5 h-3.5" />
              In PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={monthFilter}
              onChange={e => setMonthFilter(e.target.value)}
              className="text-xs bg-transparent focus:outline-none w-full font-medium"
            >
              <option value="all">Tất cả thời gian</option>
              {months.map((m, i) => (
                <option key={i} value={m}>Tháng {m.split('-')[1]}/{m.split('-')[0]}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50">
            <Layers className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="text-xs bg-transparent focus:outline-none w-full font-medium text-slate-700"
            >
              <option value="all">Tất cả danh mục công việc</option>
              {categories.map((cat, i) => (
                <option key={i} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên giảng viên, hoạt động..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="text-xs bg-transparent focus:outline-none w-full"
            />
          </div>
        </div>
      </div>

      {/* Numerical Stats overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="report-counters">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-orange-50 text-orange-600">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Mục khai báo</div>
            <div className="text-xl font-bold text-slate-800">{stats.totalClaims}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Đã phê duyệt</div>
            <div className="text-xl font-bold text-slate-800">
              {stats.approved} <span className="text-xs text-slate-400 font-normal">({stats.approved}/{stats.totalClaims})</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Khai báo ban đầu</div>
            <div className="text-xl font-bold text-slate-800">{stats.totalDeclaredHours}h</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-teal-50 text-teal-600">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Giờ duyệt quy đổi</div>
            <div className="text-xl font-bold text-emerald-600">{stats.totalApprovedHours}h</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Lecturer breakdown summary column */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm lg:col-span-1 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-700">Tóm tắt giờ công theo giảng viên</h4>
            <p className="text-xs text-slate-400 mt-0.5">Xếp hạng và khối lượng phân công.</p>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {aggregateLecturers.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Không có dữ liệu giảng viên phù hợp.</p>
            ) : (
              aggregateLecturers.map((item, i) => (
                <div key={i} className="flex items-center justify-between border-b border-slate-50 pb-2.5 last:border-0 last:pb-0">
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold text-slate-800 truncate">{item.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{item.email}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-emerald-600">{item.approved}h</span>
                    <div className="text-[10px] text-slate-400">của {item.declared}h</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Aggregate Detailed Grid */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-700">
              Chi tiết hoạt động {monthFilter === 'all' ? 'tất cả thời gian' : `tháng ${monthFilter.split('-')[1]}/${monthFilter.split('-')[0]}`}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">Chi tiết phân vùng giờ công tương tác.</p>
          </div>

          <div className="border border-slate-100 rounded-xl overflow-hidden text-sm max-h-[380px] overflow-y-auto">
            <table className="w-full text-left" id="report-detailed-grid">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-3">Công việc</th>
                  <th className="p-3">Người khai báo</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-center w-20">Giờ duyệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWorks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400 italic text-xs">
                      Không tìm thấy công việc khai báo nào trong khoảng lựa chọn.
                    </td>
                  </tr>
                ) : (
                  filteredWorks.map((w, i) => (
                    <tr key={i} className="hover:bg-slate-50/45 text-xs">
                      <td className="p-3">
                        <div className="font-bold text-slate-800 line-clamp-1">{w.title}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">{w.category}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium text-slate-700">{w.reporterName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{w.reporterEmail}</div>
                      </td>
                      <td className="p-3 text-center">
                        {w.status === WorkStatus.APPROVED ? (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            Chấp thuận
                          </span>
                        ) : w.status === WorkStatus.REJECTED ? (
                          <span className="bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            Từ chối
                          </span>
                        ) : (
                          <span className="bg-amber-50 text-amber-700 border border-amber-101 px-2 py-0.5 rounded-full text-[10px] font-bold">
                            Chờ duyệt
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center font-bold text-slate-800">
                        {w.status === WorkStatus.REJECTED ? 0 : w.totalHours}h
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* PRINT-PREVIEW HIDDEN BLOCK FOR WINDOW PRINT */}
      {printPreviewMode && (
        <div className="fixed inset-0 bg-white z-[9999] p-8 overflow-y-auto text-black font-sans" id="academic-print-page">
          <div className="text-center space-y-2 border-b border-slate-800 pb-5">
            <div className="text-xs uppercase font-semibold">TẬP ĐOÀN FPT • TRƯỜNG CAO ĐẲNG FPT POLYTECHNIC</div>
            <div className="text-md font-bold uppercase tracking-wider">HỘI ĐỒNG BAN CHỦ NHIỆM BỘ MÔN ỨNG DỤNG PHẦN MỀM</div>
            <div className="text-xl font-bold uppercase text-slate-900 mt-2">BẢN TỔNG HỢP VÀ QUY ĐỔI GIỜ CÔNG TÁC PHÊ DUYỆT</div>
            <div className="text-xs italic text-slate-600">Thời gian: {monthFilter === 'all' ? 'Tất cả' : `Tháng ${monthFilter.split('-')[1]}/${monthFilter.split('-')[0]}`} • Biên soạn tự động từ hệ thống Firestore Auth</div>
          </div>

          <div className="mt-8 space-y-6">
            <div>
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 pb-1 mb-2">I. Bảng thống kê giờ công theo giảng viên</h3>
              <table className="w-full text-left text-xs border border-collapse border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-2 font-bold">STT</th>
                    <th className="border border-slate-300 p-2 font-bold">Họ và tên</th>
                    <th className="border border-slate-300 p-2 font-bold">Email</th>
                    <th className="border border-slate-300 p-2 text-center font-bold">Số giờ tự khai báo</th>
                    <th className="border border-slate-300 p-2 text-center font-bold">Số giờ được duyệt (quy đổi)</th>
                  </tr>
                </thead>
                <tbody>
                  {aggregateLecturers.map((item, id) => (
                    <tr key={id}>
                      <td className="border border-slate-300 p-2">{id + 1}</td>
                      <td className="border border-slate-300 p-2 font-semibold">{item.name}</td>
                      <td className="border border-slate-300 p-2">{item.email}</td>
                      <td className="border border-slate-300 p-2 text-center">{item.declared}h</td>
                      <td className="border border-slate-300 p-2 text-center font-bold text-slate-900">{item.approved}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase border-b border-slate-300 pb-1 mb-2">II. Danh sách hoạt động chi tiết phê duyệt trong tháng</h3>
              <table className="w-full text-left text-xs border border-collapse border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-2 font-bold">STT</th>
                    <th className="border border-slate-300 p-2 font-bold">Hoạt động chuyên môn</th>
                    <th className="border border-slate-300 p-2 font-bold">Danh mục</th>
                    <th className="border border-slate-300 p-2 font-bold">Người khai báo</th>
                    <th className="border border-slate-300 p-2 text-center font-bold">Thành viên & phân chia giờ</th>
                    <th className="border border-slate-300 p-2 text-center font-bold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWorks.map((w, id) => (
                    <tr key={id}>
                      <td className="border border-slate-300 p-2">{id + 1}</td>
                      <td className="border border-slate-300 p-2 font-semibold">{w.title}</td>
                      <td className="border border-slate-300 p-2">{w.category}</td>
                      <td className="border border-slate-300 p-2">{w.reporterName}</td>
                      <td className="border border-slate-300 p-2 text-xs">
                        {w.members.map(m => `${m.name}: ${m.approvedHours}h`).join(', ')}
                      </td>
                      <td className="border border-slate-300 p-2 text-center font-semibold uppercase">
                        {w.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-2 mt-12 text-center text-xs">
            <div>
              <p className="font-semibold text-slate-700">Người lập báo cáo</p>
              <p className="text-slate-400 mt-12">(Ký và ghi rõ họ tên)</p>
            </div>
            <div>
              <p className="font-bold text-slate-800">Chủ nhiệm Bộ môn duyệt</p>
              <p className="text-slate-400 mt-12">(Ký và ghi rõ họ tên)</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
