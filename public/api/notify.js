import admin from 'firebase-admin';

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace literal \n characters from env vars to actual newlines
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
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

    const db = admin.firestore();
    let captainTokens = [];
    let memberTokens = [];
    let roomName = 'Global Chat';
    let usersQuery;

    if (roomId === 'global') {
      usersQuery = db.collection('users').get();
    } else {
      const teamDoc = await db.collection('teams').doc(roomId).get();
      if (teamDoc.exists) {
        roomName = `Project: ${teamDoc.data().name}`;
      } else {
        roomName = 'Project Discord';
      }
      usersQuery = db.collection('users').get();
    }

    const usersSnap = await usersQuery;

    usersSnap.forEach((doc) => {
      const userData = doc.data();
      if (userData.id === senderId) return;

      if (roomId !== 'global') {
        if (userData.role !== 'CAPTAIN' && userData.teamId !== roomId) {
          return;
        }
      }

      if (userData.fcmToken) {
        if (userData.role === 'CAPTAIN') captainTokens.push(userData.fcmToken);
        else memberTokens.push(userData.fcmToken);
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
