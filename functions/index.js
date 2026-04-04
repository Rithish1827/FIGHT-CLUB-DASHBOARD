/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const { setGlobalOptions } = require("firebase-functions");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

setGlobalOptions({ maxInstances: 10 });

exports.sendChatNotification = onDocumentCreated("chats/{chatId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const chatData = snapshot.data();
  const roomId = chatData.roomId;
  const senderId = chatData.userId;
  const senderName = chatData.userName || "Someone";
  const messageText = chatData.text || "Sent a message";

  logger.info(`New message in room ${roomId} by ${senderName}`);

  let targetTokens = [];
  let roomName = "Global Chat";

  try {
    // 1. Determine whom to notify based on roomId
    let usersQuery;
    
    if (roomId === "global") {
      // It's the common discord, everyone gets it
      usersQuery = db.collection("users").get();
    } else {
      // It's a specific team discord, fetch team name first
      const teamDoc = await db.collection("teams").doc(roomId).get();
      if (teamDoc.exists) {
        roomName = `Project: ${teamDoc.data().name}`;
      } else {
        roomName = "Project Discord";
      }

      // People who get team notifications:
      // Members of the team OR Captains (captains observe all teams)
      usersQuery = db.collection("users").get();
    }

    const usersSnap = await usersQuery;

    usersSnap.forEach((doc) => {
      const userData = doc.data();
      // Skip the sender
      if (userData.id === senderId) return;

      // Filter logic if it's a team chat
      if (roomId !== "global") {
        if (userData.role !== "CAPTAIN" && userData.teamId !== roomId) {
          return;
        }
      }

      // Add to tokens list if fcmToken exists
      if (userData.fcmToken) {
        targetTokens.push(userData.fcmToken);
      }
    });

    if (targetTokens.length === 0) {
      logger.info("No tokens found to send notifications to.");
      return;
    }

    const payload = {
      notification: {
        title: `${senderName} in ${roomName}`,
        body: messageText,
      },
      data: {
        url: "/chat",
        roomId: roomId
      },
      android: {
        priority: "high",
        notification: {
          sound: "default",
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
        }
      },
      webpush: {
        headers: {
          Urgency: "high",
        }
      },
      tokens: targetTokens,
    };

    logger.info(`Sending ${targetTokens.length} notifications`);
    const response = await messaging.sendEachForMulticast(payload);
    
    // Cleanup invalid tokens if any
    const tokensToRemove = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const error = resp.error;
        if (
          error.code === "messaging/invalid-registration-token" ||
          error.code === "messaging/registration-token-not-registered"
        ) {
          tokensToRemove.push(targetTokens[idx]);
        }
      }
    });

    if (tokensToRemove.length > 0) {
      // To remove tokens, we have to find which user has them.
      // Easiest is to query users by token, though inefficient if many.
      // Better to just map them during token generation if we had one.
      // For now, let's just ignore or do a basic cleanup if needed.
      logger.info(`Clean up ${tokensToRemove.length} invalid tokens.`);
    }

    logger.info(`Successfully sent ${response.successCount} messages; Failed ${response.failureCount}.`);
  } catch (error) {
    logger.error("Error sending chat notification:", error);
  }
});
