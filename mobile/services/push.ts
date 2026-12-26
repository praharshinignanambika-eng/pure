import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, updateDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

export async function registerPushToken(user: User): Promise<string | null> {
  if (!Device.isDevice || !db) return null;
  let permission = await Notifications.getPermissionsAsync();
  if (permission.status !== 'granted') permission = await Notifications.requestPermissionsAsync();
  if (permission.status !== 'granted') return null;
  if (Device.osName === 'Android') await Notifications.setNotificationChannelAsync('pureflow-updates', { name: 'PUREFLOW updates', importance: AndroidImportance.DEFAULT, vibrationPattern: [0, 180, 100, 180], lightColor: '#16B8C4' });
  // One-time refresh for installs upgraded from builds that did not include
  // the Firebase Google Services native resources. Keeps account/cart data.
  const tokenRefreshKey = 'pureflow-fcm-project-token-refresh-v1';
  const tokenWasRefreshed = await AsyncStorage.getItem(tokenRefreshKey);
  if (Device.osName === 'Android' && tokenWasRefreshed !== 'done') {
    await Notifications.unregisterForNotificationsAsync();
  }
  // Store the native FCM token. The Admin API sends it through Firebase Admin,
  // so delivery does not depend on an Expo push-service credential being set up.
  const token = (await Notifications.getDevicePushTokenAsync()).data;
  if (!token) return null;
  await updateDoc(doc(db, 'users', user.uid), { pushToken: token, pushTokenUpdatedAt: new Date() });
  if (Device.osName === 'Android' && tokenWasRefreshed !== 'done') {
    await AsyncStorage.setItem(tokenRefreshKey, 'done');
  }
  return token;
}

