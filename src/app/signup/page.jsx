"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { useAuth, useDb } from "../providers";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { Gift } from "lucide-react";

// ✅ Corrected: Use the actual project ID to match your Firebase configuration and security rules.
const __app_id = 'gemju-861f4';

export default function SignUpPage() {
  const { user, auth } = useAuth();
  const { db } = useDb();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.push("/");
  }, [user, router]);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const newUser = userCredential.user;

      // This path is now correct and matches your Firestore security rules.
      const userDocRef = doc(db, "artifacts", __app_id, "users", newUser.uid);
      await setDoc(userDocRef, {
        email: newUser.email,
        role: "user", // Default role
        createdAt: serverTimestamp(), // Firestore server time
      });

      router.push("/");
    } catch (err) {
      setError(err.message);
      console.error("Sign up error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-6 bg-gray-800 rounded-2xl shadow-xl">
        <div className="flex flex-col items-center">
          <Gift size={48} className="text-teal-400 mb-2" />
          <h2 className="text-3xl font-bold text-white">Create an account</h2>
          <p className="text-gray-400 mt-2">
            Join us to explore amazing digital goods!
          </p>
        </div>
        <form onSubmit={handleSignUp} className="space-y-4">
          <div>
            <label className="sr-only">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
              placeholder="Email address"
            />
          </div>
          <div>
            <label className="sr-only">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
              placeholder="Password"
            />
          </div>
          {error && (
            <p className="text-red-400 text-center text-sm">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-500 text-gray-900 font-bold py-3 rounded-xl hover:bg-teal-600 transition-colors shadow-lg disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>
        <p className="text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-teal-400 hover:text-white transition-colors"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}