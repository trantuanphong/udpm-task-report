import React, { useState } from 'react';
import { 
  Users, 
  Shield, 
  Zap, 
  Search, 
  Mail, 
  Settings, 
  UserPlus, 
  Edit2, 
  Trash2, 
  X, 
  Check, 
  AlertCircle
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { 
  createUserProfile, 
  updateUserProfile, 
  deleteUserProfile 
} from '../lib/services';

interface LecturerStatsProps {
  users: UserProfile[];
  currentUser: { uid: string; email: string; name: string; role: UserRole };
  onRefresh: () => void;
}

export default function LecturerStats({
  users,
  currentUser,
  onRefresh
}: LecturerStatsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>(UserRole.LECTURER);

  const isHead = currentUser.role === UserRole.HEAD;

  const handleOpenAdd = () => {
    setIsEditing(false);
    setEditingUid(null);
    setFormName('');
    setFormEmail('');
    setFormRole(UserRole.LECTURER);
    setErrorMsg(null);
    setShowModal(true);
  };

  const handleOpenEdit = (usr: UserProfile) => {
    setIsEditing(true);
    setEditingUid(usr.uid);
    setFormName(usr.name);
    setFormEmail(usr.email);
    setFormRole(usr.role);
    setErrorMsg(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const name = formName.trim();
    const email = formEmail.trim().toLowerCase();
    const dept = 'Bộ môn Ứng dụng phần mềm';

    if (!name) {
      setErrorMsg("Vui lòng nhập Họ và tên giảng viên.");
      return;
    }
    if (!email) {
      setErrorMsg("Vui lòng nhập Email giảng viên.");
      return;
    }
    if (!email.endsWith('@fpt.edu.vn') && !email.endsWith('@fe.edu.vn') && !email.includes('@')) {
      setErrorMsg("Email không hợp lệ. Vui lòng sử dụng email FPT/FE (ví dụ: an@fpt.edu.vn).");
      return;
    }

    setLoading(true);
    try {
      if (isEditing && editingUid) {
        // Validation check for self-role changes
        if (editingUid === currentUser.uid && formRole !== UserRole.HEAD) {
          setErrorMsg("Bạn không thể tự hạ cấp hoặc hủy vai trò Chủ nhiệm bộ môn của chính mình.");
          setLoading(false);
          return;
        }

        await updateUserProfile(editingUid, {
          name,
          email,
          department: dept,
          role: formRole
        });
      } else {
        // Check duplicate email
        const isDuplicate = users.some(u => u.email.toLowerCase() === email);
        if (isDuplicate) {
          setErrorMsg("Email này đã được sử dụng bởi một giảng viên khác.");
          setLoading(false);
          return;
        }

        // Add pre-register profile
        const newUid = `user-${Date.now()}`;
        await createUserProfile({
          uid: newUid,
          name,
          email,
          department: dept,
          role: formRole
        });
      }

      setShowModal(false);
      onRefresh();
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Đã xảy ra lỗi khi lưu thông tin. Vui lòng kết nối server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (usr: UserProfile) => {
    if (usr.uid === currentUser.uid) {
      alert("Bạn không thể tự xóa tài khoản của chính mình.");
      return;
    }

    const conf = window.confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản giảng viên [ ${usr.name} ] khỏi bộ môn không?`);
    if (!conf) return;

    setErrorMsg(null);
    try {
      await deleteUserProfile(usr.uid);
      onRefresh();
    } catch (err: any) {
      console.error(err);
      alert("Lỗi khi xóa tài khoản giảng viên.");
    }
  };

  const filteredUsers = users.filter(usr => {
    const q = searchQuery.toLowerCase().trim();
    return !q || 
      usr.name.toLowerCase().includes(q) || 
      usr.email.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6" id="lecturers-registry-root">
      
      {/* Registry Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5" id="registry-title">
            <Users className="w-4 h-4 text-indigo-600" />
            Quản lý Tài khoản Giảng viên bộ môn
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-sans">
            Xem danh sách, thêm, chỉnh sửa và cấu hình phân quyền giảng viên trong hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50/50 grow md:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc Email giảng viên..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="text-xs bg-transparent focus:outline-none w-full font-sans"
            />
          </div>

          {/* Add button */}
          {isHead && (
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              id="btn-add-lecturer"
            >
              <UserPlus className="w-4 h-4" />
              Thêm Giảng viên
            </button>
          )}
        </div>
      </div>

      {/* Grid of instructors */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" id="lecturer-cards-grid">
        {filteredUsers.length === 0 ? (
          <div className="col-span-full bg-slate-50 p-12 rounded-2xl border border-slate-100/70 text-center text-slate-400 text-sm font-medium">
            Không tìm thấy thông tin giảng viên nào trong bộ môn.
          </div>
        ) : (
          filteredUsers.map((usr) => {
            const isMe = usr.uid === currentUser.uid;
            
            return (
              <div 
                key={usr.uid} 
                className={`bg-white rounded-xl border p-5 flex flex-col justify-between h-36 shadow-xs relative overflow-hidden transition hover:shadow-sm ${
                  isMe ? "border-orange-200 bg-orange-50/5" : "border-slate-100"
                }`}
                id={`card-lecturer-${usr.uid}`}
              >
                {/* User Info */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-extrabold text-slate-800 text-sm truncate">{usr.name}</h4>
                        {isMe && (
                          <span className="text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-black shrink-0 font-sans">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-1 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-350" />
                        {usr.email}
                      </div>
                    </div>

                    {/* Role indicator badge */}
                    <div className="shrink-0">
                      {usr.role === UserRole.HEAD ? (
                        <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-0.5 shadow-2xs">
                          <Shield className="w-3 h-3 text-indigo-500" />
                          Chủ nhiệm
                        </span>
                      ) : (
                        <span className="bg-slate-50 text-slate-500 border border-slate-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-0.5">
                          <Zap className="w-3 h-3 text-slate-400" />
                          Giảng viên
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Edit & Delete Action Panel */}
                {isHead && (
                  <div className="border-t border-slate-50 pt-3 flex items-center justify-between mt-auto">
                    <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                      <Settings className="w-3.5 h-3.5 text-slate-300" />
                      Hành động quản lý
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(usr)}
                        className="px-2.5 py-1 text-[10px] font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-100 transition flex items-center gap-1 cursor-pointer"
                        title="Sửa đổi thông tin chi tiết / Ủy quyền phân quyền"
                      >
                        <Edit2 className="w-3 h-3" />
                        Sửa & Ủy quyền
                      </button>

                      {!isMe && (
                        <button
                          onClick={() => handleDelete(usr)}
                          className="p-1 text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg transition cursor-pointer"
                          title="Xóa vĩnh viễn giảng viên"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Action Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="lecturer-form-modal">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 w-full max-w-md space-y-4 animate-scale-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm md:text-base">
                {isEditing ? `Sửa thông tin: ${formName}` : "Thêm Giảng viên Bộ môn mới"}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-100 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              {/* Họ tên */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700" htmlFor="inp-n">Họ và tên:</label>
                <input
                  id="inp-n"
                  type="text"
                  placeholder="Ví dụ: Nguyễn Văn Hải"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-sans"
                  required
                />
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700" htmlFor="inp-e">Email giảng viên:</label>
                <input
                  id="inp-e"
                  type="email"
                  placeholder="Ví dụ: hainv@fpt.edu.vn"
                  value={formEmail}
                  onChange={e => setFormEmail(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 font-mono"
                  required
                />
              </div>

              {/* Role Select - Delegate section */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700" htmlFor="inp-r">Phân quyền vai trò (Ủy quyền):</label>
                <select
                  id="inp-r"
                  value={formRole}
                  onChange={e => setFormRole(e.target.value as UserRole)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
                >
                  <option value={UserRole.LECTURER}>Giảng viên (Khai báo & Ghi nhận)</option>
                  <option value={UserRole.HEAD}>Chủ nhiệm bộ môn (Quản lý & Phê duyệt)</option>
                </select>
                <p className="text-[10px] text-slate-400 italic">
                  * Phân quyền Chủ nhiệm bộ môn cho phép người dùng phê duyệt tờ khai và sửa cấu hình danh mục.
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-650 transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  {loading && <span className="animate-spin mr-1">⌛</span>}
                  Xác nhận lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
