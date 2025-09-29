"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useAuth, useDb } from "../providers";
import { doc, getDoc } from "firebase/firestore";

// Centralized app ID for correct Firestore pathing
const __app_id = 'gemju-861f4'; 

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, auth } = useAuth();
  const { db } = useDb();
  const router = useRouter();

  // Redirect users already logged in away from the login page.
  useEffect(() => {
    if (user) {
        // Simple redirect away from login page if already logged in.
        // The destination will be determined by the AdminPage/Layout's checks.
        router.push('/');
    }
  }, [user, router]);
  
  // --- REMOVED THE PREVIOUS useEffect THAT CAUSED THE RACE CONDITION ---

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const loggedInUser = userCredential.user;

      // CRITICAL FIX: Perform role check synchronously AFTER successful login
      const userDocRef = doc(db, "artifacts", __app_id, "users", loggedInUser.uid);
      const snap = await getDoc(userDocRef);

      let redirectPath = '/';
      if (snap.exists() && snap.data().role === 'admin') {
        redirectPath = '/admin';
      }
      
      // Navigate directly to the final destination determined by the role
      router.push(redirectPath);
      // Do NOT set setLoading(false) here, as the page is about to redirect.

    } catch (err) {
      setError(err.message);
      console.error("Login error:", err);
      setLoading(false); // Only stop loading if the login fails
    } 
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <div className="w-full max-w-md bg-gray-800 p-8 rounded-2xl shadow-xl">
        <h1 className="text-3xl font-bold text-center text-teal-400 mb-6">Log in to GemJu</h1>
        <p className="text-center text-gray-400 mb-8">
          Don't have an account?{" "}
          <Link href="/signup" className="text-teal-400 hover:underline">
            Sign up
          </Link>
        </p>
        <form onSubmit={handleLogin} className="space-y-6">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white focus:ring-2 focus:ring-teal-500"
            placeholder="you@example.com"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white focus:ring-2 focus:ring-teal-500"
            placeholder="••••••••"
          />
          {error && <p className="text-sm text-red-400 text-center">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-500 text-gray-900 font-bold py-3 rounded-xl hover:bg-teal-600 shadow-lg disabled:bg-gray-600"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}