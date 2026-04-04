import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Initialize Firebase Admin securely from environment variables
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Ensure newlines are properly parsed from the environment variable
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
}

// API endpoint for sending push notifications
app.post('/api/notify', async (req, res) => {
  try {
    const { roomId, senderId, senderName, messageText } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = admin.firestore();
    const targetTokens = [];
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
        targetTokens.push(userData.fcmToken);
      }
    });

    if (targetTokens.length === 0) {
      return res.status(200).json({ message: 'No tokens found to send notifications to.' });
    }

    const payload = {
      notification: {
        title: `${senderName || 'Someone'} in ${roomName}`,
        body: messageText || 'Sent a message',
      },
      android: {
        priority: 'high',
        notification: {
          icon: '/logo.png',
          sound: 'default'
        }
      },
      webpush: {
        headers: {
          Urgency: 'high'
        },
        notification: {
          icon: '/logo.png',
          requireInteraction: true
        }
      },
      tokens: targetTokens,
    };

    const response = await admin.messaging().sendEachForMulticast(payload);
    
    res.status(200).json({ 
      success: true, 
      sent: response.successCount, 
      failed: response.failureCount 
    });
  } catch (error) {
    console.error('Error sending push notification:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
});

// Serve the static React application build files
app.use(express.static(path.join(__dirname, 'dist')));

// Catch-all route to serve index.html for React Router
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start the Express server
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
