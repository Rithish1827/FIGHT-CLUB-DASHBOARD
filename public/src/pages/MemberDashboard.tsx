import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTasksForUser, subscribeToMembers, uploadProofImage, submitTaskForReview } from '../lib/store';
import type { AppTask, User } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { useAuth } from '../components/AuthProvider';
import { Crown, Trophy, CheckCircle, Clock, Users } from 'lucide-react';
import toast from 'react-hot-toast';

export const MemberDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser, loading } = useAuth();
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);
  const [skillsExpanded, setSkillsExpanded] = useState(false);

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
              <div className="sh-card-description">Club Rank</div>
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
            <div className="sh-flex sh-gap-2 sh-flex-wrap" style={{ marginBottom: '0.5rem' }}>
              {currentUser.primarySkills && currentUser.primarySkills.length > 0 ? (
                (skillsExpanded ? currentUser.primarySkills : currentUser.primarySkills.slice(0, 3)).map((skill, i) => (
                  <span key={`p-${i}`} className="sh-badge sh-badge-secondary" style={{ backgroundColor: 'rgba(37, 99, 235, 0.1)', color: 'var(--primary)', border: '1px solid rgba(37, 99, 235, 0.2)', fontSize: '0.75rem', padding: '0.5rem', borderRadius: '0.5rem', aspectRatio: '1/1', width: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', wordBreak: 'break-word', lineHeight: '1.1' }}>
                    {skill}
                  </span>
                ))
              ) : (
                <span className="sh-card-description" style={{ fontSize: '0.75rem' }}>Not provided</span>
              )}
            </div>
            <div className="sh-card-description" style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Secondary Skills</div>
            <div className="sh-flex sh-gap-2 sh-flex-wrap" style={{ marginBottom: '0.5rem' }}>
              {currentUser.secondarySkills && currentUser.secondarySkills.length > 0 ? (
                (skillsExpanded ? currentUser.secondarySkills : currentUser.secondarySkills.slice(0, 3)).map((skill, i) => (
                  <span key={`s-${i}`} className="sh-badge" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)', fontSize: '0.75rem', padding: '0.5rem', borderRadius: '0.5rem', aspectRatio: '1/1', width: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', wordBreak: 'break-word', lineHeight: '1.1' }}>
                    {skill}
                  </span>
                ))
              ) : (
                <span className="sh-card-description" style={{ fontSize: '0.75rem' }}>Not provided</span>
              )}
            </div>
            {((currentUser.primarySkills && currentUser.primarySkills.length > 3) || (currentUser.secondarySkills && currentUser.secondarySkills.length > 3)) && (
              <button 
                onClick={() => setSkillsExpanded(!skillsExpanded)}
                className="sh-btn-secondary" 
                style={{ marginTop: '0.5rem', fontSize: '0.75rem', padding: '0.25rem 0.5rem', alignSelf: 'flex-start' }}
              >
                {skillsExpanded ? 'Show Less' : 'Expand Skills'}
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Leaderboard */}
        <div style={{ gridColumn: '-2 / -1', minWidth: '320px', display: 'flex', justifyContent: 'center' }}>
          <div 
            className="sh-card" 
            style={{ 
              aspectRatio: '1 / 1',
              width: '100%',
              maxWidth: '400px',
              overflow: 'hidden', 
              background: 'linear-gradient(145deg, var(--card) 0%, rgba(37, 99, 235, 0.05) 100%)',
              border: '1px solid rgba(37, 99, 235, 0.2)',
              boxShadow: '0 8px 32px -8px rgba(37, 99, 235, 0.15)',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div className="sh-flex sh-items-center sh-gap-2 sh-mb-4" style={{ paddingBottom: '0.75rem', borderBottom: '1px solid rgba(37, 99, 235, 0.1)' }}>
              <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', borderRadius: '0.5rem', color: 'white' }}>
                <Users size={20} />
              </div>
              <h3 className="sh-card-title" style={{ fontSize: '1.4rem', fontWeight: 900, fontStyle: 'italic', letterSpacing: '1px', fontFamily: '"Impact", "Arial Black", sans-serif', textTransform: 'uppercase', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TOP FIGHTERS</h3>
            </div>
            
            {leaderboard.length === 0 ? (
              <p className="sh-card-description" style={{ textAlign: 'center', margin: '2rem 0' }}>No active team members.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '0.5rem', marginTop: '1.5rem', paddingBottom: '1rem' }}>
                  {/* Rank 3 */}
                  {leaderboard.length > 2 && (
                    <div style={{ 
                      display: 'flex', flexDirection: 'column', alignItems: 'center', 
                      background: 'var(--card)', borderRadius: '0.75rem', padding: '0.75rem', 
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', 
                      border: leaderboard[2].id === currentUser.id ? '2px solid #10b981' : '1px solid rgba(16, 185, 129, 0.2)',
                      transform: 'scale(0.9)', transformOrigin: 'bottom', width: '30%', minWidth: '80px', position: 'relative'
                    }}>
                      <div style={{ 
                        width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#10b981', color: 'white', display: 'flex', 
                        alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold', position: 'absolute', 
                        top: '-10px', left: '-10px', border: '2px solid var(--card)'
                      }}>3</div>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', color: '#10b981' }}>
                         <Users size={20} />
                      </div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, textAlign: 'center', color: leaderboard[2].id === currentUser.id ? '#10b981' : 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', marginBottom: '0.5rem' }}>
                        {leaderboard[2].name.split(' ')[0]}
                      </div>
                      <div style={{ background: '#10b981', color: 'white', fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.4rem', borderRadius: '999px', width: '100%', textAlign: 'center' }}>
                        {leaderboard[2].activityPoints || 0}
                      </div>
                    </div>
                  )}

                  {/* Rank 1 */}
                  {leaderboard.length > 0 && (
                    <div style={{ 
                      display: 'flex', flexDirection: 'column', alignItems: 'center', 
                      background: 'var(--card)', borderRadius: '0.75rem', padding: '0.75rem', 
                      boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.2)', 
                      border: leaderboard[0].id === currentUser.id ? '2px solid #3b82f6' : '1px solid rgba(59, 130, 246, 0.3)',
                      transform: 'scale(1.1)', transformOrigin: 'bottom', width: '32%', minWidth: '85px', position: 'relative', zIndex: 10
                    }}>
                      <div style={{ position: 'absolute', top: '-28px', color: '#3b82f6' }}>
                        <Crown size={28} fill="#3b82f6" />
                      </div>
                      <div style={{ 
                        width: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#3b82f6', color: 'white', display: 'flex', 
                        alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 'bold', position: 'absolute', 
                        top: '-12px', left: '-12px', border: '2px solid var(--card)'
                      }}>1</div>
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', color: '#3b82f6' }}>
                         <Users size={24} />
                      </div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, textAlign: 'center', color: leaderboard[0].id === currentUser.id ? '#3b82f6' : 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', marginBottom: '0.5rem' }}>
                        {leaderboard[0].name.split(' ')[0]}
                      </div>
                      <div style={{ background: '#3b82f6', color: 'white', fontSize: '0.75rem', fontWeight: 'bold', padding: '0.15rem 0.5rem', borderRadius: '999px', width: '100%', textAlign: 'center' }}>
                        {leaderboard[0].activityPoints || 0}
                      </div>
                    </div>
                  )}

                  {/* Rank 2 */}
                  {leaderboard.length > 1 && (
                    <div style={{ 
                      display: 'flex', flexDirection: 'column', alignItems: 'center', 
                      background: 'var(--card)', borderRadius: '0.75rem', padding: '0.75rem', 
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', 
                      border: leaderboard[1].id === currentUser.id ? '2px solid #ec4899' : '1px solid rgba(236, 72, 153, 0.2)',
                      transform: 'scale(0.95)', transformOrigin: 'bottom', width: '30%', minWidth: '80px', position: 'relative'
                    }}>
                      <div style={{ 
                        width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#ec4899', color: 'white', display: 'flex', 
                        alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold', position: 'absolute', 
                        top: '-10px', right: '-10px', border: '2px solid var(--card)'
                      }}>2</div>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(236, 72, 153, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem', color: '#ec4899' }}>
                         <Users size={20} />
                      </div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, textAlign: 'center', color: leaderboard[1].id === currentUser.id ? '#ec4899' : 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', marginBottom: '0.5rem' }}>
                        {leaderboard[1].name.split(' ')[0]}
                      </div>
                      <div style={{ background: '#ec4899', color: 'white', fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.4rem', borderRadius: '999px', width: '100%', textAlign: 'center' }}>
                        {leaderboard[1].activityPoints || 0}
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Current user if not in top 3 */}
                {leaderboard.length > 3 && userRank > 3 && (
                  <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid rgba(139, 92, 246, 0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(139, 92, 246, 0.05)', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ fontWeight: 'bold', color: '#8b5cf6' }}>#{userRank}</div>
                        <div style={{ fontWeight: 600, color: 'var(--foreground)' }}>You</div>
                      </div>
                      <div style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{currentUser.activityPoints || 0} pts</div>
                    </div>
                  </div>
                )}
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
