import { useState } from 'react';
import Layout from '@/src/components/Layout';
import { ChevronRight, User, Mail, Lock, Trash2, AlertCircle } from 'lucide-react';
import { useActivities } from '@/src/context/ActivityContext';

export default function SettingsPage() {
  const { deleteAllActivities } = useActivities();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAll = async () => {
    if (!window.confirm('警告：这将删除您发起的所有活动。此操作无法撤销。确定继续吗？')) return;
    
    setIsDeleting(true);
    const success = await deleteAllActivities();
    if (success) {
      alert('所有活动已成功删除');
    } else {
      alert('操作失败，请重试');
    }
    setIsDeleting(false);
  };

  return (
    <Layout title="账户设置" showBack>
      <div className="px-6 py-8">
        <div className="space-y-6">
          <section>
            <h3 className="text-sm font-bold text-secondary uppercase tracking-wider mb-4">基本信息</h3>
            <div className="bg-surface-container-lowest rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-outline-variant/20 cursor-pointer hover:bg-surface-container-low">
                <div className="flex items-center gap-3">
                  <User size={20} className="text-primary" />
                  <span className="font-medium">个人资料</span>
                </div>
                <ChevronRight size={18} className="text-outline" />
              </div>
              <div className="flex items-center justify-between p-4 border-b border-outline-variant/20 cursor-pointer hover:bg-surface-container-low">
                <div className="flex items-center gap-3">
                  <Mail size={20} className="text-primary" />
                  <span className="font-medium">邮箱绑定</span>
                </div>
                <ChevronRight size={18} className="text-outline" />
              </div>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-container-low">
                <div className="flex items-center gap-3">
                  <Lock size={20} className="text-primary" />
                  <span className="font-medium">修改密码</span>
                </div>
                <ChevronRight size={18} className="text-outline" />
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-error uppercase tracking-wider mb-4 px-2">危险区域</h3>
            <div className="bg-error/5 rounded-2xl border border-error/10 overflow-hidden">
              <button 
                onClick={handleDeleteAll}
                disabled={isDeleting}
                className="w-full flex items-center justify-between p-4 hover:bg-error/10 transition-colors"
              >
                <div className="flex items-center gap-3 text-error">
                  <Trash2 size={20} />
                  <span className="font-bold">{isDeleting ? '正在删除...' : '删除我发起的所有活动'}</span>
                </div>
                <ChevronRight size={18} className="text-error" />
              </button>
            </div>
            <div className="mt-3 px-4">
              <p className="text-[10px] text-error/60 leading-relaxed uppercase tracking-tighter">
                警告：此操作将永久从数据库中移除您的所有活动数据。
              </p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
