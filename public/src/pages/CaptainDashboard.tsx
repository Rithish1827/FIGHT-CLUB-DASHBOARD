import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { subscribeToMembers, getAllTasks, approveUser, rejectUser, editActivityPoints, approveTaskCompletion, rejectTaskCompletion } from '../lib/store';
import type { User, AppTask } from '../lib/store';
import { Users, Check, X, UserCheck, BarChart3, Target, Activity, CheckCircle, Clock } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';
import { TaskCard } from '../components/TaskCard';

export const CaptainDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser, loading } = useAuth();
  
  const [approvedMembers, setApprovedMembers] = useState<User[]>([]);
  const [pendingMembers, setPendingMembers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Edit points state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingPoints, setEditingPoints] = useState<number>(0);
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!currentUser || currentUser.role !== 'CAPTAIN') {
        navigate('/auth');
        return;
      }
      loadData();
      const unsubscribe = subscribeToMembers((allMembers) => {
        setApprovedMembers(allMembers.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN'));
        setPendingMembers(allMembers.filter(m => m.approvalStatus === 'PENDING' && m.role !== 'CAPTAIN'));
      });
      return () => unsubscribe();
    }
  }, [currentUser, loading, navigate]);

  const loadData = async () => {
    setDataLoading(true);
    try {
      const allTasks = await getAllTasks();
      setTasks(allTasks);
    } catch (e) {
      console.error("Failed to load data", e);
    } finally {
      setDataLoading(false);
    }
  };

  const handleApprove = async (userId: string) => {
    await approveUser(userId);
    loadData();
  };

  const handleReject = async (userId: string) => {
    if (window.confirm('Are you sure you want to reject and delete this user?')) {
      await rejectUser(userId);
      loadData();
    }
  };

  const handleUpdatePoints = async (userId: string) => {
    setUpdateLoading(true);
    try {
      await editActivityPoints(userId, editingPoints);
      setEditingUserId(null);
      loadData();
    } catch (e) {
      console.error("Failed to update points", e);
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleApproveTask = async (taskId: string, memberId: string, points: number) => {
    try {
      await approveTaskCompletion(taskId, memberId, points);
      loadData();
    } catch (e) {
      console.error("Failed to approve task", e);
      alert("Failed to approve task.");
    }
  };

  const handleRejectTask = async (taskId: string) => {
    try {
      await rejectTaskCompletion(taskId);
      loadData();
    } catch (e) {
      console.error("Failed to reject task", e);
      alert("Failed to reject task.");
    }
  };

  if (loading || !currentUser) return <div style={{ padding: '2rem' }}>Loading Auth...</div>;
  if (dataLoading) return <div style={{ padding: '2rem' }}>Loading Dashboard Data...</div>;

  // Calculate stats for each member
  const memberStats = approvedMembers.map(member => {
    const memberTasks = tasks.filter(t => t.assignedTo === member.id);
    const completed = memberTasks.filter(t => t.status === 'COMPLETED').length;
    const pending = memberTasks.filter(t => t.status === 'PENDING').length;
    const review = memberTasks.filter(t => t.status === 'AWAITING_REVIEW').length;
    const points = member.activityPoints || 0;
    return {
      ...member,
      completed,
      pending,
      review,
      totalTasks: memberTasks.length,
      points
    };
  }).sort((a, b) => b.points - a.points); // Sort by points descending

  const maxPoints = Math.max(...memberStats.map(m => m.points), 10); // Minimum scale of 10 points
  const totalPoints = memberStats.reduce((sum, m) => sum + m.points, 0);
  const totalCompleted = memberStats.reduce((sum, m) => sum + m.completed, 0);
  const totalPending = memberStats.reduce((sum, m) => sum + m.pending + m.review, 0);

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-6">
        <h1 style={{ fontSize: '1.875rem' }}>Captain's Dashboard</h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Overview of team performance and activity points.</p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="sh-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: '50%', color: 'var(--primary)' }}>
            <Users size={24} />
          </div>
          <div>
            <div className="sh-card-description">Active Members</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{approvedMembers.length}</div>
          </div>
        </div>
        
        <div className="sh-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '50%', color: 'var(--success)' }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div className="sh-card-description">Completed Tasks</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalCompleted}</div>
          </div>
        </div>

        <div className="sh-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', color: 'var(--destructive)' }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="sh-card-description">Pending Tasks</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalPending}</div>
          </div>
        </div>

        <div className="sh-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '50%', color: '#f59e0b' }}>
            <Activity size={24} />
          </div>
          <div>
            <div className="sh-card-description">Total Points</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalPoints}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        
        {/* Pending Approvals */}
        {pendingMembers.length > 0 && (
          <div className="sh-card" style={{ borderColor: 'var(--primary)', borderWidth: '2px' }}>
            <div className="sh-card-header">
              <div className="sh-flex sh-items-center sh-gap-2">
                <UserCheck size={20} style={{ color: 'var(--primary)' }} />
                <h3 className="sh-card-title">Pending Approvals</h3>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {pendingMembers.map((m) => (
                <div key={m.id} className="sh-flex-between sh-items-center" style={{ padding: '0.75rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, marginRight: '1rem' }}>{m.name}</div>
                  <div className="sh-flex sh-gap-2" style={{ flexShrink: 0 }}>
                    <button onClick={() => handleApprove(m.id)} className="sh-button sh-button-ghost" style={{ padding: '0.25rem', height: 'auto', color: 'var(--success)' }} title="Approve">
                      <Check size={18} />
                    </button>
                    <button onClick={() => handleReject(m.id)} className="sh-button sh-button-ghost" style={{ padding: '0.25rem', height: 'auto', color: 'var(--destructive)' }} title="Reject">
                      <X size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pending Task Reviews */}
        {tasks.filter(t => t.status === 'AWAITING_REVIEW').length > 0 && (
          <div className="sh-card" style={{ borderColor: '#f59e0b', borderWidth: '2px' }}>
            <div className="sh-card-header">
              <div className="sh-flex sh-items-center sh-gap-2">
                <Clock size={20} style={{ color: '#f59e0b' }} />
                <h3 className="sh-card-title">Tasks Awaiting Review</h3>
              </div>
              <p className="sh-card-description">Review completed tasks and award points based on skill and quality of the proof.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {tasks.filter(t => t.status === 'AWAITING_REVIEW').map(task => {
                const assignee = approvedMembers.find(m => m.id === task.assignedTo);
                return (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isCaptain={true}
                    assigneeName={assignee?.name}
                    onApprove={(points) => handleApproveTask(task.id, task.assignedTo, points)}
                    onReject={() => handleRejectTask(task.id)}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Points Bar Graph */}
        <div className="sh-card">
          <div className="sh-card-header">
            <div className="sh-flex sh-items-center sh-gap-2">
              <BarChart3 size={20} style={{ color: 'var(--primary)' }} />
              <h3 className="sh-card-title">Activity Points Graph</h3>
            </div>
            <p className="sh-card-description">Team member points based on their completion of activities.</p>
          </div>
          
          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {memberStats.length === 0 ? (
              <p className="text-muted-foreground" style={{ textAlign: 'center' }}>No active members.</p>
            ) : (
              memberStats.map((m) => (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '120px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.name}
                  </div>
                  <div style={{ flex: 1, backgroundColor: 'var(--muted)', height: '24px', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                    <div style={{ 
                      width: `${Math.max(1, (m.points / maxPoints) * 100)}%`, 
                      background: 'linear-gradient(90deg, rgba(37,99,235,1) 0%, rgba(96,165,250,1) 100%)',
                      height: '100%',
                      transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                      minWidth: m.points > 0 ? '3%' : '0'
                    }}></div>
                  </div>
                  <div style={{ width: '60px', textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                    {m.points} pts
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Member Work Breakdown */}
        <div className="sh-card">
          <div className="sh-card-header">
            <div className="sh-flex sh-items-center sh-gap-2">
              <Target size={20} style={{ color: 'var(--primary)' }} />
              <h3 className="sh-card-title">Team Work Breakdown</h3>
            </div>
            <p className="sh-card-description">Detailed view of each person's work and points.</p>
          </div>

          <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Member</th>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Pending</th>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>In Review</th>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Completed</th>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Points</th>
                  <th style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {memberStats.map(m => (
                  <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 500 }}>{m.name}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span className="sh-badge sh-badge-secondary">{m.pending}</span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span className="sh-badge sh-badge-pending" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>{m.review}</span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span className="sh-badge sh-badge-success">{m.completed}</span>
                    </td>
                    <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
                      {editingUserId === m.id ? (
                        <input 
                          type="number" 
                          className="sh-input" 
                          value={editingPoints}
                          onChange={(e) => setEditingPoints(Number(e.target.value))}
                          style={{ width: '80px', padding: '0.25rem' }}
                        />
                      ) : (
                        `${m.points} pts`
                      )}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {editingUserId === m.id ? (
                        <div className="sh-flex sh-gap-2">
                          <button 
                            className="sh-button sh-button-primary" 
                            style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem' }}
                            onClick={() => handleUpdatePoints(m.id)}
                            disabled={updateLoading}
                          >
                            Save
                          </button>
                          <button 
                            className="sh-button sh-button-ghost" 
                            style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem' }}
                            onClick={() => setEditingUserId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button 
                          className="sh-button sh-button-outline" 
                          style={{ padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem' }}
                          onClick={() => {
                            setEditingUserId(m.id);
                            setEditingPoints(m.points);
                          }}
                        >
                          Edit Points
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {memberStats.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                      No team members found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
