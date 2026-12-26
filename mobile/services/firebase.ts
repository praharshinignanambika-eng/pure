import { getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { getAuth, initializeAuth, type Persistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Firebase's React Native runtime exports this helper, but the umbrella package's
// general TypeScript declarations omit the platform-specific symbol.
const getReactNativePersistence=(firebaseAuth as typeof firebaseAuth&{
  getReactNativePersistence:(storage:typeof AsyncStorage)=>Persistence;
}).getReactNativePersistence;

const config={apiKey:process.env.EXPO_PUBLIC_FIREBASE_API_KEY,authDomain:process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,projectId:process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,appId:process.env.EXPO_PUBLIC_FIREBASE_APP_ID};
export const firebaseReady=Boolean(config.apiKey&&config.authDomain&&config.projectId&&config.appId);
const app=firebaseReady?(getApps().length?getApp():initializeApp(config)):null;
function createAuth(){
  if(!app)return null;
  if(Platform.OS==='web')return getAuth(app);
  try{return initializeAuth(app,{persistence:getReactNativePersistence(AsyncStorage)});}
  catch(error){
    if(typeof error==='object'&&error!==null&&'code'in error&&(error as{code?:unknown}).code==='auth/already-initialized')return getAuth(app);
    throw error;
  }
}
export const auth=createAuth();
export const db=app?getFirestore(app):null;
