import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTasksForUser, getAllMembers, uploadProofImage, submitTaskForReview } from '../lib/store';
import type { AppTask, User } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { useAuth } from '../components/AuthProvider';
import { Trophy, CheckCircle, Clock, Users } from 'lucide-react';

export const MemberDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser, loading } = useAuth();
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      if (!currentUser || currentUser.role !== 'MEMBER') {
        navigate('/auth');
        return;
      }
      loadTasks(currentUser.id);
      // Load leaderboard separately as it's not tied to task loading anymore
      const loadLeaderboard = async () => {
        try {
          const allMembers = await getAllMembers();
          setLeaderboard(allMembers.filter(m => m.approvalStatus === 'APPROVED').sort((a,b) => (b.activityPoints || 0) - (a.activityPoints || 0)));
        } catch (e) {
          console.error("Failed to load leaderboard", e);
        }
      };
      loadLeaderboard();
    }
  }, [currentUser, loading, navigate]);

  const loadTasks = async (userId: string) => {
    try {
      setDataLoading(true);
      const userTasks = await getTasksForUser(userId);
      setTasks(userTasks);
    } catch (error) {
      console.error('Failed to load tasks', error);
    } finally {
      setDataLoading(false);
    }
  };

  if (loading || !currentUser) return <div style={{ padding: '2rem' }}>Loading Auth...</div>;
  if (dataLoading) return <div style={{ padding: '2rem' }}>Loading Tasks...</div>;

  const pendingTasks = tasks.filter(t => t.status === 'PENDING').length;
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
  const userRank = leaderboard.findIndex(m => m.id === currentUser?.id) + 1;

  const completedTasksList = tasks.filter(t => t.status === 'COMPLETED').sort((a,b) => b.createdAt - a.createdAt);
  const activeTasksList = tasks.filter(t => t.status === 'PENDING' || t.status === 'AWAITING_REVIEW').sort((a,b) => b.createdAt - a.createdAt);

  const handleProofSubmit = async (taskId: string, proof: string | File, proofType: 'text' | 'image') => {
    try {
      setUploadingTaskId(taskId);
      let proofData = proof as string;

      if (proofType === 'image' && proof instanceof File) {
        proofData = await uploadProofImage(proof);
      }

      await submitTaskForReview(taskId, proofData, proofType);
      
      // Reload tasks
      if (currentUser) {
        await loadTasks(currentUser.id);
      }
    } catch (e) {
      console.error(e);
      alert('Failed to submit proof.');
    } finally {
      setUploadingTaskId(null);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-8">
        <h1 style={{ fontSize: '1.875rem' }}>Welcome, {currentUser.name}</h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Here is your performance overview.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="sh-card sh-flex sh-items-center sh-gap-4">
          <div style={{ padding: '1rem', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderRadius: '1rem', color: '#8b5cf6' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{userRank > 0 ? `#${userRank}` : 'N/A'}</div>
            <div className="sh-card-description">Leaderboard Position</div>
          </div>
        </div>

        <div className="sh-card sh-flex sh-items-center sh-gap-4">
          <div style={{ padding: '1rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: '1rem', color: 'var(--primary)' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{currentUser.activityPoints || 0}</div>
            <div className="sh-card-description">Activity Points</div>
          </div>
        </div>

        <div className="sh-card sh-flex sh-items-center sh-gap-4">
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '1rem', color: 'var(--success)' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{currentUser.rewardPoints || 0}</div>
            <div className="sh-card-description">Reward Points</div>
          </div>
        </div>
        
        <div className="sh-card sh-flex sh-items-center sh-gap-4">
          <div style={{ padding: '1rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '1rem', color: '#f59e0b' }}>
            <Clock size={28} />
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{pendingTasks}</div>
            <div className="sh-card-description">Pending Tasks</div>
          </div>
        </div>

        <div className="sh-card sh-flex sh-items-center sh-gap-4">
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '1rem', color: 'var(--success)' }}>
            <CheckCircle size={28} />
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{completedTasks}</div>
            <div className="sh-card-description">Completed</div>
          </div>
        </div>
        
        <div className="sh-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="sh-card-description" style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Primary Skills</div>
          <div className="sh-flex sh-gap-1 sh-flex-wrap" style={{ marginBottom: '0.5rem' }}>
            {currentUser.primarySkills && currentUser.primarySkills.length > 0 ? (
              currentUser.primarySkills.map((skill, i) => (
                <span key={`p-${i}`} className="sh-badge sh-badge-secondary" style={{ backgroundColor: 'rgba(37, 99, 235, 0.05)', color: 'var(--primary)', border: '1px solid rgba(37, 99, 235, 0.2)', fontSize: '0.75rem', padding: '0.125rem 0.5rem' }}>
                  {skill}
                </span>
              ))
            ) : (
              <span className="sh-card-description" style={{ fontSize: '0.75rem' }}>Not provided</span>
            )}
          </div>
          
          <div className="sh-card-description" style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Secondary Skills</div>
          <div className="sh-flex sh-gap-1 sh-flex-wrap">
            {currentUser.secondarySkills && currentUser.secondarySkills.length > 0 ? (
              currentUser.secondarySkills.map((skill, i) => (
                <span key={`s-${i}`} className="sh-badge" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)', fontSize: '0.75rem', padding: '0.125rem 0.5rem' }}>
                  {skill}
                </span>
              ))
            ) : (
              <span className="sh-card-description" style={{ fontSize: '0.75rem' }}>Not provided</span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
        
        {/* Active Tasks Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>Active Tasks</h2>

          {activeTasksList.length === 0 ? (
            <div className="sh-card" style={{ textAlign: 'center', padding: '3rem' }}>
               <p className="sh-card-description">You have no active assignments.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '600px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {activeTasksList.map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  isAssignee={true}
                  onSubmitProof={(proof, type) => handleProofSubmit(task.id, proof, type)}
                  isUploadingFile={uploadingTaskId === task.id}
                />
              ))}
            </div>
          )}
        </div>

        {/* Task History Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>Task History</h2>

          {completedTasksList.length === 0 ? (
            <div className="sh-card" style={{ textAlign: 'center', padding: '3rem' }}>
               <p className="sh-card-description">You have no completed assignments.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '600px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {completedTasksList.map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  isAssignee={true}
                />
              ))}
            </div>
          )}
        </div>

        {/* Leaderboard Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>Team Leaderboard</h2>
          <div className="sh-card" style={{ maxHeight: '600px', overflowY: 'auto' }}>
            <div className="sh-card-header" style={{ paddingBottom: '1rem' }}>
              <div className="sh-flex sh-items-center sh-gap-2">
                <Users size={20} style={{ color: 'var(--primary)' }} />
                <h3 className="sh-card-title">Rankings</h3>
              </div>
            </div>
            
            {leaderboard.length === 0 ? (
              <p className="sh-card-description" style={{ textAlign: 'center', margin: '1rem 0' }}>No active team members.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {leaderboard.slice(0, 3).map((m, index) => {
                  let bgColor = 'var(--background)';
                  let borderColor = 'var(--border)';
                  let iconColor = 'var(--muted-foreground)';
                  let badgeBgColor = '';
                  let badgeTextColor = '';
                  
                  if (index === 0) {
                     bgColor = 'rgba(250, 204, 21, 0.08)'; // Gold
                     borderColor = 'rgba(250, 204, 21, 0.4)';
                     iconColor = '#facc15';
                     badgeBgColor = '#facc15';
                     badgeTextColor = 'black';
                  } else if (index === 1) {
                     bgColor = 'rgba(156, 163, 175, 0.08)'; // Silver
                     borderColor = 'rgba(156, 163, 175, 0.4)';
                     iconColor = '#9ca3af';
                     badgeBgColor = '#9ca3af';
                     badgeTextColor = 'black';
                  } else if (index === 2) {
                     bgColor = 'rgba(180, 83, 9, 0.08)'; // Bronze
                     borderColor = 'rgba(180, 83, 9, 0.4)';
                     iconColor = '#b45309';
                     badgeBgColor = '#b45309';
                     badgeTextColor = 'white';
                  }

                  return (
                    <div 
                      key={m.id} 
                      className="sh-flex-between sh-items-center" 
                      style={{ 
                        padding: '1rem', 
                        backgroundColor: bgColor, 
                        borderRadius: 'var(--radius)', 
                        border: `1px solid ${borderColor}`,
                        boxShadow: index === 0 ? '0 4px 12px -2px rgba(250, 204, 21, 0.15)' : 'none',
                        transform: index === 0 ? 'scale(1.02)' : 'none',
                        transition: 'all 0.2s',
                        marginBottom: index === 0 ? '0.5rem' : '0'
                      }}
                    >
                      <div className="sh-flex sh-items-center sh-gap-3">
                        <div style={{ fontWeight: 800, fontSize: index === 0 ? '1.5rem' : '1.25rem', color: iconColor, width: '30px', textAlign: 'center' }}>
                          #{index + 1}
                        </div>
                        <div style={{ fontWeight: m.id === currentUser.id ? 700 : 600, fontSize: index === 0 ? '1.125rem' : '1rem', color: m.id === currentUser.id ? 'var(--foreground)' : '' }}>
                          {m.name} {m.id === currentUser.id && '(You)'}
                        </div>
                      </div>
                      <div className="sh-badge sh-badge-secondary" style={{ backgroundColor: badgeBgColor || 'var(--primary)', color: badgeTextColor || 'white', fontWeight: 700, fontSize: index === 0 ? '1rem' : '0.875rem', padding: '0.25rem 0.75rem', border: 'none' }}>
                        {m.activityPoints || 0} pts
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
