import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { subscribeToTeams, subscribeToMembers, createTeam, updateUserTeam, updateTeam, deleteTeam } from '../lib/store';
import type { Team, User } from '../lib/store';
import { Users, FolderPlus, UserPlus, X, Edit2, Trash2, Check, Maximize2, Minimize2 } from 'lucide-react';
import { Chat } from './Chat';

export const Projects: React.FC = () => {
  const { user: currentUser } = useAuth();
  
  const [teams, setTeams] = useState<Team[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [newTeamName, setNewTeamName] = useState('');
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  useEffect(() => {
    const unsubTeams = subscribeToTeams((data) => {
      setTeams(data);
      if (currentUser?.role === 'MEMBER' && currentUser.teamId) {
        setSelectedTeamId(currentUser.teamId);
      }
    });
    
    const unsubMembers = subscribeToMembers((data) => {
      setMembers(data.filter(m => m.approvalStatus === 'APPROVED' || m.role === 'CAPTAIN'));
    });

    return () => {
      unsubTeams();
      unsubMembers();
    };
  }, [currentUser]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    try {
      await createTeam(newTeamName.trim());
      setNewTeamName('');
      setIsCreatingTeam(false);
    } catch (e) {
      console.error('Failed to create team', e);
    }
  };

  const handleAssignUser = async (userId: string, teamId: string | null) => {
    try {
      await updateUserTeam(userId, teamId);
    } catch (e) {
      console.error('Failed to assign user', e);
    }
  };

  const handleUpdateTeam = async (teamId: string) => {
    if (!editTeamName.trim()) return;
    try {
      await updateTeam(teamId, editTeamName.trim());
      setEditingTeamId(null);
    } catch (e) {
      console.error('Failed to update team', e);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (window.confirm('Are you sure you want to delete this project? This will remove all assigned members and delete all chat history. This action cannot be undone.')) {
      try {
        await deleteTeam(teamId);
        if (selectedTeamId === teamId) setSelectedTeamId(null);
      } catch (e) {
        console.error('Failed to delete team', e);
      }
    }
  };

  if (!currentUser) return null;

  const isCaptain = currentUser.role === 'CAPTAIN';

  if (!isCaptain) {
    if (!currentUser.teamId) {
      return (
        <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div className="sh-card" style={{ padding: '4rem 2rem' }}>
            <Users size={48} style={{ color: 'var(--muted-foreground)', marginBottom: '1rem', opacity: 0.5 }} />
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>No Active Project Assigned</h2>
            <p className="sh-card-description">You have not been assigned to a Project Team yet. Please wait for your Captain to assign you to a group.</p>
          </div>
        </div>
      );
    }

    const myTeam = teams.find(t => t.id === currentUser.teamId);
    if (!myTeam) return <div style={{ padding: '2rem' }}>Loading project bounds...</div>;

    const myTeamMembers = members.filter(m => m.teamId === myTeam.id);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '1rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
         <div className="sh-card sh-mb-4" style={{ padding: '1.25rem' }}>
           <h1 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
             <Users style={{ color: 'var(--primary)' }} size={24} />
             My Project: {myTeam.name}
           </h1>
           <p className="sh-card-description" style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
             Dedicated team workspace. Coordinate your assignments and tasks here.
           </p>
           
           <div style={{ padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '1rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
             <strong style={{ fontSize: '0.875rem', color: 'var(--foreground)', whiteSpace: 'nowrap' }}>Assigned Team Members:</strong>
             <div className="sh-flex sh-gap-1 sh-flex-wrap" style={{ flex: 1 }}>
               {myTeamMembers.length === 0 ? (
                 <span style={{ color: 'var(--muted-foreground)', fontSize: '0.75rem' }}>No other members found.</span>
               ) : (
                 myTeamMembers.map(m => (
                   <span key={m.id} style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem', borderRadius: '9999px', backgroundColor: m.id === currentUser.id ? 'var(--primary)' : 'rgba(37,99,235,0.1)', color: m.id === currentUser.id ? 'white' : 'var(--primary)', fontWeight: 500 }}>
                     {m.name} {m.id === currentUser.id && '(You)'}
                   </span>
                 ))
               )}
             </div>
           </div>
         </div>
         
         <div className="sh-card" style={{ flex: 1, position: 'relative', overflow: 'hidden', padding: 0, display: 'flex', flexDirection: 'column' }}>
           <Chat 
             roomId={myTeam.id} 
             roomName={`${myTeam.name} Secure Comm`} 
             description="" 
           />
         </div>
      </div>
    );
  }

  // Captain View
  const selectedTeam = teams.find(t => t.id === selectedTeamId);
  const selectedTeamMembers = members.filter(m => m.teamId === selectedTeamId);
  let unassignedMembers = members.filter(m => !m.teamId);

  // Fallback: If the Captain is somehow missing from the query results (e.g. from local caching)
  if (isCaptain && !currentUser.teamId && !unassignedMembers.some(m => m.id === currentUser.id)) {
    // Make sure they aren't somehow assigned but cached strangely:
    const inMembers = members.find(m => m.id === currentUser.id);
    if (!inMembers || !inMembers.teamId) {
      unassignedMembers = [currentUser, ...unassignedMembers];
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 4rem)', width: '100%', maxWidth: 'none', margin: '0', padding: '0 1rem' }}>
      <div className="sh-mb-4" style={{ flexShrink: 0 }}>
        <h1 style={{ fontSize: '1.875rem' }}>Project Teams</h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>Organize members into 3-4 person squads and monitor their communications.</p>
      </div>

      <div className="sh-grid-1-2" style={{ gridTemplateColumns: 'minmax(300px, 1fr) 2.5fr', flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        {/* Left Column - Team Management */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
          
          <div className="sh-card">
            <div className="sh-flex-between sh-items-center sh-mb-4">
              <h2 className="sh-card-title">Active Teams</h2>
              <button 
                onClick={() => setIsCreatingTeam(!isCreatingTeam)}
                className="sh-button sh-button-outline"
                style={{ padding: '0.25rem 0.5rem', height: 'auto' }}
              >
                <FolderPlus size={16} style={{ marginRight: '0.5rem' }} /> New Team
              </button>
            </div>

            {isCreatingTeam && (
              <form onSubmit={handleCreateTeam} className="sh-mb-4" style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  className="sh-input" 
                  placeholder="Team Name..." 
                  value={newTeamName}
                  onChange={e => setNewTeamName(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="sh-button sh-button-primary">Save</button>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {teams.length === 0 ? (
                <p className="sh-card-description">No teams created yet.</p>
              ) : (
                teams.map(t => {
                  const teamMembers = members.filter(m => m.teamId === t.id);
                  const teamCount = teamMembers.length;
                  return (
                    <div 
                      key={t.id}
                      onClick={() => setSelectedTeamId(t.id)}
                      style={{ 
                        padding: '1rem', 
                        borderRadius: '0.75rem', 
                        border: selectedTeamId === t.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                        backgroundColor: selectedTeamId === t.id ? 'rgba(211, 60, 68, 0.05)' : 'var(--background)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ 
                          fontWeight: 600, 
                          whiteSpace: expandedTeamId === t.id ? 'normal' : 'nowrap', 
                          overflow: 'hidden', 
                          textOverflow: 'ellipsis', 
                          flex: 1, 
                          marginRight: '1rem', 
                          fontSize: '1.0rem',
                          lineHeight: '1.2'
                        }}>{t.name}</div>
                        <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                          <div className="sh-badge" style={{ flexShrink: 0, padding: '0.125rem 0.35rem', fontSize: '0.65rem' }}>{teamCount}/4</div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setExpandedTeamId(expandedTeamId === t.id ? null : t.id); }}
                            className="sh-button sh-button-ghost"
                            style={{ padding: '0.25rem', height: 'auto', color: 'var(--muted-foreground)' }}
                            title={expandedTeamId === t.id ? "Minimize" : "Maximize view"}
                          >
                            {expandedTeamId === t.id ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                          </button>
                        </div>
                      </div>
                      
                      {teamCount > 0 && expandedTeamId === t.id && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.5rem' }}>
                          {teamMembers.map(m => (
                            <span key={m.id} style={{ fontSize: '0.75rem', padding: '0.125rem 0.5rem', backgroundColor: selectedTeamId === t.id ? 'var(--primary)' : 'rgba(37,99,235,0.1)', color: selectedTeamId === t.id ? 'white' : 'var(--primary)', borderRadius: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100px' }}>
                              {m.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="sh-card">
            <h2 className="sh-card-title sh-mb-4">Unassigned Members</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {unassignedMembers.length === 0 ? (
                <p className="sh-card-description">All active members are assigned to a team.</p>
              ) : (
                unassignedMembers.map(m => (
                  <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '0.5rem' }}>
                    <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, marginRight: '1rem' }}>{m.name}</div>
                    {selectedTeamId && (
                      <button 
                        onClick={() => handleAssignUser(m.id, selectedTeamId)}
                        className="sh-button sh-button-ghost"
                        style={{ color: 'var(--primary)', padding: '0.25rem 0.5rem', height: 'auto', fontSize: '0.75rem', flexShrink: 0 }}
                      >
                        <UserPlus size={14} style={{ marginRight: '0.25rem' }} /> Add to {selectedTeam?.name}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column - Team Detail / Chat */}
        <div className="sh-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
          {selectedTeam ? (
            <>
              <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--background)' }}>
                {editingTeamId === selectedTeam.id ? (
                  <div className="sh-flex sh-items-center sh-gap-2 sh-mb-4">
                    <input 
                      type="text"
                      className="sh-input"
                      value={editTeamName}
                      onChange={(e) => setEditTeamName(e.target.value)}
                      style={{ maxWidth: '300px' }}
                      autoFocus
                    />
                    <button 
                      onClick={() => handleUpdateTeam(selectedTeam.id)}
                      className="sh-button sh-button-primary"
                      style={{ padding: '0.5rem', height: 'auto' }}
                      title="Save"
                    >
                      <Check size={18} />
                    </button>
                    <button 
                      onClick={() => setEditingTeamId(null)}
                      className="sh-button sh-button-ghost"
                      style={{ padding: '0.5rem', height: 'auto' }}
                      title="Cancel"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <div className="sh-flex-between sh-items-start sh-mb-2">
                    <h3 className="sh-card-title" style={{ fontSize: '1.125rem', flex: 1, marginRight: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      Viewing: {selectedTeam.name}
                    </h3>
                    <div className="sh-flex sh-gap-1" style={{ flexShrink: 0 }}>
                      <button 
                        onClick={() => { setEditingTeamId(selectedTeam.id); setEditTeamName(selectedTeam.name); }}
                        className="sh-button sh-button-ghost"
                        style={{ padding: '0.5rem', color: 'var(--foreground)', height: 'auto' }}
                        title="Rename Project"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteTeam(selectedTeam.id)}
                        className="sh-button sh-button-ghost"
                        style={{ padding: '0.5rem', color: 'var(--destructive)', height: 'auto' }}
                        title="Delete Project"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {selectedTeamMembers.length === 0 ? (
                    <span className="sh-card-description">Empty team.</span>
                  ) : (
                    selectedTeamMembers.map(m => (
                      <div key={m.id} className="sh-badge sh-badge-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0.5rem 0.25rem 0.75rem' }}>
                        {m.name}
                        <button 
                          onClick={() => handleAssignUser(m.id, null)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <Chat 
                  roomId={selectedTeam.id} 
                  roomName={`Project: ${selectedTeam.name}`} 
                  description="Captain Oversight Mode. You can read and participate in their secure channel."
                />
              </div>
            </>
          ) : (
            <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--muted-foreground)' }}>
              <Users size={48} style={{ opacity: 0.2, margin: '0 auto 1rem' }} />
              <p>Select a team on the left to monitor their project discord and manage their members.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
