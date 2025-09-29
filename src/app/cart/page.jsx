"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, Minus, Plus, Trash2 } from 'lucide-react';
import { useAuth, useDb } from '../providers';
import { doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';

// Define the correct App ID and Cart Document ID
const __app_id = 'gemju-861f4';
const CART_DOC_ID = 'current'; // Must match the document ID used in ProductPage.js

export default function CartPage() {
    const { user } = useAuth();
    const { db } = useDb();
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);

    // Placeholder image URL
    const placeholderImage = "https://placehold.co/64x64/374151/E5E7EB?text=IMG";

    // Helper to format prices
    const formatPrice = (price) => {
        if (price === undefined || price === null || isNaN(price)) return '---';
        const numericPrice = parseFloat(price);
        return numericPrice.toFixed(2);
    }

    useEffect(() => {
        if (!db || !user) {
            setCartItems([]);
            setLoading(false);
            return;
        }

        // Use the correct document path: 'cart/current'
        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', CART_DOC_ID);

        const unsubscribe = onSnapshot(
            cartRef,
            (docSnap) => {
                if (docSnap.exists()) {
                    setCartItems(docSnap.data().items || []); 
                } else {
                    setCartItems([]);
                }
                setLoading(false);
            },
            (error) => {
                console.error("Error fetching cart items:", error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user, db]);

    const handleUpdateQuantity = async (itemToUpdate, newQuantity) => {
        if (!user || !db) return;
        
        if (newQuantity <= 0) {
            handleRemoveItem(itemToUpdate);
            return;
        }

        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', CART_DOC_ID);

        // Map over cartItems, checking both ID and value for the correct unique item
        const updatedItems = cartItems.map(item =>
            (item.id === itemToUpdate.id && item.value === itemToUpdate.value) 
                ? { ...item, quantity: newQuantity } 
                : item
        );

        await setDoc(cartRef, { items: updatedItems });
    };

    const handleRemoveItem = async (itemToRemove) => {
        if (!user || !db) return;

        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', CART_DOC_ID);

        // Filter the item out based on both ID and value
        const updatedItems = cartItems.filter(item => 
            !(item.id === itemToRemove.id && item.value === itemToRemove.value)
        );

        if (updatedItems.length === 0) {
            await deleteDoc(cartRef);
        } else {
            await setDoc(cartRef, { items: updatedItems });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-xl text-white">Loading cart...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen text-center text-gray-300">
                <ShoppingCart size={64} className="mb-6 text-teal-500" />
                <h2 className="text-2xl font-bold mb-4">Please sign in to view your cart</h2>
                <p className="mb-6">Sign in to add items and continue shopping.</p>
                <Link
                    href="/login"
                    className="bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 px-8 rounded-full shadow-lg"
                >
                    Sign In
                </Link>
            </div>
        );
    }

    const subtotal = cartItems.reduce((acc, item) => acc + (parseFloat(item.price) || 0) * (item.quantity || 0), 0);

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-3xl font-bold text-white mb-6">Shopping Cart</h1>

            {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-20">
                    <img
                        src="https://i.postimg.cc/DwWG47Lx/original-d04941b135920d244cb19b3d18808f86-removebg-preview.png"
                        alt="Empty Cart"
                        className="mb-6 w-64 h-64"
                    />
                    <h2 className="text-xl font-semibold mb-2">Your cart is empty.</h2>
                    <p className="text-gray-400 mb-6">Looks like you haven't added anything to your cart yet.</p>
                    <Link
                        href="/"
                        className="bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 px-8 rounded-full shadow-lg transform hover:scale-105"
                    >
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-2">
                        <div className="space-y-4">
                            {cartItems.map(item => (
                                <div key={`${item.id}-${item.value}`} className="flex items-center space-x-4 bg-gray-800 p-4 rounded-xl shadow">
                                    {/* ✅ FIX: Added fallback src to prevent empty string error */}
                                    <img 
                                        src={item.image || placeholderImage} 
                                        alt={item.name} 
                                        className="w-16 h-16 rounded-lg object-cover" 
                                    />
                                    <div className="flex-grow">
                                        <p className="font-semibold text-white">{item.name} - ${item.value}</p> 
                                        <p className="text-sm text-gray-400">USD {formatPrice(item.price)}</p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <button
                                            onClick={() => handleUpdateQuantity(item, item.quantity - 1)}
                                            className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                                        >
                                            <Minus size={20} className="text-gray-400" />
                                        </button>
                                        <span className="w-8 text-center text-white">{item.quantity}</span>
                                        <button
                                            onClick={() => handleUpdateQuantity(item, item.quantity + 1)}
                                            className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                                        >
                                            <Plus size={20} className="text-gray-400" />
                                        </button>
                                    </div>
                                    <button
                                        onClick={() => handleRemoveItem(item)}
                                        className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                                    >
                                        <Trash2 size={20} className="text-red-500" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="md:col-span-1">
                        <div className="bg-gray-800 p-6 rounded-2xl shadow-xl space-y-4">
                            <h2 className="text-xl font-bold text-white">Order Summary</h2>
                            <div className="flex justify-between text-gray-300">
                                <span>Subtotal</span>
                                <span>USD {formatPrice(subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-gray-300">
                                <span>Shipping</span>
                                <span>Free</span>
                            </div>
                            <div className="border-t border-gray-700 pt-4 flex justify-between font-bold text-white text-lg">
                                <span>Total</span>
                                <span>USD {formatPrice(subtotal)}</span>
                            </div>
                            <Link
                                href="/checkout"
                                className="w-full block text-center bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 rounded-full shadow-lg mt-4"
                            >
                                Proceed to Checkout
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}