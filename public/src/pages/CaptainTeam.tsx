import React, { useState, useEffect } from 'react';
import { subscribeToMembers, getAllTasks, approveUser, rejectUser } from '../lib/store';
import type { User, AppTask } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { Users, UserCheck, Check, X } from 'lucide-react';

export const CaptainTeam: React.FC = () => {
  const [approvedMembers, setApprovedMembers] = useState<User[]>([]);
  const [pendingMembers, setPendingMembers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    const unsubscribe = subscribeToMembers((allMembers) => {
      setApprovedMembers(allMembers.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN'));
      setPendingMembers(allMembers.filter(m => m.approvalStatus === 'PENDING' && m.role !== 'CAPTAIN'));
    });
    return () => unsubscribe();
  }, []);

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

  const loadMembers = async () => {
    try {
      const allMembers = await import('../lib/store').then(m => m.getAllMembers());
      setApprovedMembers(allMembers.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN'));
      setPendingMembers(allMembers.filter(m => m.approvalStatus === 'PENDING' && m.role !== 'CAPTAIN'));
    } catch (e) {
      console.error("Failed to load members", e);
    }
  };

  const handleApprove = async (userId: string) => {
    await approveUser(userId);
    await loadMembers();
    loadData();
  };

  const handleReject = async (userId: string) => {
    if (window.confirm('Are you sure you want to reject this user?')) {
      await rejectUser(userId);
      await loadMembers();
      loadData();
    }
  };

  if (dataLoading) return <div style={{ padding: '2rem' }}>Loading Team Data...</div>;

  const selectedMember = approvedMembers.find(m => m.id === selectedMemberId);

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-6">
        <h1 style={{ fontSize: '1.875rem' }}>Team Members</h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Manage your team and view their performance.</p>
      </div>

      <div className="sh-grid-1-2">
        
        {/* Left Column - Approvals & Leaderboard */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Pending Approvals */}
          {pendingMembers.length > 0 && (
            <div className="sh-card" style={{ borderColor: 'var(--primary)', borderWidth: '2px' }}>
              <div className="sh-card-header">
                <div className="sh-flex sh-items-center sh-gap-2">
                  <UserCheck size={20} style={{ color: 'var(--primary)' }} />
                  <h3 className="sh-card-title">Pending Approvals</h3>
                </div>
                <p className="sh-card-description">Review new member registrations.</p>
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

          {/* Team Leaderboard */}
          <div className="sh-card">
            <div className="sh-card-header">
              <div className="sh-flex sh-items-center sh-gap-2">
                <Users size={20} style={{ color: 'var(--primary)' }} />
                <h3 className="sh-card-title">Team Leaderboard</h3>
              </div>
              <p className="sh-card-description">Click a member to view their records.</p>
            </div>
            
            {approvedMembers.length === 0 ? (
              <p className="sh-card-description" style={{ textAlign: 'center', margin: '1rem 0' }}>No active team members.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {approvedMembers.sort((a,b) => (b.activityPoints || 0) - (a.activityPoints || 0)).map((m, index) => (
                  <div 
                    key={m.id} 
                    className="sh-flex-between sh-items-center" 
                    style={{ padding: '0.75rem', backgroundColor: index === 0 ? 'rgba(37, 99, 235, 0.05)' : 'var(--background)', borderRadius: 'var(--radius)', border: index === 0 ? '1px solid rgba(37, 99, 235, 0.2)' : '1px solid var(--border)', cursor: 'pointer', transition: 'background-color 0.2s' }}
                    onClick={() => setSelectedMemberId(m.id)}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--secondary)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = index === 0 ? 'rgba(37, 99, 235, 0.05)' : 'var(--background)'}
                  >
                    <div className="sh-flex sh-items-center sh-gap-3" style={{ flex: 1, minWidth: 0, marginRight: '1rem' }}>
                      <div style={{ fontWeight: 600, color: index === 0 ? 'var(--primary)' : 'var(--muted-foreground)', minWidth: '32px', flexShrink: 0 }}>#{index + 1}</div>
                      <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</div>
                    </div>
                    <div className="sh-badge sh-badge-secondary" style={{ backgroundColor: index === 0 ? 'var(--primary)' : '', color: index === 0 ? 'white' : '', flexShrink: 0 }}>
                      {m.activityPoints || 0} pts
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Selected Member Details */}
        <div className="sh-card" style={{ backgroundColor: 'var(--background)', border: 'none', boxShadow: 'none', padding: 0 }}>
          {selectedMember ? (
            <div className="sh-card" style={{ height: '100%' }}>
              <div className="sh-flex-between sh-items-start sh-mb-6">
                <div>
                  <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{selectedMember.name}</h2>
                  <div className="sh-card-description">{selectedMember.email}</div>
                </div>
                <button className="sh-button sh-button-ghost" onClick={() => setSelectedMemberId(null)} style={{ padding: '0.5rem' }}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="sh-flex sh-gap-4 sh-mb-6">
                <div style={{ padding: '1rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: 'var(--radius)', flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: '1.875rem', fontWeight: 700, color: 'var(--primary)' }}>{selectedMember.activityPoints || 0}</div>
                  <div className="sh-card-description">Activity Points</div>
                </div>
                <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius)', flex: 1, textAlign: 'center' }}>
                  <div style={{ fontSize: '1.875rem', fontWeight: 700, color: 'var(--success)' }}>
                    {tasks.filter(t => t.assignedTo === selectedMember.id && t.status === 'COMPLETED').length}
                  </div>
                  <div className="sh-card-description">Completed Tasks</div>
                </div>
              </div>

              <div className="sh-mb-6">
                <div className="sh-card-description" style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Skills</div>
                <div className="sh-flex sh-gap-2 sh-flex-wrap">
                  {selectedMember.primarySkills?.map((s, i) => (
                    <span key={i} className="sh-badge sh-badge-secondary" style={{ backgroundColor: 'rgba(37, 99, 235, 0.05)', color: 'var(--primary)', border: '1px solid rgba(37, 99, 235, 0.2)' }}>{s}</span>
                  ))}
                  {selectedMember.secondarySkills?.map((s, i) => (
                    <span key={i} className="sh-badge" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{s}</span>
                  ))}
                </div>
              </div>

              <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>Task History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {tasks.filter(t => t.assignedTo === selectedMember.id).sort((a,b) => b.createdAt - a.createdAt).length === 0 ? (
                  <div className="sh-card-description" style={{ textAlign: 'center', padding: '2rem 0' }}>No tasks recorded for this member.</div>
                ) : (
                  tasks.filter(t => t.assignedTo === selectedMember.id).sort((a,b) => b.createdAt - a.createdAt).map(task => (
                    <TaskCard 
                      key={task.id} 
                      task={task} 
                      isCaptain={true}
                      // Note: We don't allow approving/rejecting from the Team view to keep it clean,
                      // but we could pass those handlers if desired. For now, it's just a view.
                    />
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="sh-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', borderStyle: 'dashed' }}>
              <Users size={48} style={{ color: 'var(--muted-foreground)', marginBottom: '1rem', opacity: 0.5 }} />
              <h4 className="sh-card-title text-muted-foreground">Select a Member</h4>
              <p className="sh-card-description" style={{ textAlign: 'center' }}>Click on a team member in the leaderboard to view their detailed performance and task history.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
