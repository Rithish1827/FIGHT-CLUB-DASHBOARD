const admin = require('firebase-admin');

// Connect to local emulator
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';

admin.initializeApp({
  projectId: 'demo-project'
});

const auth = admin.auth();
const db = admin.firestore();

async function createCaptain() {
  try {
    let uid;
    try {
      const userRecord = await auth.createUser({
        email: 'captain@test.com',
        password: 'password123',
        displayName: 'Test Captain',
      });
      uid = userRecord.uid;
    } catch (e) {
      if (e.code === 'auth/email-already-exists') {
        console.log('User already exists in Auth, fetching UID...');
        const userRecord = await auth.getUserByEmail('captain@test.com');
        uid = userRecord.uid;
      } else {
        throw e;
      }
    }

    await db.collection('users').doc(uid).set({
      id: uid,
      name: 'Test Captain',
      email: 'captain@test.com',
      role: 'CAPTAIN',
      approvalStatus: 'APPROVED',
      points: 0,
    });

    console.log('Successfully created test captain:');
    console.log('Email: captain@test.com');
    console.log('Password: password123');
  } catch (error) {
    console.error('Error creating captain:', error);
  }
}

createCaptain();
