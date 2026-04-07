import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Initialize Firebase Admin securely from environment variables
if (!admin.apps.length && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Ensure newlines are properly parsed from the environment variable
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
} else if (!admin.apps.length) {
  console.warn('Firebase Admin credentials missing. Push notifications will be disabled.');
}

// API endpoint for sending push notifications
app.post('/api/notify', async (req, res) => {
  try {
    const { roomId, senderId, senderName, messageText } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://zmpgajpudwlgqrawcwcm.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InptcGdhanB1ZHdsZ3FyYXdjd2NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NDc5ODksImV4cCI6MjA5MTAyMzk4OX0.wODqc_-2C7LMKbHsf1GV0JgetfJqgZe-Y7StGpe7c2Y';
    const supabase = createClient(supabaseUrl, supabaseKey);

    const targetTokens = [];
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
        targetTokens.push(userData.fcm_token);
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
