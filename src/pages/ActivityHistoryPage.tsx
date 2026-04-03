import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Trash2, ChevronLeft, Check } from 'lucide-react';
import Layout from '@/src/components/Layout';
import { Activity, useActivities } from '@/src/context/ActivityContext';
import { cn } from '@/src/lib/utils';

export default function ActivityHistoryPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const { deleteActivity, batchDeleteActivities, deleteAllActivities } = useActivities();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Batch management state
  const [isManageMode, setIsManageMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const title = type === 'joined' ? '已参加活动' : type === 'hosted' ? '已发起活动' : '收藏活动';

  useEffect(() => {
    fetch(`/api/activities/history/${type}`)
      .then(r => r.json())
      .then(data => setActivities(data))
      .catch(err => console.error('Failed to fetch history', err))
      .finally(() => setLoading(false));
  }, [type]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('确定要删除这个活动吗？')) return;
    
    setDeletingId(id);
    const success = await deleteActivity(id);
    if (success) {
      setActivities(prev => prev.filter(a => a.id !== id));
    } else {
      alert('删除失败，请重试');
    }
    setDeletingId(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`确定要删除选中的 ${selectedIds.length} 个活动吗？`)) return;

    setIsProcessing(true);
    const success = await batchDeleteActivities(selectedIds);
    if (success) {
      setActivities(prev => prev.filter(a => !selectedIds.includes(a.id)));
      setSelectedIds([]);
      setIsManageMode(false);
    } else {
      alert('批量删除失败');
    }
    setIsProcessing(false);
  };

  return (
    <Layout title={title} showBack>
      <div className="px-6 py-8">
        <div className="flex items-center justify-between mb-6">
           <h3 className="text-secondary text-xs font-bold uppercase tracking-widest">{activities.length} 个活动</h3>
           {type === 'hosted' && activities.length > 0 && (
             <div className="flex gap-2">
               <button 
                onClick={() => {
                  setIsManageMode(!isManageMode);
                  setSelectedIds([]);
                }}
                className={cn(
                  "text-xs font-bold px-3 py-1.5 rounded-lg transition-colors",
                  isManageMode ? "bg-primary text-on-primary" : "text-primary bg-primary/10"
                )}
               >
                 {isManageMode ? '完成' : '选择管理'}
               </button>
             </div>
           )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map(activity => (
              <div 
                key={activity.id} 
                onClick={() => isManageMode ? toggleSelect(activity.id) : navigate(`/activity/${activity.id}`)}
                className={cn(
                  "p-5 bg-surface-container-low rounded-2xl cursor-pointer hover:bg-surface-container-high transition-all relative group",
                  selectedIds.includes(activity.id) && "ring-2 ring-primary bg-surface-container-high"
                )}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    {isManageMode && (
                      <div className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                        selectedIds.includes(activity.id) ? "bg-primary border-primary" : "border-outline"
                      )}>
                        {selectedIds.includes(activity.id) && <Check size={12} className="text-on-primary" />}
                      </div>
                    )}
                    <h4 className="font-bold text-on-surface line-clamp-1 pr-8">{activity.title}</h4>
                  </div>
                  {type === 'hosted' && !isManageMode && (
                    <button 
                      onClick={(e) => handleDelete(e, activity.id)}
                      disabled={deletingId === activity.id}
                      className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-error bg-error/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-error/20 disabled:opacity-50"
                    >
                       {deletingId === activity.id ? (
                         <div className="animate-spin w-4 h-4 border-2 border-error border-t-transparent rounded-full"></div>
                       ) : <Trash2 size={18} />}
                    </button>
                  )}
                </div>
                {/* ... existing card content ... */}
                <div className="flex items-center gap-4 text-secondary text-[10px] font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-1.5 bg-surface-container-high px-2 py-1 rounded-md">
                    <Calendar size={12} />
                    <span>{activity.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-surface-container-high px-2 py-1 rounded-md">
                    <MapPin size={12} />
                    <span>{activity.location}</span>
                  </div>
                </div>
              </div>
            ))}
            {/* ... empty state ... */}
            {activities.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
                 <div className="w-16 h-16 bg-surface-container-high rounded-full flex items-center justify-center mb-4">
                   <Calendar size={32} />
                 </div>
                 <p className="text-secondary text-sm">暂无记录</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Batch Action Bar */}
      {isManageMode && (
        <div className="fixed bottom-0 left-0 right-0 p-6 glass border-t border-outline-variant/10 z-50 flex items-center justify-between gap-4">
          <p className="text-sm font-bold text-on-surface">已选择 {selectedIds.length} 项</p>
          <div className="flex gap-2">
            <button 
              onClick={() => setSelectedIds([])}
              className="px-4 py-2 text-xs font-bold text-on-surface bg-surface-container-high rounded-lg"
            >
              取消
            </button>
            <button 
              onClick={handleBatchDelete}
              disabled={selectedIds.length === 0 || isProcessing}
              className="px-6 py-2 text-xs font-bold text-on-error bg-error rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              {isProcessing ? <div className="animate-spin w-3 h-3 border-2 border-on-error border-t-transparent rounded-full"></div> : <><Trash2 size={14} /> 删除所选</>}
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}
