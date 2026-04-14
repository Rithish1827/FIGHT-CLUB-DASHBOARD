import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTasksForUser, subscribeToMembers, uploadProofImage, submitTaskForReview } from '../lib/store';
import type { AppTask, User } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { useAuth } from '../components/AuthProvider';
import { Trophy, CheckCircle, Clock, Users } from 'lucide-react';
import toast from 'react-hot-toast';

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
      const unsubscribe = subscribeToMembers((allMembers) => {
        setLeaderboard(allMembers.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN').sort((a,b) => (b.activityPoints || 0) - (a.activityPoints || 0)));
      });
      return () => unsubscribe();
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
      toast.success('Proof submitted successfully.');
    } catch (e) {
      console.error(e);
      toast.error('Failed to submit proof.');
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
        
        {/* Left Side: KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', gridColumn: '1 / -2' }}>
          <div className="sh-card sh-flex sh-items-center sh-gap-4" style={{ padding: '1.25rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderRadius: '1rem', color: '#8b5cf6' }}>
              <Trophy size={28} />
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{userRank > 0 ? `#${userRank}` : 'N/A'}</div>
              <div className="sh-card-description">Global Rank</div>
            </div>
          </div>

          <div className="sh-card sh-flex sh-items-center sh-gap-4" style={{ padding: '1.25rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: '1rem', color: 'var(--primary)' }}>
              <Trophy size={28} />
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{currentUser.activityPoints || 0}</div>
              <div className="sh-card-description">Activity Points</div>
            </div>
          </div>

          <div className="sh-card sh-flex sh-items-center sh-gap-4" style={{ padding: '1.25rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '1rem', color: 'var(--success)' }}>
              <Trophy size={28} />
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{currentUser.rewardPoints || 0}</div>
              <div className="sh-card-description">Reward Points</div>
            </div>
          </div>
          
          <div className="sh-card sh-flex sh-items-center sh-gap-4" style={{ padding: '1.25rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '1rem', color: '#f59e0b' }}>
              <Clock size={28} />
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{pendingTasks}</div>
              <div className="sh-card-description">Pending Tasks</div>
            </div>
          </div>

          <div className="sh-card sh-flex sh-items-center sh-gap-4" style={{ padding: '1.25rem' }}>
            <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '1rem', color: 'var(--success)' }}>
              <CheckCircle size={28} />
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{completedTasks}</div>
              <div className="sh-card-description">Completed</div>
            </div>
          </div>
          
          <div className="sh-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="sh-card-description" style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Primary Skills</div>
            <div className="sh-flex sh-gap-1 sh-flex-wrap" style={{ marginBottom: '0.5rem' }}>
              {currentUser.primarySkills && currentUser.primarySkills.length > 0 ? (
                currentUser.primarySkills.map((skill, i) => (
                  <span key={`p-${i}`} className="sh-badge sh-badge-secondary" style={{ backgroundColor: 'rgba(37, 99, 235, 0.1)', color: 'var(--primary)', border: '1px solid rgba(37, 99, 235, 0.2)', fontSize: '0.75rem', padding: '0.125rem 0.5rem' }}>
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

        {/* Right Side: Leaderboard */}
        <div style={{ gridColumn: '-2 / -1', minWidth: '320px' }}>
          <div 
            className="sh-card" 
            style={{ 
              height: '100%', 
              maxHeight: '400px', 
              overflowY: 'auto', 
              background: 'linear-gradient(145deg, var(--card) 0%, rgba(37, 99, 235, 0.05) 100%)',
              border: '1px solid rgba(37, 99, 235, 0.2)',
              boxShadow: '0 8px 32px -8px rgba(37, 99, 235, 0.15)',
              padding: '1.25rem'
            }}
          >
            <div className="sh-flex sh-items-center sh-gap-2 sh-mb-4" style={{ paddingBottom: '0.75rem', borderBottom: '1px solid rgba(37, 99, 235, 0.1)' }}>
              <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', borderRadius: '0.5rem', color: 'white' }}>
                <Users size={20} />
              </div>
              <h3 className="sh-card-title" style={{ fontSize: '1.25rem', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Top Performers</h3>
            </div>
            
            {leaderboard.length === 0 ? (
              <p className="sh-card-description" style={{ textAlign: 'center', margin: '2rem 0' }}>No active team members.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {leaderboard.slice(0, 5).map((m, index) => {
                  let bgColor = 'var(--background)';
                  let borderColor = 'rgba(255,255,255,0.05)';
                  let iconColor = 'var(--muted-foreground)';
                  let badgeBgColor = 'rgba(255,255,255,0.05)';
                  let badgeTextColor = 'var(--foreground)';
                  
                  if (index === 0) {
                     bgColor = 'linear-gradient(135deg, rgba(250, 204, 21, 0.15), rgba(250, 204, 21, 0.05))';
                     borderColor = 'rgba(250, 204, 21, 0.3)';
                     iconColor = '#facc15';
                     badgeBgColor = 'rgba(250, 204, 21, 0.2)';
                     badgeTextColor = '#facc15';
                  } else if (index === 1) {
                     bgColor = 'linear-gradient(135deg, rgba(156, 163, 175, 0.15), rgba(156, 163, 175, 0.05))';
                     borderColor = 'rgba(156, 163, 175, 0.3)';
                     iconColor = '#9ca3af';
                     badgeBgColor = 'rgba(156, 163, 175, 0.2)';
                     badgeTextColor = '#9ca3af';
                  } else if (index === 2) {
                     bgColor = 'linear-gradient(135deg, rgba(180, 83, 9, 0.15), rgba(180, 83, 9, 0.05))';
                     borderColor = 'rgba(180, 83, 9, 0.3)';
                     iconColor = '#b45309';
                     badgeBgColor = 'rgba(180, 83, 9, 0.2)';
                     badgeTextColor = '#fb923c';
                  }

                  const isCurrentUser = m.id === currentUser.id;

                  return (
                    <div 
                      key={m.id} 
                      className="sh-flex-between sh-items-center" 
                      style={{ 
                        padding: '0.875rem', 
                        background: bgColor,
                        borderRadius: '0.75rem', 
                        border: `1px solid ${borderColor}`,
                        boxShadow: index === 0 ? '0 4px 12px -4px rgba(250, 204, 21, 0.2)' : 'none',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      {isCurrentUser && (
                        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', background: 'var(--primary)', borderRadius: '3px 0 0 3px' }} />
                      )}
                      <div className="sh-flex sh-items-center sh-gap-3" style={{ flex: 1, minWidth: 0, paddingLeft: isCurrentUser ? '6px' : '0' }}>
                        <div style={{ fontWeight: 800, fontSize: index <= 2 ? '1.25rem' : '1.125rem', color: iconColor, width: '28px', textAlign: 'center', flexShrink: 0, textShadow: index === 0 ? '0 0 10px rgba(250,204,21,0.5)' : 'none' }}>
                          #{index + 1}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                          <span style={{ fontWeight: isCurrentUser ? 700 : 600, fontSize: '0.95rem', color: isCurrentUser ? 'var(--primary)' : 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {m.name} {isCurrentUser && '(You)'}
                          </span>
                        </div>
                      </div>
                      <div style={{ background: badgeBgColor, color: badgeTextColor, fontWeight: 700, fontSize: '0.85rem', padding: '0.25rem 0.6rem', borderRadius: '999px', border: `1px solid ${borderColor}`, flexShrink: 0 }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* Active Tasks Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }} />
            Active Tasks
          </h2>

          {activeTasksList.length === 0 ? (
            <div className="sh-card" style={{ textAlign: 'center', padding: '3rem', borderStyle: 'dashed' }}>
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
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            Task History
          </h2>

          {completedTasksList.length === 0 ? (
            <div className="sh-card" style={{ textAlign: 'center', padding: '3rem', borderStyle: 'dashed' }}>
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
        
      </div>
    </div>
  );
};
