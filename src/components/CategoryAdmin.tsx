import React, { useState } from 'react';
import { 
  Tag, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  AlertTriangle, 
  RefreshCw, 
  Save 
} from 'lucide-react';
import { saveCategories } from '../lib/services';

interface CategoryAdminProps {
  initialCategories: string[];
  onRefresh: () => void;
}

const DEFAULT_CATEGORIES = [
  'Cuộc thi',
  'Tutor/Phụ đạo',
  'Seminar/Workshop/Talkshow',
  'Xưởng',
  'Khác'
];

export default function CategoryAdmin({
  initialCategories,
  onRefresh
}: CategoryAdminProps) {
  const [categories, setCategories] = useState<string[]>([...initialCategories]);
  const [newCategory, setNewCategory] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Add new
  const handleAddCategory = () => {
    setErrorToast(null);
    setSuccessToast(null);
    const trimmed = newCategory.trim();
    if (!trimmed) {
      setErrorToast("Vui lòng nhập tên danh mục.");
      return;
    }
    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorToast("Danh mục này đã tồn tại trong hệ thống.");
      return;
    }
    setCategories([...categories, trimmed]);
    setNewCategory('');
  };

  // Start edit
  const startEdit = (index: number, text: string) => {
    setEditingIndex(index);
    setEditingText(text);
    setErrorToast(null);
    setSuccessToast(null);
  };

  // Save edit key
  const handleSaveEdit = (index: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) {
      setErrorToast("Tên danh mục không thể để trống.");
      return;
    }
    if (categories.some((c, idx) => idx !== index && c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorToast("Danh mục mới bị trùng lặp với danh mục khác.");
      return;
    }
    const copy = [...categories];
    copy[index] = trimmed;
    setCategories(copy);
    setEditingIndex(null);
  };

  // Delete
  const handleDeleteCategory = (index: number) => {
    setErrorToast(null);
    setSuccessToast(null);
    if (categories.length <= 1) {
      setErrorToast("Hệ thống phải có ít nhất 1 phân loại danh mục chuyên môn.");
      return;
    }
    const filtered = categories.filter((_, idx) => idx !== index);
    setCategories(filtered);
  };

  // Reset to static defaults
  const handleResetToDefaults = () => {
    setErrorToast(null);
    setSuccessToast(null);
    if (window.confirm("Bạn có chắc chắn muốn khôi phục danh mục về 6 giá trị mặc định của nhà trường?")) {
      setCategories([...DEFAULT_CATEGORIES]);
    }
  };

  // Sync to database
  const handleSyncToDatabase = async () => {
    setErrorToast(null);
    setSuccessToast(null);
    setLoading(true);
    try {
      await saveCategories(categories);
      setSuccessToast("Đã đồng bộ danh mục chuyên môn thành công lên Firestore!");
      onRefresh();
    } catch (e: any) {
      console.error(e);
      setErrorToast("Không thể lưu danh mục chuyên môn. Thử khôi phục kết nối và bấm lưu lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6" id="category-admin-tab">
      
      {/* Title */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2">
        <h2 className="text-base md:text-lg font-extrabold text-slate-800 flex items-center gap-2">
          <Tag className="w-5 h-5 text-indigo-600" />
          Quản trị Phân loại Danh mục Chuyên môn bộ môn
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed font-sans">
          Trang cấu hình dành riêng cho Chủ nhiệm bộ môn (HOD). Danh sách hiển thị dưới đây sẽ được áp dụng trực tiếp cho tất cả Giảng viên bộ môn khi họ tạo tờ khai báo giờ công mới. Hãy đảm bảo các phân phối của bạn là chuẩn chỉ.
        </p>
      </div>

      {/* Notifications */}
      {errorToast && (
        <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-100 flex items-center gap-2" id="cat-error">
          <AlertTriangle className="w-4 h-4 text-red-500 grow-0 shrink-0" />
          <span>{errorToast}</span>
        </div>
      )}
      {successToast && (
        <div className="p-3 bg-emerald-50 text-emerald-850 text-xs font-semibold rounded-xl border border-emerald-150 flex items-center gap-2 animate-fade-in" id="cat-success">
          <Check className="w-4 h-4 text-emerald-600 grow-0 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Form and List container */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        
        {/* Left column: categories list */}
        <div className="md:col-span-3 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">Danh mục chuyên môn hiện tại ({categories.length})</span>
            <button
              onClick={handleResetToDefaults}
              className="text-[10px] font-bold text-slate-500 hover:text-orange-600 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1 transition cursor-pointer"
              title="Khôi phục danh mục chuẩn"
            >
              <RefreshCw className="w-3 h-3" /> Mặc định
            </button>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {categories.map((cat, i) => (
              <div 
                key={i}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition gap-2"
                id={`cat-record-item-${i}`}
              >
                {editingIndex === i ? (
                  <div className="flex items-center gap-1.5 grow animate-fade-in">
                    <input 
                      type="text"
                      value={editingText}
                      onChange={e => setEditingText(e.target.value)}
                      className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg grow bg-white focus:outline-indigo-500"
                    />
                    <button 
                      onClick={() => handleSaveEdit(i)}
                      className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition shrink-0 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setEditingIndex(null)}
                      className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg transition shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-xs font-bold text-slate-700 truncate p-0.5">{cat}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(i, cat)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                        title="Đổi tên danh mục"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(i)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Xóa danh mục"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Sync Button */}
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleSyncToDatabase}
              disabled={loading}
              className="w-full md:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              id="btn-sync-categories"
            >
              <Save className="w-4 h-4" />
              {loading ? "Đang đồng bộ..." : "Lưu & Áp dụng Danh mục"}
            </button>
          </div>
        </div>

        {/* Right column: create form */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-indigo-50/70 p-5 rounded-2xl border border-indigo-100/50 space-y-4">
            <h3 className="text-xs font-extrabold uppercase text-indigo-950 tracking-wider">Thêm danh mục mới</h3>
            
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-indigo-700" htmlFor="new-cat-label">Tên danh mục chuyên môn mới:</label>
                <input
                  id="new-cat-label"
                  type="text"
                  placeholder="Ví dụ: Tham gia Hiệp hội Chuyên môn"
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-indigo-200/50 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                  onKeyDown={e => { if (e.key === 'Enter') handleAddCategory(); }}
                />
              </div>

              <button
                onClick={handleAddCategory}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-750 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm danh mục
              </button>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-[10px] font-sans text-slate-400 leading-relaxed">
            * <strong>Lưu ý quan trọng</strong>: Khi bạn xóa hoặc thay đổi tên danh mục chuyên môn ở đây, các hoạt động đã khai báo từ trước của giảng viên vẫn giữ nguyên phân loại cũ để tránh mất thông tin lịch sử. Tuy nhiên, các khai báo mới bắt buộc phải chọn từ các danh mục được cập nhật.
          </div>
        </div>

      </div>
    </div>
  );
}
