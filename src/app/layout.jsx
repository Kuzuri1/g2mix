"use client";

import './globals.css';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, User, LayoutDashboard, Search } from 'lucide-react';
import { Providers, useAuth, useDb } from './providers';
import { signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

// Centralized app ID to avoid duplication
const __app_id = 'gemju-861f4';

// Secure Helper hook to check admin status in real-time
const useIsAdmin = (user) => {
    const { db } = useDb();
    const [isAdmin, setIsAdmin] = useState(null); // null indicates loading state

    useEffect(() => {
        if (!db || !user) {
            setIsAdmin(false);
            return;
        }

        const userRef = doc(db, 'artifacts', __app_id, 'users', user.uid);

        const unsubscribe = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists() && docSnap.data().role === 'admin') {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        }, (error) => {
            console.error("Error listening to user doc:", error);
            setIsAdmin(false);
        });

        return () => unsubscribe();
    }, [db, user]);

    return isAdmin;
};

const navItems = [
    { href: '/', label: 'Home' },
    { href: '/gift-cards', label: 'Gift Cards' },
    { href: '/games', label: 'Games' },
    { href: '/support', label: 'Support' },
];

const Header = () => {
    const { user, auth } = useAuth();
    const isAdmin = useIsAdmin(user);
    const [searchTerm, setSearchTerm] = useState('');

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    const handleSearchSubmit = (e) => {
        if (e.key === 'Enter' && searchTerm.trim()) {
            window.location.href = `/search?q=${encodeURIComponent(searchTerm)}`;
        }
    };

    return (
        <header className="bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 shadow-md sticky top-0 z-50">
            <nav className="container mx-auto px-6 py-3 flex items-center justify-center gap-8">
                
                {/* Logo */}
                <Link href="/" className="flex items-center space-x-2">
                    <img
                        src="/logo.png"
                        alt="GemJu Logo"
                        className="h-9 w-9 rounded-full object-cover"
                    />
                    <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 to-cyan-500 bg-clip-text text-transparent">
                        GemJu
                    </span>
                </Link>

                {/* Nav Items */}
                <div className="hidden md:flex items-center gap-6">
                    {navItems.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="relative text-gray-300 hover:text-white transition group"
                        >
                            {item.label}
                            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-teal-400 transition-all group-hover:w-full"></span>
                        </Link>
                    ))}
                </div>

                {/* Search */}
                <div className="relative flex items-center">
                    <Search className="absolute left-3 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="pl-10 pr-4 h-11 w-64 rounded-full bg-gray-800 text-gray-200 
                            placeholder-gray-400 focus:outline-none focus:ring-2 
                            focus:ring-blue-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleSearchSubmit}
                    />
                </div>

                {/* Cart */}
                <Link
                    href="/cart"
                    className="relative p-2 rounded-full hover:bg-gray-800/70 transition"
                >
                    <ShoppingCart size={22} className="text-white" />
                    <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
                </Link>

                {/* Auth Buttons */}
                <div className="flex items-center gap-2">
                    {user ? (
                        <>
                            {/* Only render admin button when isAdmin is explicitly true */}
                            {isAdmin === true && (
                                <Link
                                    href="/admin"
                                    className="p-2 rounded-full hover:bg-gray-800/70 transition"
                                >
                                    <LayoutDashboard size={22} className="text-teal-400" />
                                </Link>
                            )}
                            <Link
                                href="/profile"
                                className="p-2 rounded-full hover:bg-gray-800/70 transition"
                            >
                                <User size={22} className="text-white" />
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="border border-gray-500 text-white font-semibold py-1.5 px-4 rounded-lg hover:bg-gray-800 transition"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="border border-gray-500 text-white font-semibold py-1.5 px-4 rounded-lg hover:bg-gray-800 transition"
                            >
                                Login
                            </Link>
                            <Link
                                href="/signup"
                                className="border border-gray-500 text-white font-semibold py-1.5 px-4 rounded-lg hover:bg-gray-800 transition"
                            >
                                Sign up
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
};

const Footer = () => (
    <footer className="bg-gradient-to-b from-gray-950 to-gray-900 text-gray-400 py-12 mt-12">
        <div className="container mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
                {/* About */}
                <div>
                    <h3 className="text-white text-xl font-bold mb-4">GemJu</h3>
                    <p className="text-sm leading-relaxed">
                        Your one-stop shop for all things gaming and digital goods.
                        Instant delivery, secure payments, and 24/7 support.
                    </p>
                </div>

                {/* Quick Links */}
                <div>
                    <h4 className="text-white font-semibold mb-4">Quick Links</h4>
                    <ul className="space-y-2 text-sm">
                        <li><Link href="/" className="hover:text-white transition">Home</Link></li>
                        <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
                        <li><Link href="/support" className="hover:text-white transition">Support</Link></li>
                    </ul>
                </div>

                {/* Categories */}
                <div>
                    <h4 className="text-white font-semibold mb-4">Categories</h4>
                    <ul className="space-y-2 text-sm">
                        <li><Link href="/gift-cards" className="hover:text-white transition">Gift Cards</Link></li>
                        <li><Link href="/games" className="hover:text-white transition">Games</Link></li>
                        <li><Link href="/top-ups" className="hover:text-white transition">Top-ups</Link></li>
                    </ul>
                </div>

                {/* Legal */}
                <div>
                    <h4 className="text-white font-semibold mb-4">Legal</h4>
                    <ul className="space-y-2 text-sm">
                        <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
                        <li><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></li>
                        <li><Link href="/refunds" className="hover:text-white transition">Refund Policy</Link></li>
                    </ul>
                </div>
            </div>

            <div className="border-t border-gray-800 mt-10 pt-6 text-center text-sm text-gray-500">
                <p>&copy; 2024 GemJu. All Rights Reserved.</p>
            </div>
        </div>
    </footer>
);

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <title>GemJu - Your Digital Gaming Store</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
                <style>
                    {`
                        body {
                            font-family: 'Inter', sans-serif;
                            background-color: #111827;
                            color: #e5e7eb;
                        }
                    `}
                </style>
            </head>
            <body className="bg-gray-950 text-gray-100">
                <Providers>
                    <Header />
                    {children}
                    <Footer />
                </Providers>
            </body>
        </html>
    );
}