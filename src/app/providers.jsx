"use client";



import React, { createContext, useContext, useState, useEffect } from 'react';

import { initializeApp } from "firebase/app";

import { getAuth, onAuthStateChanged } from "firebase/auth";

import { getFirestore } from "firebase/firestore";

import { getAnalytics } from "firebase/analytics";



// Firebase configuration using your provided credentials

const firebaseConfig = {

  apiKey: "AIzaSyB5gkwnq9P_fpjpJtO-f9E4-lp9dbiSo5g",

  authDomain: "gemju-861f4.firebaseapp.com",

  projectId: "gemju-861f4",

  storageBucket: "gemju-861f4.firebasestorage.app",

  messagingSenderId: "103755669428",

  appId: "1:103755669428:web:d67b608548c17896e45ce1",

  measurementId: "G-F0SVCLSFWE"

};



// Initialize Firebase once

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);



// Context for auth and db

const AuthContext = createContext(null);

const DbContext = createContext(null);



export const useAuth = () => useContext(AuthContext);

export const useDb = () => useContext(DbContext);



export const Providers = ({ children }) => {

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);



  useEffect(() => {

    // Listen for auth state changes

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {

      setUser(currentUser);

      setLoading(false);

    });



    return () => unsubscribe();

  }, []);



  if (loading) {

    return (

      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-teal-400">

        <p className="text-xl animate-pulse">Loading...</p>

      </div>

    );

  }



  return (

    <AuthContext.Provider value={{ user, auth }}>

      <DbContext.Provider value={{ db }}>

        {children}

      </DbContext.Provider>

    </AuthContext.Provider>

  );

};