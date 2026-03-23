import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { getStorage, ref, uploadBytes } from "firebase/storage";
import fs from "fs";

const firebaseConfig = {
  apiKey: "AIzaSyBdE4-6zJic4mgMTbh8FhqcUjazwuSt3UA",
  authDomain: "fight-club-dashboard.firebaseapp.com",
  projectId: "fight-club-dashboard",
  storageBucket: "fight-club-dashboard.appspot.com",
  messagingSenderId: "29282084590",
  appId: "1:29282084590:web:111e36350f145117f7b5ff",
  measurementId: "G-B4JVQ6V6DF"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const storage = getStorage(app);

async function testUpload() {
  try {
    console.log("Creating test user...");
    const email = `testuser_${Date.now()}@example.com`;
    const password = "password123";
    await createUserWithEmailAndPassword(auth, email, password);
    console.log("Logged in as", email);

    console.log("Uploading test file...");
    const storageRef = ref(storage, `proofs/test_${Date.now()}.txt`);
    const fileData = new Uint8Array([1, 2, 3, 4]); // dummy data
    await uploadBytes(storageRef, fileData, { contentType: 'text/plain' });
    
    console.log("Upload successful!");
  } catch (err) {
    console.error("Upload failed!");
    console.error("Name:", err.name);
    console.error("Message:", err.message);
    console.error("Code:", err.code);
    console.error("Details:", err.customData);
  } finally {
    process.exit(0);
  }
}

testUpload();
