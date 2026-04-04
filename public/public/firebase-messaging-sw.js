importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBdE4-6zJic4mgMTbh8FhqcUjazwuSt3UA",
  authDomain: "fight-club-dashboard.firebaseapp.com",
  projectId: "fight-club-dashboard",
  storageBucket: "fight-club-dashboard.firebasestorage.app",
  messagingSenderId: "29282084590",
  appId: "1:29282084590:web:111e36350f145117f7b5ff",
  measurementId: "G-B4JVQ6V6DF"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // If payload contains notification, FCM handles display automatically.
  if (payload.notification) {
    return;
  }

  const notificationTitle = payload.data?.title || 'New Message';
  const notificationOptions = {
    body: payload.data?.body || '',
    icon: '/logo.png',
    data: {
      url: payload.data?.url || '/'
    }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  // FCM SDK nests background message data inside FCM_MSG
  const customData = event.notification.data?.FCM_MSG?.data || event.notification.data || {};
  const urlToOpen = customData.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(urlToOpen) && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, then open the target URL in a new window/tab.
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
