import admin from 'firebase-admin';

if (!admin.apps.length && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace literal \n characters from env vars to actual newlines
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
} else if (!admin.apps.length) {
  console.warn('Firebase Admin credentials missing. Push notifications will be disabled.');
}

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { roomId, senderId, senderName, messageText } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://zmpgajpudwlgqrawcwcm.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';
    const supabase = createClient(supabaseUrl, supabaseKey);

    let captainTokens = [];
    let memberTokens = [];
    let roomName = 'Global Chat';
    let users = [];

    if (roomId === 'global') {
      const { data } = await supabase.from('users').select('*');
      users = data || [];
    } else {
      const { data: teamDoc } = await supabase.from('teams').select('*').eq('id', roomId).single();
      if (teamDoc) {
        roomName = `Project: ${teamDoc.name}`;
      } else {
        roomName = 'Project Discord';
      }
      const { data } = await supabase.from('users').select('*');
      users = data || [];
    }

    users.forEach((userData) => {
      if (userData.id === senderId) return;

      if (roomId !== 'global') {
        if (userData.role !== 'CAPTAIN' && userData.team_id !== roomId) {
          return;
        }
      }

      if (userData.fcm_token) {
        if (userData.role === 'CAPTAIN') captainTokens.push(userData.fcm_token);
        else memberTokens.push(userData.fcm_token);
      }
    });

    if (captainTokens.length === 0 && memberTokens.length === 0) {
      return res.status(200).json({ message: 'No tokens found to send notifications to.' });
    }

    let sentCount = 0;
    let failedCount = 0;

    const notificationTitle = `${senderName || 'Someone'} in ${roomName}`;
    const notificationBody = messageText || 'Sent a message';

    const basePayload = {
      notification: {
        title: notificationTitle,
        body: notificationBody,
      },
      android: {
        priority: 'high',
        notification: {
          icon: '/logo.png',
          sound: 'default'
        }
      }
    };

    if (captainTokens.length > 0) {
      const url = roomId === 'global' ? '/chat' : '/captain/projects';
      const payload = {
        ...basePayload,
        data: { url },
        webpush: {
          headers: { Urgency: 'high' },
          fcmOptions: { link: url },
          notification: { 
            title: notificationTitle,
            body: notificationBody,
            icon: '/logo.png', 
            requireInteraction: true 
          }
        },
        tokens: captainTokens
      };
      const response = await admin.messaging().sendEachForMulticast(payload);
      sentCount += response.successCount;
      failedCount += response.failureCount;
    }

    if (memberTokens.length > 0) {
      const url = roomId === 'global' ? '/chat' : '/member/project';
      const payload = {
        ...basePayload,
        data: { url },
        webpush: {
          headers: { Urgency: 'high' },
          fcmOptions: { link: url },
          notification: { 
            title: notificationTitle,
            body: notificationBody,
            icon: '/logo.png', 
            requireInteraction: true 
          }
        },
        tokens: memberTokens
      };
      const response = await admin.messaging().sendEachForMulticast(payload);
      sentCount += response.successCount;
      failedCount += response.failureCount;
    }

    res.status(200).json({ 
      success: true, 
      sent: sentCount, 
      failed: failedCount 
    });
  } catch (error) {
    console.error('Error sending push notification:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
}
