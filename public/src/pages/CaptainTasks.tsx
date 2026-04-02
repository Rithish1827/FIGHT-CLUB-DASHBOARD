import React, { useState, useEffect } from 'react';
import { getAllMembers, getAllTasks, addTask, approveTaskCompletion, rejectTaskCompletion, deleteTask } from '../lib/store';
import type { User, AppTask } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { ClipboardList, PlusCircle } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';
import toast from 'react-hot-toast';

export const CaptainTasks: React.FC = () => {
  const { user: currentUser } = useAuth();
  
  const [approvedMembers, setApprovedMembers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<AppTask[]>([]);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState<string[]>([]);
  const [pointsValue, setPointsValue] = useState(10);
  const [dataLoading, setDataLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setDataLoading(true);
    try {
      const allMembers = await getAllMembers();
      setApprovedMembers(allMembers.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN'));
      
      const allTasks = await getAllTasks();
      setTasks(allTasks);
    } catch (e) {
      console.error("Failed to load data", e);
    } finally {
      setDataLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || assignedTo.length === 0 || !currentUser) return;
    
    await Promise.all(
      assignedTo.map(memberId => addTask({
        title,
        description,
        assignedTo: memberId,
        pointsValue: Number(pointsValue),
        assignedBy: currentUser.id
      }))
    );
    
    setTitle('');
    setDescription('');
    setAssignedTo([]);
    setPointsValue(10);
    toast.success('Tasks assigned successfully and notifications sent.');
    loadData(); 
  };

  const handleApproveTask = async (taskId: string, memberId: string, finalPoints: number) => {
    await approveTaskCompletion(taskId, memberId, finalPoints);
    toast.success('Task approved successfully.');
    loadData();
  };

  const handleRejectTask = async (taskId: string) => {
    await rejectTaskCompletion(taskId);
    toast.success('Task rejected.');
    loadData();
  };

  const handleDeleteTask = async (taskId: string) => {
    if (window.confirm('Are you sure you want to permanently delete this task?')) {
      await deleteTask(taskId);
      toast.success('Task deleted.');
      loadData();
    }
  };

  if (dataLoading) return <div style={{ padding: '2rem' }}>Loading Task Data...</div>;

  const activeTasks = tasks.filter(t => t.status === 'PENDING' || t.status === 'AWAITING_REVIEW').sort((a,b) => b.createdAt - a.createdAt);
  const completedTasksList = tasks.filter(t => t.status === 'COMPLETED').sort((a,b) => b.createdAt - a.createdAt);
  const displayedTasks = activeTab === 'active' ? activeTasks : completedTasksList;

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-6">
        <h1 style={{ fontSize: '1.875rem' }}>Manage Tasks</h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Create assignments and review submitted proofs.</p>
      </div>

      <div className="sh-grid-1-2">
        
        {/* Left Column - Create Task */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div className="sh-card" style={{ position: 'sticky', top: '2rem' }}>
            <div className="sh-card-header">
              <div className="sh-flex sh-items-center sh-gap-2">
                <PlusCircle size={20} style={{ color: 'var(--primary)' }} />
                <h3 className="sh-card-title">Create New Task</h3>
              </div>
              <p className="sh-card-description">Issue a new directive to team members.</p>
            </div>
            
            <form onSubmit={handleCreateTask}>
              <div className="sh-mb-4">
                <label className="sh-label">Task Title</label>
                <input className="sh-input" value={title} onChange={e => setTitle(e.target.value)} required placeholder="e.g., Q3 Report" />
              </div>

              <div className="sh-mb-4">
                <label className="sh-label">Description</label>
                <textarea className="sh-textarea" value={description} onChange={e => setDescription(e.target.value)} required placeholder="Provide context..." />
              </div>

              <div className="sh-mb-6" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <label className="sh-label sh-mb-2">Assign To Members</label>
                  <div style={{ 
                    maxHeight: '180px', 
                    overflowY: 'auto', 
                    border: '1px solid var(--border)', 
                    borderRadius: 'var(--radius)', 
                    padding: '0.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    backgroundColor: 'var(--background)'
                  }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={assignedTo.length === approvedMembers.length && approvedMembers.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) setAssignedTo(approvedMembers.map(m => m.id));
                          else setAssignedTo([]);
                        }}
                      />
                      <strong>Select All</strong>
                    </label>
                    <div style={{ borderBottom: '1px solid var(--border)', margin: '0.25rem 0' }} />
                    {approvedMembers.map(m => (
                      <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                        <input 
                          type="checkbox" 
                          checked={assignedTo.includes(m.id)}
                          onChange={(e) => {
                            if (e.target.checked) setAssignedTo([...assignedTo, m.id]);
                            else setAssignedTo(assignedTo.filter(id => id !== m.id));
                          }}
                        />
                        {m.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div style={{ width: '100px' }}>
                  <label className="sh-label">Points</label>
                  <input type="number" className="sh-input" value={pointsValue} onChange={e => setPointsValue(Number(e.target.value))} required min={1} />
                </div>
              </div>

              <button type="submit" className="sh-button sh-button-primary sh-w-full" disabled={approvedMembers.length === 0 || assignedTo.length === 0}>
                {approvedMembers.length === 0 ? 'No Approved Members' : (assignedTo.length === 0 ? 'Select at least one member' : 'Issue Task')}
              </button>
            </form>
          </div>
          
        </div>

        {/* Right Column - All Tasks List */}
        <div className="sh-card" style={{ backgroundColor: 'var(--background)', border: 'none', boxShadow: 'none', padding: 0 }}>
          <div className="sh-flex sh-items-center sh-gap-2 sh-mb-6">
            <ClipboardList size={24} style={{ color: 'var(--foreground)' }} />
            <h3 style={{ fontSize: '1.25rem', margin: 0 }}>All Issued Tasks</h3>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', marginBottom: '1.5rem', position: 'sticky', top: '0', backgroundColor: 'var(--background)', zIndex: 10 }}>
            <button 
              className={activeTab === 'active' ? "sh-badge sh-badge-pending" : "sh-badge sh-badge-secondary"}
              style={activeTab === 'active' ? { backgroundColor: 'var(--primary)', color: 'white', border: 'none', cursor: 'pointer' } : { cursor: 'pointer', background: 'transparent' }}
              onClick={() => setActiveTab('active')}
            >
              Active ({activeTasks.length})
            </button>
            <button 
              className={activeTab === 'completed' ? "sh-badge sh-badge-success" : "sh-badge sh-badge-secondary"}
              style={activeTab === 'completed' ? { backgroundColor: 'var(--success)', color: 'white', border: 'none', cursor: 'pointer' } : { cursor: 'pointer', background: 'transparent' }}
              onClick={() => setActiveTab('completed')}
            >
              Completed ({completedTasksList.length})
            </button>
          </div>

          {displayedTasks.length === 0 ? (
            <div className="sh-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
              <ClipboardList size={48} style={{ color: 'var(--muted-foreground)', margin: '0 auto 1rem', opacity: 0.5 }} />
              <h4 className="sh-card-title text-muted-foreground">No {activeTab} tasks</h4>
              <p className="sh-card-description">Currently there are no tasks in this category.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {displayedTasks.map(task => {
                const assignee = approvedMembers.find(m => m.id === task.assignedTo);
                return (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    assigneeName={assignee?.name || 'Unknown User'} 
                    isCaptain={true}
                    onApprove={(points) => handleApproveTask(task.id, task.assignedTo, points)}
                    onReject={() => handleRejectTask(task.id)}
                    onDelete={() => handleDeleteTask(task.id)}
                  />
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
