// Firebase Cloud Messaging Background Service Worker
// Gives your web app the ability to receive push notifications when the tab or browser is in the background.

importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// Dynamically parse Firebase config parameters from service worker registration URL
const urlParams = new URLSearchParams(self.location.search);
const firebaseConfig = {
  apiKey: urlParams.get('apiKey') || 'AIzaSyDI_W4m0LswIXIMTuhEt87WXwTL5mAqs8k',
  authDomain: urlParams.get('authDomain') || 'algora-tech-fest.firebaseapp.com',
  projectId: urlParams.get('projectId') || 'algora-tech-fest',
  storageBucket: urlParams.get('storageBucket') || 'algora-tech-fest.firebasestorage.app',
  messagingSenderId: urlParams.get('messagingSenderId') || '25032068689',
  appId: urlParams.get('appId') || '1:25032068689:web:02fdcb35043dae27d4b270'
};

// Initialize Firebase App inside Service Worker if valid config exists
if (firebaseConfig.apiKey && typeof firebase !== 'undefined' && firebase.apps.length === 0) {
  firebase.initializeApp(firebaseConfig);
}

// Retrieve Firebase Messaging object
let messaging = null;
try {
  if (typeof firebase !== 'undefined' && firebase.messaging.isSupported()) {
    messaging = firebase.messaging();

    // Listen for background push notifications
    messaging.onBackgroundMessage((payload) => {
      console.log('[firebase-messaging-sw.js] Received background message:', payload);
      
      const notificationTitle = payload.notification?.title || payload.data?.title || 'Algora 2027 Notification';
      const notificationOptions = {
        body: payload.notification?.body || payload.data?.body || 'You have a new update from Algora 2027.',
        icon: payload.notification?.icon || '/algora_logo.png',
        data: {
          ...payload.data,
          link: payload.data?.link || payload.data?.url || payload.data?.btnLink || payload.fcmOptions?.link || '/'
        },
      };

      self.registration.showNotification(notificationTitle, notificationOptions);
    });
  }
} catch (err) {
  console.warn('[firebase-messaging-sw.js] Messaging in service worker error:', err);
}

// Handle notification click to navigate to target URL or focus tab
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.link || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

