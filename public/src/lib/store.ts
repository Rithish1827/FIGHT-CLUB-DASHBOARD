import { supabase } from './supabase';

export type Role = 'CAPTAIN' | 'MEMBER';
export type ApprovalStatus = 'APPROVED' | 'PENDING' | 'PENDING_SKILLS';

export interface User {
  id: string;
  name: string;
  role: Role;
  points?: number;
  activityPoints: number;
  rewardPoints: number;
  approvalStatus: ApprovalStatus;
  email: string;
  primarySkills?: string[];
  secondarySkills?: string[];
  teamId?: string | null;
  fcmToken?: string | null;
}

export interface Team {
  id: string;
  name: string;
  createdAt: number;
}

export type TaskStatus = 'PENDING' | 'AWAITING_REVIEW' | 'COMPLETED';

export interface AppTask {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  status: TaskStatus;
  pointsValue: number;
  assignedBy: string;
  createdAt: number;
  proof?: string;
  proofType?: 'text' | 'image';
}

// ----------------------------------------------------------------------------
// Helpers map DB to CamelCase
// ----------------------------------------------------------------------------
const mapUserToCamel = (u: any): User => ({
  id: u.id,
  name: u.name,
  role: u.role,
  points: u.points,
  activityPoints: u.activity_points,
  rewardPoints: u.reward_points,
  approvalStatus: u.approval_status,
  email: u.email,
  primarySkills: u.primary_skills || [],
  secondarySkills: u.secondary_skills || [],
  teamId: u.team_id,
  fcmToken: u.fcm_token
});

const mapTaskToCamel = (t: any): AppTask => ({
  id: t.id,
  title: t.title,
  description: t.description,
  assignedTo: t.assigned_to,
  status: t.status,
  pointsValue: t.points_value,
  assignedBy: t.assigned_by,
  createdAt: Number(t.created_at),
  proof: t.proof,
  proofType: t.proof_type
});

// ----------------------------------------------------------------------------
// Authentication Flow
// ----------------------------------------------------------------------------

export const registerUser = async (
  email: string,
  password: string,
  name: string,
  role: Role,
  primarySkills?: string[],
  secondarySkills?: string[],
  initialActivityPoints: number = 0,
  initialRewardPoints: number = 0
) => {
  const { data: { user }, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!user) throw new Error('Could not create user account');

  const newUser = {
    id: user.id,
    name,
    email,
    role,
    points: 0,
    activity_points: initialActivityPoints,
    reward_points: initialRewardPoints,
    approval_status: role === 'CAPTAIN' ? 'APPROVED' : 'PENDING',
    primary_skills: primarySkills || [],
    secondary_skills: secondarySkills || []
  };

  const { error: dbError } = await supabase.from('users').upsert(newUser);
  if (dbError) throw dbError;

  return mapUserToCamel(newUser);
};

export const loginUser = async (email: string, password: string) => {
  // Clear stale session first
  await supabase.auth.signOut();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  if (!data.user) {
    throw new Error("Login failed: no user returned.");
  }

  const userDoc = await getCurrentUserRecord(data.user.id);

  if (!userDoc) {
    // Clean up broken session if custom user record is missing
    await supabase.auth.signOut();
    throw new Error("User record not found in database.");
  }

  return userDoc;
};

export const loginWithGoogle = async () => {
  const { error } = await supabase.auth.signInWithOAuth({ 
    provider: 'google',
    options: {
      redirectTo: window.location.origin
    }
  });
  if (error) throw error;
};

export const logout = async () => {
  try {
    await supabase.auth.signOut();
  } catch (e) {
    console.error("Logout error:", e);
  } finally {
    // safest cleanup
    localStorage.clear();
    sessionStorage.clear();
    if (!window.location.pathname.startsWith('/auth')) {
      window.location.href = "/auth";
    }
  }
};

export const resetPassword = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
};

export const registerPushNotifications = async (_userId: string) => {
  // Can be reimplemented if necessary. Leaving stub to not break app.
};

export const registerForegroundNotificationListener = async () => {
  // Stub
};

// ----------------------------------------------------------------------------
// Data Fetching & Mutations
// ----------------------------------------------------------------------------

const activeUserFetches = new Map<string, Promise<User | null>>();

export const getCurrentUserRecord = async (uid: string, retries = 2): Promise<User | null> => {
  if (activeUserFetches.has(uid)) {
    return activeUserFetches.get(uid)!;
  }

  const fetchPromise = (async () => {
    const doFetch = async (currentRetries: number): Promise<User | null> => {
      const { data, error } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (error) return null;
      
      if (!data) {
        if (currentRetries > 0) {
          await new Promise(r => setTimeout(r, 500));
          return doFetch(currentRetries - 1);
        }
        
        // Auto-create fallback for missing profile (e.g. from Google Auth, or manual table drops)
        try {
          if (sessionStorage.getItem('googleAuthIntent') === 'LOGIN') {
            console.warn(`User profile ${uid} missing in public.users, but intent is LOGIN. Aborting auto-recovery.`);
            return null;
          }

          console.warn(`User profile ${uid} missing in public.users. Attempting auto-recovery...`);
          const { data: authData } = await supabase.auth.getUser();
          const authUser = authData?.user;
          
          if (authUser && authUser.id === uid) {
            // Check if any captains exist to auto-promote the first user
            const { count } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'CAPTAIN');
            const isFirstUser = count === 0;
            
            const generatedName = authUser.user_metadata?.name || 
                                  authUser.user_metadata?.full_name || 
                                  authUser.email?.split('@')[0] || 
                                  'Unknown User';

            const newUser = {
              id: uid,
              name: generatedName,
              email: authUser.email || '',
              role: isFirstUser ? 'CAPTAIN' : 'MEMBER',
              points: 0,
              activity_points: 0,
              reward_points: 0,
              approval_status: isFirstUser ? 'APPROVED' : 'PENDING_SKILLS',
              primary_skills: [],
              secondary_skills: []
            };
            
            const { data: inserted, error: insertError } = await supabase.from('users').upsert(newUser).select().single();
            if (insertError) {
              console.error("Auto-recovery insert failed:", insertError);
            }
            if (!insertError && inserted) {
               return mapUserToCamel(inserted);
            } else if (!insertError) {
              console.error("Auto-recovery insert succeeded but returned no data.");
            }
          } else {
            console.warn("Auto-recovery aborted: no authUser found or id mismatch.");
          }
        } catch (e) {
          console.error("Auto-recovery threw an exception", e);
        }

        return null;
      }
      
      return mapUserToCamel(data);
    };

    return doFetch(retries);
  })();

  activeUserFetches.set(uid, fetchPromise);
  fetchPromise.finally(() => {
    activeUserFetches.delete(uid);
  });
  
  return fetchPromise;
};

export const getAllMembers = async (): Promise<User[]> => {
  const { data, error } = await supabase.from('users').select('*');
  if (error) return [];
  return data.map(mapUserToCamel);
};

export const subscribeToMembers = (callback: (members: User[]) => void) => {
  // Initial fetch
  getAllMembers().then(callback);

  const channel = supabase.channel('public:users')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, async () => {
      const data = await getAllMembers();
      callback(data);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const createTeam = async (name: string) => {
  const newTeam = { name, created_at: Date.now() };
  const { data, error } = await supabase.from('teams').insert(newTeam).select().single();
  if (error) throw error;
  return { id: data.id, name: data.name, createdAt: data.created_at } as Team;
};

export const updateTeam = async (id: string, name: string) => {
  const { error } = await supabase.from('teams').update({ name }).eq('id', id);
  if (error) throw error;
};

export const deleteTeam = async (id: string) => {
  await supabase.from('teams').delete().eq('id', id);
  // Unlinking users and chats handled by DB triggers/cascade or explicit logic since PG supports Cascade/Set Null
};

export const subscribeToTeams = (callback: (teams: Team[]) => void) => {
  const fetchTeams = async () => {
    const { data } = await supabase.from('teams').select('*').order('created_at', { ascending: true });
    if (data) callback(data.map(t => ({ id: t.id, name: t.name, createdAt: Number(t.created_at) })));
  };
  
  fetchTeams();

  const channel = supabase.channel('public:teams')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => {
      fetchTeams();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const updateUserTeam = async (userId: string, teamId: string | null) => {
  const { error } = await supabase.from('users').update({ team_id: teamId }).eq('id', userId);
  if (error) throw error;
};

export const approveUser = async (userId: string) => {
  const { error } = await supabase.from('users').update({ approval_status: 'APPROVED' }).eq('id', userId);
  if (error) throw error;
};

export const editActivityPoints = async (userId: string, newPoints: number) => {
  const { error } = await supabase.from('users').update({ activity_points: newPoints, points: newPoints }).eq('id', userId);
  if (error) throw error;
};

export const rejectUser = async (userId: string) => {
  await supabase.from('users').update({ approval_status: 'REJECTED' }).eq('id', userId);
  await supabase.from('users').delete().eq('id', userId);
  // Assuming auth deletion required from Edge Function
};

// ----------------------------------------------------------------------------
// Tasks
// ----------------------------------------------------------------------------

export const addTask = async (taskData: Omit<AppTask, 'id' | 'createdAt' | 'status'> & { status?: TaskStatus; proof?: string; proofType?: 'text' | 'image' }) => {
  const insertTask = {
    title: taskData.title,
    description: taskData.description,
    assigned_to: taskData.assignedTo,
    status: taskData.status || 'PENDING',
    points_value: taskData.pointsValue,
    assigned_by: taskData.assignedBy,
    created_at: Date.now(),
    proof: taskData.proof || null,
    proof_type: taskData.proofType || null
  };

  const { error } = await supabase.from('tasks').insert(insertTask);
  if (error) throw error;
};

export const getAllTasks = async (): Promise<AppTask[]> => {
  const { data, error } = await supabase.from('tasks').select('*');
  if (error) return [];
  return data.map(mapTaskToCamel);
};

export const getTasksForUser = async (userId: string): Promise<AppTask[]> => {
  const { data, error } = await supabase.from('tasks').select('*').eq('assigned_to', userId);
  if (error) return [];
  return data.map(mapTaskToCamel);
};

export const subscribeToMyTasks = (userId: string, callback: (tasks: AppTask[]) => void) => {
  const fetchTasks = async () => {
    callback(await getTasksForUser(userId));
  };
  
  fetchTasks();

  const channel = supabase.channel(`public:tasks:assigned_to=eq.${userId}-${Math.random()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `assigned_to=eq.${userId}` }, () => {
      fetchTasks();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const uploadProofImage = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round(height * (MAX_WIDTH / width));
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round(width * (MAX_HEIGHT / height));
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string); // Fallback to original
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        
        // Always compress to jpeg 60% quality to avoid massive payloads
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
        resolve(compressedBase64);
      };
      img.onerror = () => {
        reject(new Error('Failed to load image for compression'));
      };
      if (event.target?.result) {
        img.src = event.target.result as string;
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file to Base64'));
    };
    reader.readAsDataURL(file);
  });
};

export const submitTaskForReview = async (taskId: string, proof: string, proofType: 'text' | 'image' = 'text') => {
  const { error } = await supabase.from('tasks').update({ status: 'AWAITING_REVIEW', proof, proof_type: proofType }).eq('id', taskId);
  if (error) throw error;
};

export const approveTaskCompletion = async (taskId: string, memberId: string, finalPointsValue: number) => {
  const { error } = await supabase.from('tasks').update({ status: 'COMPLETED', points_value: finalPointsValue }).eq('id', taskId);
  if (error) throw error;

  const user = await getCurrentUserRecord(memberId);
  if (user) {
    const currentActivityPoints = user.activityPoints || 0;
    const legacyPoints = user.points || 0;
    await supabase.from('users').update({
      activity_points: currentActivityPoints + finalPointsValue,
      points: legacyPoints + finalPointsValue
    }).eq('id', memberId);
  }
};

export const rejectTaskCompletion = async (taskId: string) => {
  const { error } = await supabase.from('tasks').update({ status: 'PENDING', proof: null, proof_type: null }).eq('id', taskId);
  if (error) throw error;
};

export const deleteTask = async (taskId: string) => {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) throw error;
};

export const completeProfile = async (
  userId: string,
  primarySkills: string[],
  secondarySkills: string[],
  initialActivityPoints: number = 0,
  initialRewardPoints: number = 0,
  role: Role = 'MEMBER'
) => {
  await supabase.from('users').update({
    primary_skills: primarySkills,
    secondary_skills: secondarySkills,
    activity_points: initialActivityPoints,
    reward_points: initialRewardPoints,
    role,
    approval_status: role === 'CAPTAIN' ? 'APPROVED' : 'PENDING'
  }).eq('id', userId);
};

// ----------------------------------------------------------------------------
// Chat
// ----------------------------------------------------------------------------

export interface ChatMessage {
  id?: string;
  text: string;
  userId: string;
  userName: string;
  userRole: Role;
  createdAt: number;
  roomId: string;
  editedAt?: number;
  replyToId?: string;
  replyToUserName?: string;
  replyToText?: string;
  image?: string;
}

const mapChatToCamel = (c: any): ChatMessage => ({
  id: c.id,
  text: c.text,
  userId: c.user_id,
  userName: c.user_name,
  userRole: c.user_role as Role,
  createdAt: Number(c.created_at),
  roomId: c.room_id,
  editedAt: c.edited_at ? Number(c.edited_at) : undefined,
  replyToId: c.reply_to_id,
  replyToUserName: c.reply_to_user_name,
  replyToText: c.reply_to_text,
  image: c.image
});

export const subscribeToChat = (roomId: string, callback: (messages: ChatMessage[]) => void) => {
  const fetchChats = async () => {
    const { data } = await supabase.from('chats').select('*').eq('room_id', roomId).order('created_at', { ascending: true });
    if (data) callback(data.map(mapChatToCamel));
  };
  
  fetchChats();

  const channel = supabase.channel(`public:chats:room_id=eq.${roomId}-${Math.random()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chats', filter: `room_id=eq.${roomId}` }, () => {
      fetchChats();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const sendChatMessage = async (
  text: string, 
  userId: string, 
  userName: string, 
  userRole: Role,
  roomId: string,
  replyData?: { id: string, userName: string, text: string },
  image?: string
) => {
  const payload: any = {
    text,
    user_id: userId,
    user_name: userName,
    user_role: userRole,
    room_id: roomId,
    created_at: Date.now()
  };
  
  if (replyData) {
    payload.reply_to_id = replyData.id;
    payload.reply_to_user_name = replyData.userName;
    payload.reply_to_text = replyData.text;
  }

  if (image) payload.image = image;
  
  const { error } = await supabase.from('chats').insert(payload);
  if (error) throw error;
};

export const editChatMessage = async (messageId: string, newText: string) => {
  const { error } = await supabase.from('chats').update({ text: newText, edited_at: Date.now() }).eq('id', messageId);
  if (error) throw error;
};

export const deleteChatMessage = async (messageId: string) => {
  const { error } = await supabase.from('chats').delete().eq('id', messageId);
  if (error) throw error;
};

export const getAvailableRoomsForUser = async (user: User): Promise<{id: string, name: string}[]> => {
  const rooms = [{ id: 'global', name: 'Global Chat' }];
  
  if (user.role === 'CAPTAIN') {
    const { data: teams } = await supabase.from('teams').select('*');
    if (teams) {
      teams.forEach(d => rooms.push({ id: d.id, name: `Project: ${d.name}` }));
    }
  } else if (user.teamId) {
    const { data: team } = await supabase.from('teams').select('*').eq('id', user.teamId).single();
    if (team) {
      rooms.push({ id: user.teamId, name: `Project: ${team.name}` });
    }
  }
  return rooms;
};

export const forwardMessages = async (messageIds: string[], targetRoomId: string, currentUser: User) => {
  const { data: fetchedDocs } = await supabase.from('chats').select('*').in('id', messageIds).order('created_at', { ascending: true });
  
  if (fetchedDocs && fetchedDocs.length > 0) {
    for (const data of fetchedDocs) {
      const payload: any = {
        text: `[Forwarded from ${data.user_name}]\n${data.text}`,
        user_id: currentUser.id,
        user_name: currentUser.name,
        user_role: currentUser.role,
        room_id: targetRoomId,
        created_at: Date.now()
      };
      if (data.image) payload.image = data.image;
      
      await supabase.from('chats').insert(payload);
      await new Promise(r => setTimeout(r, 10)); // Tiny delay for ordering
    }
  }
};