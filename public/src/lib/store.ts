import { auth, db } from './firebase';
export { auth };

import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  deleteDoc,
  addDoc,
  onSnapshot,
  orderBy
} from 'firebase/firestore';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail
} from 'firebase/auth';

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
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const fbUser = userCredential.user;

  const newUser: User = {
    id: fbUser.uid,
    name,
    email,
    role,
    points: 0,
    activityPoints: initialActivityPoints,
    rewardPoints: initialRewardPoints,
    approvalStatus: role === 'CAPTAIN' ? 'APPROVED' : 'PENDING',
    primarySkills: primarySkills || [],
    secondarySkills: secondarySkills || []
  };

  await setDoc(doc(db, 'users', fbUser.uid), newUser);
  return newUser;
};

export const loginUser = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));

  if (!userDoc.exists()) {
    throw new Error('User record not found in database.');
  }

  const userData = userDoc.data() as User;

  if (userData.approvalStatus === 'PENDING') {
    await signOut(auth);
    throw new Error('Account pending approval from a Captain.');
  }

  return userData;
};

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  const userCredential = await signInWithPopup(auth, provider);
  const fbUser = userCredential.user;

  const userDocRef = doc(db, 'users', fbUser.uid);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    const newUser: User = {
      id: fbUser.uid,
      name: fbUser.displayName || 'Google User',
      email: fbUser.email || '',
      role: 'MEMBER',
      points: 0,
      activityPoints: 0,
      rewardPoints: 0,
      approvalStatus: 'PENDING_SKILLS',
      primarySkills: [],
      secondarySkills: []
    };

    await setDoc(userDocRef, newUser);
    return newUser;
  }

  const userData = userDoc.data() as User;

  if (userData.approvalStatus === 'PENDING') {
    await signOut(auth);
    throw new Error('Account pending approval from a Captain.');
  }

  return userData;
};

export const logout = () => {
  return signOut(auth);
};

export const resetPassword = async (email: string) => {
  return sendPasswordResetEmail(auth, email);
};

export const registerPushNotifications = async (userId: string) => {
  try {
    const { getToken } = await import('firebase/messaging');
    const { messaging } = await import('./firebase');
    if (!messaging) return;

    if ('serviceWorker' in navigator && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
           await Notification.requestPermission();
        } catch(e) {
           console.warn('Silent permission request failed', e);
        }
      }
      
      if (Notification.permission === 'granted') {
        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        const token = await getToken(messaging, { 
          vapidKey: 'BLsOieLAyt_lY0trRRCyQpl5zbtpZS7-8-wbEBjV7al4WCwQwmTKPb2bdrJ3_y97PUbre4w0NQ0KJpPfOBRYaYs',
          serviceWorkerRegistration: registration
        });
        
        if (token) {
          await updateDoc(doc(db, 'users', userId), { fcmToken: token });
        }
      }
    }
  } catch (error) {
    console.warn('Push notification registration failed or not supported:', error);
  }
};

// ----------------------------------------------------------------------------
// Data Fetching & Mutations
// ----------------------------------------------------------------------------

export const getCurrentUserRecord = async (uid: string): Promise<User | null> => {
  const userDoc = await getDoc(doc(db, 'users', uid));
  if (userDoc.exists()) return userDoc.data() as User;
  return null;
};

export const getAllMembers = async (): Promise<User[]> => {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map((d) => d.data() as User);
};

export const subscribeToMembers = (callback: (members: User[]) => void) => {
  const q = query(collection(db, 'users'));
  return onSnapshot(q, (snapshot) => {
    const members = snapshot.docs.map(d => d.data() as User);
    callback(members);
  });
};

export const createTeam = async (name: string) => {
  const newTeamRef = doc(collection(db, 'teams'));
  const team: Team = {
    id: newTeamRef.id,
    name,
    createdAt: Date.now()
  };
  await setDoc(newTeamRef, team);
  return team;
};

export const updateTeam = async (id: string, name: string) => {
  await updateDoc(doc(db, 'teams', id), { name });
};

export const deleteTeam = async (id: string) => {
  // Delete Team Document
  await deleteDoc(doc(db, 'teams', id));

  // Unlink members from this team
  const usersSnap = await getDocs(query(collection(db, 'users'), where('teamId', '==', id)));
  const updatePromises = usersSnap.docs.map(d => updateDoc(d.ref, { teamId: null }));
  await Promise.all(updatePromises);

  // Delete all chat messages in this team's room
  const chatSnap = await getDocs(query(collection(db, 'chats'), where('roomId', '==', id)));
  const chatDeletePromises = chatSnap.docs.map(d => deleteDoc(d.ref));
  await Promise.all(chatDeletePromises);
};

export const subscribeToTeams = (callback: (teams: Team[]) => void) => {
  const q = query(collection(db, 'teams'), orderBy('createdAt', 'asc'));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(d => d.data() as Team));
  });
};

export const updateUserTeam = async (userId: string, teamId: string | null) => {
  await updateDoc(doc(db, 'users', userId), { teamId });
};

export const approveUser = async (userId: string) => {
  await updateDoc(doc(db, 'users', userId), { approvalStatus: 'APPROVED' });
};

export const editActivityPoints = async (userId: string, newPoints: number) => {
  await updateDoc(doc(db, 'users', userId), {
    activityPoints: newPoints,
    points: newPoints
  });
};

export const rejectUser = async (userId: string) => {
  await setDoc(doc(db, 'users', userId), { approvalStatus: 'REJECTED' }, { merge: true });

  const { deleteDoc } = await import('firebase/firestore');
  await deleteDoc(doc(db, 'users', userId));
};

// ----------------------------------------------------------------------------
// Tasks
// ----------------------------------------------------------------------------

export const addTask = async (taskData: Omit<AppTask, 'id' | 'createdAt' | 'status'> & { status?: TaskStatus; proof?: string; proofType?: 'text' | 'image' }) => {
  const newTaskRef = doc(collection(db, 'tasks'));

  const task: AppTask = {
    ...taskData,
    id: newTaskRef.id,
    createdAt: Date.now(),
    status: taskData.status || 'PENDING'
  };

  await setDoc(newTaskRef, task);

  // Email Notifications Integration via API
  try {
    const assignedToUserDoc = await getDoc(doc(db, 'users', taskData.assignedTo));
    const assignedByUserDoc = await getDoc(doc(db, 'users', taskData.assignedBy));
    
    if (assignedToUserDoc.exists() && assignedByUserDoc.exists()) {
      const assignee = assignedToUserDoc.data() as User;
      const assigner = assignedByUserDoc.data() as User;

      if (assignee.id !== assigner.id) {
        // Captain assigned a task to a member - notify the member (assignee)
        if (assignee.email) {
          fetch('/api/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: assignee.email,
              subject: `New Task Assigned: ${task.title}`,
              html: `<p>Hello ${assignee.name},</p><p>You have been assigned a new task: <b>${task.title}</b></p><p><b>Description:</b> ${task.description || ''}</p><p><b>Points:</b> ${task.pointsValue}</p><p><i>Assigned by: ${assigner.name}</i></p>`
            })
          }).catch(err => console.warn('Email notification error:', err));
        }
      } else {
        // Member created a custom log activity (self-assigned) - notify the Captains
        const captainsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'CAPTAIN')));
        const captainEmails = captainsSnap.docs.map(d => (d.data() as User).email).filter(Boolean);
        
        if (captainEmails.length > 0) {
          fetch('/api/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: captainEmails,
              subject: `Custom Activity Requested by ${assignee.name}`,
              html: `<p>Hello Captain,</p><p><b>${assignee.name}</b> has logged a custom activity requesting ${task.pointsValue} points.</p><p><b>Activity/Task:</b> ${task.title}</p><p><b>Description:</b> ${task.description || ''}</p><p>Please review and approve this activity from your dashboard.</p>`
            })
          }).catch(err => console.warn('Email notification error:', err));
        }
      }
    }
  } catch (error) {
    console.error("Error creating email notification:", error);
  }
};

export const getAllTasks = async (): Promise<AppTask[]> => {
  const snap = await getDocs(collection(db, 'tasks'));
  return snap.docs.map((d) => d.data() as AppTask);
};

export const getTasksForUser = async (userId: string): Promise<AppTask[]> => {
  const q = query(collection(db, 'tasks'), where('assignedTo', '==', userId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AppTask);
};

export const subscribeToMyTasks = (userId: string, callback: (tasks: AppTask[]) => void) => {
  const q = query(collection(db, 'tasks'), where('assignedTo', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const tasks = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as AppTask[];
    callback(tasks);
  });
};

export const uploadProofImage = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      resolve(reader.result as string);
    };

    reader.onerror = () => {
      reject(new Error('Failed to parse file to Base64'));
    };

    reader.readAsDataURL(file);
  });
};

export const submitTaskForReview = async (
  taskId: string,
  proof: string,
  proofType: 'text' | 'image' = 'text'
) => {
  await updateDoc(doc(db, 'tasks', taskId), {
    status: 'AWAITING_REVIEW',
    proof,
    proofType
  });
};

export const approveTaskCompletion = async (
  taskId: string,
  memberId: string,
  finalPointsValue: number
) => {
  await updateDoc(doc(db, 'tasks', taskId), {
    status: 'COMPLETED',
    pointsValue: finalPointsValue
  });

  const userRef = doc(db, 'users', memberId);
  const userDoc = await getDoc(userRef);

  if (userDoc.exists()) {
    const currentActivityPoints = userDoc.data().activityPoints || 0;
    const legacyPoints = userDoc.data().points || 0;

    await updateDoc(userRef, {
      activityPoints: currentActivityPoints + finalPointsValue,
      points: legacyPoints + finalPointsValue
    });
  }
};

export const rejectTaskCompletion = async (taskId: string) => {
  await updateDoc(doc(db, 'tasks', taskId), {
    status: 'PENDING',
    proof: '',
    proofType: 'text'
  });
};

export const deleteTask = async (taskId: string) => {
  await deleteDoc(doc(db, 'tasks', taskId));
};

export const completeProfile = async (
  userId: string,
  primarySkills: string[],
  secondarySkills: string[],
  initialActivityPoints: number = 0,
  initialRewardPoints: number = 0
) => {
  await updateDoc(doc(db, 'users', userId), {
    primarySkills,
    secondarySkills,
    activityPoints: initialActivityPoints,
    rewardPoints: initialRewardPoints,
    approvalStatus: 'PENDING'
  });

  await signOut(auth);
};

export const registerForegroundNotificationListener = async () => {
  try {
    const { onMessage } = await import('firebase/messaging');
    const { messaging } = await import('./firebase');
    if (!messaging) return;

    onMessage(messaging, (payload) => {
      import('react-hot-toast').then(({ default: toast }) => {
        const title = payload.notification?.title || 'New Message';
        const body = payload.notification?.body || '';
        toast(`${title}\n${body}`, { 
          duration: 4000, 
          position: 'top-right',
          icon: '💬',
        });
      });
    });
  } catch(e) {
    console.warn("Foreground notifications fail", e);
  }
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

export const subscribeToChat = (roomId: string, callback: (messages: ChatMessage[]) => void) => {
  // Removing orderBy() completely to avoid ANY hidden composite index requirements
  const q = query(collection(db, 'chats'), where('roomId', '==', roomId));
  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as ChatMessage[];
    
    // Sort safely in-memory so Firebase doesn't panic and kill the chat stream
    messages.sort((a, b) => a.createdAt - b.createdAt);
    
    callback(messages);
  });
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
    userId,
    userName,
    userRole,
    roomId,
    createdAt: Date.now()
  };
  
  if (replyData) {
    payload.replyToId = replyData.id;
    payload.replyToUserName = replyData.userName;
    payload.replyToText = replyData.text;
  }

  if (image) {
    payload.image = image;
  }
  
  await addDoc(collection(db, 'chats'), payload);

  // Trigger push notification asynchronously (free vercel backend)
  fetch('/api/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      roomId,
      senderId: userId,
      senderName: userName,
      messageText: text,
    })
  }).catch(err => console.warn('Push notification error:', err));
};

export const editChatMessage = async (messageId: string, newText: string) => {
  await updateDoc(doc(db, 'chats', messageId), {
    text: newText,
    editedAt: Date.now()
  });
};

export const deleteChatMessage = async (messageId: string) => {
  await deleteDoc(doc(db, 'chats', messageId));
};

export const getAvailableRoomsForUser = async (user: User): Promise<{id: string, name: string}[]> => {
  const rooms = [{ id: 'global', name: 'Global Chat' }];
  
  if (user.role === 'CAPTAIN') {
    const { getDocs, collection } = await import('firebase/firestore');
    const teamsSnap = await getDocs(collection(db, 'teams'));
    teamsSnap.docs.forEach(d => {
      rooms.push({ id: d.id, name: `Project: ${d.data().name}` });
    });
  } else if (user.teamId) {
    const { getDoc, doc } = await import('firebase/firestore');
    const teamDoc = await getDoc(doc(db, 'teams', user.teamId));
    if (teamDoc.exists()) {
      rooms.push({ id: user.teamId, name: `Project: ${teamDoc.data().name}` });
    }
  }
  return rooms;
};

export const forwardMessages = async (messageIds: string[], targetRoomId: string, currentUser: User) => {
  const { getDoc, doc, addDoc, collection } = await import('firebase/firestore');
  const chatsRef = collection(db, 'chats');
  
  // To keep chronological order, fetch all then sort, but since they are independent docs, 
  // we can fetch them, sort them by createdAt, and then insert them.
  const fetchedDocs = [];
  for (const id of messageIds) {
    const msgDoc = await getDoc(doc(db, 'chats', id));
    if (msgDoc.exists()) {
      fetchedDocs.push(msgDoc.data() as ChatMessage);
    }
  }
  
  fetchedDocs.sort((a, b) => a.createdAt - b.createdAt);
  
  for (const data of fetchedDocs) {
    const payload: any = {
      text: `[Forwarded from ${data.userName}]\n${data.text}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      roomId: targetRoomId,
      createdAt: Date.now()
    };
    if (data.image) payload.image = data.image;
    
    await addDoc(chatsRef, payload);
    // Add a tiny delay to ensure proper ordering in target room
    await new Promise(r => setTimeout(r, 10));

    // Trigger push notification asynchronously
    fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomId: targetRoomId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        messageText: payload.text,
      })
    }).catch(err => console.warn('Push notification error:', err));
  }
};