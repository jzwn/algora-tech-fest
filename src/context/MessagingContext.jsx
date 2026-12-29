import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { requestFCMToken, onForegroundMessage, logAnalyticsEvent } from '../firebase';

const FCM_PUSH_HISTORY_KEY = 'algora_fcm_push_history';

function getStoredPushHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FCM_PUSH_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredPushHistory(items) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FCM_PUSH_HISTORY_KEY, JSON.stringify(items.slice(0, 15)));
  } catch (err) {
    console.warn('[MessagingContext] Could not save push notifications to localStorage:', err);
  }
}

const MessagingContext = createContext(null);

export function MessagingProvider({ children }) {
  const [fcmToken, setFcmToken] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState(() => 
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [foregroundNotification, setForegroundNotification] = useState(null);
  const [pushNotifications, setPushNotifications] = useState(getStoredPushHistory);
  const isRequesting = useRef(false);

  const requestPermission = useCallback(async () => {
    if (isRequesting.current) return fcmToken;
    isRequesting.current = true;
    try {
      const token = await requestFCMToken();
      if (token) {
        setFcmToken(token);
        setPermissionStatus('granted');
        logAnalyticsEvent('fcm_permission_granted');
      } else {
        setPermissionStatus(
          typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
        );
        logAnalyticsEvent('fcm_permission_denied');
      }
      return token;
    } finally {
      isRequesting.current = false;
    }
  }, [fcmToken]);

  const clearNotification = useCallback(() => {
    setForegroundNotification(null);
  }, []);

  const dismissPushNotification = useCallback((id) => {
    setPushNotifications((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveStoredPushHistory(updated);
      return updated;
    });
  }, []);

  const clearAllPushNotifications = useCallback(() => {
    setPushNotifications([]);
    saveStoredPushHistory([]);
  }, []);

  useEffect(() => {
    const unsubscribe = onForegroundMessage((payload) => {
      setForegroundNotification(payload);

      const pushItem = {
        id: payload.messageId || payload.data?.id || `push_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: payload.notification?.title || payload.data?.title || 'Push Announcement',
        body: payload.notification?.body || payload.data?.body || '',
        btnLink: payload.data?.link || payload.data?.url || payload.data?.btnLink || payload.fcmOptions?.link || payload.data?.click_action || '',
        btnText: payload.data?.btnText || (payload.data?.link || payload.data?.url || payload.fcmOptions?.link || payload.data?.click_action ? 'View Link' : ''),
        icon: payload.data?.icon || '🔔',
        time: payload.data?.time || 'Push Alert',
        receivedAt: Date.now(),
        isPush: true,
        unread: true,
      };

      setPushNotifications((prev) => {
        const updated = [pushItem, ...prev.filter((item) => item.id !== pushItem.id)].slice(0, 15);
        saveStoredPushHistory(updated);
        return updated;
      });

      logAnalyticsEvent('push_notification_received_foreground', {
        title: payload.notification?.title || ''
      });
    });

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        requestPermission();
      } else if (Notification.permission === 'default') {
        const timer = setTimeout(() => {
          requestPermission();
        }, 1500);
        return () => {
          clearTimeout(timer);
          if (unsubscribe && typeof unsubscribe === 'function') unsubscribe();
        };
      }
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') unsubscribe();
    };
  }, [requestPermission]);

  const value = {
    fcmToken,
    permissionStatus,
    foregroundNotification,
    pushNotifications,
    requestPermission,
    clearNotification,
    dismissPushNotification,
    clearAllPushNotifications
  };

  return (
    <MessagingContext.Provider value={value}>
      {children}
    </MessagingContext.Provider>
  );
}

export function useMessaging() {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within a MessagingProvider');
  }
  return context;
}

