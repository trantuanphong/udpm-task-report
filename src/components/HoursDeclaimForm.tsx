import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Users, Calendar, Award, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { WorkClaim, WorkMember, WorkStatus } from '../types';
import { createWorkClaim, updateWorkClaim } from '../lib/services';

interface HoursDeclaimFormProps {
  currentUser: { uid: string; email: string; name: string };
  allLecturers: Array<{ email: string; name: string }>;
  editWork?: WorkClaim | null;
  categoriesList?: string[];
  onSuccess: () => void;
  onCancel?: () => void;
}

const DEFAULT_CATEGORIES = [
  'Cuộc thi',
  'Tutor/Phụ đạo',
  'Seminar/Workshop/Talkshow',
  'Xưởng',
  'Khác'
];

export default function HoursDeclaimForm({
  currentUser,
  allLecturers,
  editWork,
  categoriesList,
  onSuccess,
  onCancel
}: HoursDeclaimFormProps) {
  const activeCategories = categoriesList && categoriesList.length > 0 ? categoriesList : DEFAULT_CATEGORIES;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(activeCategories[0]);
  const [month, setMonth] = useState('');
  const [members, setMembers] = useState<WorkMember[]>([]);
  
  // State for adding a new member
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Initialize month to current month on build
  useEffect(() => {
    const d = new Date();
    const currentMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setMonth(currentMonth);

    // Default: Add current user as first member
    setMembers([
      {
        email: currentUser.email,
        name: currentUser.name,
        initialHours: 8,
        approvedHours: 8
      }
    ]);
  }, [currentUser]);

  // Handle dynamic category changes or reset
  useEffect(() => {
    if (activeCategories.length > 0 && !editWork) {
      setCategory(activeCategories[0]);
    }
  }, [categoriesList, editWork]);

  // Handle edit work state loading
  useEffect(() => {
    if (editWork) {
      setTitle(editWork.title);
      setDescription(editWork.description || '');
      setCategory(editWork.category);
      setMonth(editWork.month);
      setMembers(editWork.members.map(m => ({ ...m })));
    }
  }, [editWork]);

  // Lecturer auto-completion helpers
  const handleEmailSelection = (email: string) => {
    setNewMemberEmail(email);
    const lecturer = allLecturers.find(l => l.email === email);
    if (lecturer) {
      setNewMemberName(lecturer.name);
    }
  };

  const addMember = () => {
    setErrorToast(null);
    if (!newMemberEmail.trim()) {
      setErrorToast("Vui lòng nhập Email giảng viên.");
      return;
    }

    const emailPattern = /^[a-zA-Z0-9._%+-]+@(fpt\.edu\.vn|fe\.edu\.vn)$/i;
    if (!emailPattern.test(newMemberEmail.trim())) {
      setErrorToast("Email phải thuộc tên miền trường (@fpt.edu.vn hoặc @fe.edu.vn).");
      return;
    }

    if (members.some(m => m.email.toLowerCase() === newMemberEmail.trim().toLowerCase())) {
      setErrorToast("Giảng viên này đã có trong danh sách tham gia.");
      return;
    }

    const finalName = newMemberName.trim() || newMemberEmail.split('@')[0];

    setMembers([
      ...members,
      {
        email: newMemberEmail.trim().toLowerCase(),
        name: finalName,
        initialHours: 4, // Default hours
        approvedHours: 4
      }
    ]);

    setNewMemberEmail('');
    setNewMemberName('');
    setSuccessToast("Đã thêm thành viên mới!");
    setTimeout(() => setSuccessToast(null), 2000);
  };

  const removeMember = (emailToRemoval: string) => {
    setMembers(members.filter(m => m.email !== emailToRemoval));
  };

  const updateMemberHours = (email: string, hours: number) => {
    setMembers(
      members.map(m => {
        if (m.email === email) {
          return {
            ...m,
            initialHours: Math.max(0, hours),
            approvedHours: Math.max(0, hours) // Initially approved is set same as initial declared
          };
        }
        return m;
      })
    );
  };

  const getSumHours = () => {
    return members.reduce((sum, m) => sum + m.initialHours, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorToast(null);

    if (!title.trim()) {
      setErrorToast("Vui lòng nhập tên công việc.");
      return;
    }
    if (!month) {
      setErrorToast("Vui lòng nhập tháng quy đổi.");
      return;
    }
    if (members.length === 0) {
      setErrorToast("Công việc cần có ít nhất 1 thành viên ghi nhận giờ công.");
      return;
    }

    setLoading(true);
    const sum = getSumHours();
    const emails = members.map(m => m.email.toLowerCase());

    try {
      if (editWork) {
        // Enforce strict ownership check: nobody can edit claims not matching their uid
        if (editWork.reporterId !== currentUser.uid) {
          setErrorToast("LỖI: Bạn không được quyền sửa phần khai báo không phải của bản thân!");
          setLoading(false);
          return;
        }
        await updateWorkClaim(
          editWork.id,
          {
            title: title.trim(),
            description: description.trim(),
            category,
            month,
            totalHours: sum,
            members,
            memberEmails: emails
          },
          currentUser.name
        );
        setSuccessToast("Đã cập nhật công việc khai báo thành công!");
      } else {
        await createWorkClaim({
          reporterId: currentUser.uid,
          reporterEmail: currentUser.email,
          reporterName: currentUser.name,
          title: title.trim(),
          description: description.trim(),
          category,
          month,
          totalHours: sum,
          members,
          memberEmails: emails
        });
        setSuccessToast("Khai báo công việc mới thành công! Đang chờ duyệt.");
      }

      setTimeout(() => {
        onSuccess();
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setErrorToast("Đã xảy ra lỗi khi lưu thông tin. Hãy kiểm tra các quy tắc bảo mật.");
    } finally {
      setLoading(false);
    }
  };

  // Find suggested lecturers (filtering already-added ones)
  const suggestedLecturers = allLecturers.filter(
    l => l.email.toLowerCase().includes(newMemberEmail.toLowerCase()) &&
         !members.some(m => m.email.toLowerCase() === l.email.toLowerCase()) &&
         newMemberEmail.length > 1
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden" id="declaim-form-container">
      <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800" id="form-title">
            {editWork ? "Chỉnh sửa công việc khai báo" : "Khai báo công việc giờ Quy đổi"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bộ môn Ứng dụng phần mềm • FPT Polytechnic
          </p>
        </div>
        <div className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
          <Award className="w-3.5 h-3.5" />
          Khai báo giờ công tác
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {errorToast && (
          <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100" id="error-toast">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorToast}</span>
          </div>
        )}

        {successToast && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-600 rounded-lg text-sm border border-emerald-100 animate-pulse" id="success-toast">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Work Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="claim-title">
              Tên công việc / Hoạt động chuyên môn *
            </label>
            <input
              id="claim-title"
              type="text"
              placeholder="VD: Biên soạn đề cương chi tiết môn Học máy nâng cao (Machine Learning)..."
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 bg-slate-50/50"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600" htmlFor="claim-category">
              Phân loại danh mục chuyên môn *
            </label>
            <select
              id="claim-category"
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
              disabled={loading}
            >
              {activeCategories.map((cat, i) => (
                <option key={i} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600" htmlFor="claim-month">
              Tháng quy đổi thực tế (YYYY-MM) *
            </label>
            <div className="relative">
              <input
                id="claim-month"
                type="month"
                value={month}
                onChange={e => setMonth(e.target.value)}
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="claim-desc">
              Mô tả nội dung công việc & Minh chứng thực hiện (đường dẫn Drive...)
            </label>
            <textarea
              id="claim-desc"
              rows={3}
              placeholder="Ghi rõ vai trò, nội dung thực hiện cụ thể và bổ sung link kết quả (nếu có)..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-slate-50/50"
              disabled={loading}
            />
          </div>
        </div>

        {/* Collaborators Section */}
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5" id="members-heading">
              <Users className="w-4 h-4 text-orange-500" />
              Thành viên tham gia & Giờ quy đổi khai báo
            </h3>
            <span className="text-xs text-slate-500 font-medium">
              Số người: {members.length} • Tổng giờ: <strong className="text-orange-600 text-sm">{getSumHours()}h</strong>
            </span>
          </div>

          {/* Add member inputs */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-3">
            <p className="text-xs font-medium text-slate-500">
              Thêm cộng sự bộ môn tham gia dự án công việc này:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Email giảng viên (@fpt.edu.vn / @fe.edu.vn)"
                  value={newMemberEmail}
                  onChange={e => setNewMemberEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
                  disabled={loading}
                />
                
                {/* Auto Suggestions */}
                {suggestedLecturers.length > 0 && (
                  <div className="absolute left-0 right-0 top-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-32 overflow-y-auto mt-1 z-10">
                    {suggestedLecturers.map((lect, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleEmailSelection(lect.email)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0 block"
                      >
                        <span className="font-semibold">{lect.name}</span>{" "}
                        <span className="text-slate-400">({lect.email})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Họ và tên giảng viên (Tùy chọn)"
                  value={newMemberName}
                  onChange={e => setNewMemberName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={addMember}
                  className="bg-slate-800 text-white p-2 rounded-lg hover:bg-slate-700 transition shrink-0 flex items-center justify-center aspect-square"
                  disabled={loading}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Members Table / Hours Input */}
          <div className="border border-slate-100 rounded-xl overflow-hidden text-sm">
            <table className="w-full text-left" id="members-hours-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="p-3">Giảng viên ghi nhận</th>
                  <th className="p-3 w-32 text-center">Số giờ đề xuất</th>
                  <th className="p-3 w-16 text-center">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="p-3">
                      <div>
                        <div className="font-semibold text-slate-700 flex items-center gap-1">
                          {member.name}
                          {member.email === currentUser.email && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-100 px-1.5 py-0.2 rounded font-normal">
                              Người khai báo
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-slate-400">{member.email}</div>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max="200"
                          value={member.initialHours}
                          onChange={e => updateMemberHours(member.email, parseInt(e.target.value) || 0)}
                          className="w-16 text-center px-1.5 py-1 border border-slate-200 rounded focus:outline-none focus:border-orange-500 text-sm font-semibold"
                          disabled={loading}
                        />
                        <span className="text-xs text-slate-400 font-medium">giờ</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      {member.email === currentUser.email ? (
                        <span className="text-slate-300 text-xs">-</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => removeMember(member.email)}
                          className="text-slate-400 hover:text-red-500 transition p-1 rounded hover:bg-red-50"
                          disabled={loading}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Submit Controls */}
        <div className="border-t border-slate-100 pt-5 flex items-center justify-end gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition"
              disabled={loading}
            >
              Hủy bỏ
            </button>
          )}
          <button
            type="submit"
            className="text-xs bg-orange-600 hover:bg-orange-500 text-white font-semibold py-1.5 px-4 rounded-lg shadow-sm border border-orange-700 shadow-orange-100 hover:border-orange-600 flex items-center gap-2 transition"
            disabled={loading}
          >
            {loading ? "Đang xử lý..." : editWork ? "Lưu thay đổi" : "Gửi khai báo công việc"}
          </button>
        </div>
      </form>
    </div>
  );
}
