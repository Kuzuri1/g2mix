"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useDb } from '../providers';
import { User, LogOut, Package, Star, ChevronRight, Lock } from 'lucide-react';
import Link from 'next/link';
import { getAuth, sendPasswordResetEmail, signOut } from "firebase/auth";
import { doc, getDoc, collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

const __app_id = 'gemju-861f4';

export default function ProfilePage() {
    const { user, auth } = useAuth();
    const { db } = useDb();
    const router = useRouter();

    const [orders, setOrders] = useState([]);
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('All');

    // Helper to format order total
    const formatPrice = (price) => {
        if (price === undefined || price === null || isNaN(price)) return 'N/A';
        return parseFloat(price).toFixed(2);
    }
    
    // Helper to get item's fulfillment data
    const getItemFulfillment = (item) => {
        if (item.productCode) {
            return { type: 'Code', content: item.productCode };
        }
        if (item.fileContent) {
            return { type: 'Details', content: item.fileContent };
        }
        return null;
    }


    useEffect(() => {
        if (!user || !db) {
            if (!user) {
                router.push('/login');
            }
            return;
        }

        const fetchProfileData = async () => {
            const userRef = doc(db, 'artifacts', __app_id, 'users', user.uid);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                setProfileData(userSnap.data());
            }
        };
        
        fetchProfileData();

        const ordersRef = collection(db, 'artifacts', __app_id, 'orders');
        
        const q = query(
            ordersRef, 
            where('userId', '==', user.uid), 
            orderBy('createdAt', 'desc')
        );
        
        const unsubscribeOrders = onSnapshot(q, (snapshot) => {
            const orderList = snapshot.docs.map(doc => {
                const data = doc.data();
                
                const total = data.items.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 0), 0);
                
                const formattedDate = data.createdAt?.toDate()?.toLocaleString() || 'N/A';

                return {
                    ...data,
                    id: doc.id,
                    total: total,
                    date: formattedDate,
                    showCode: false,
                };
            });
            setOrders(orderList);
            setLoading(false);
        });

        return () => unsubscribeOrders();
    }, [user, db, router]);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            router.push('/login');
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    const handlePasswordChange = async () => {
        if (!user || !user.email) {
            alert("No user is logged in or email is not available.");
            return;
        }
        
        try {
            await sendPasswordResetEmail(auth, user.email);
            alert("Password reset email sent! Please check your inbox to change your password.");
        } catch (error) {
            console.error("Error sending password reset email:", error);
            alert("Failed to send password reset email. Please try again later.");
        }
    };
    
    const handleToggleCode = (orderId, itemIndex) => {
        setOrders(prevOrders => prevOrders.map(order => {
            if (order.id === orderId) {
                const updatedItems = order.items.map((item, index) => {
                    if (index === itemIndex) {
                        return { ...item, showCode: !item.showCode };
                    }
                    return item;
                });
                return { ...order, items: updatedItems };
            }
            return order;
        }));
    };

    // ✅ UPDATED: Function now redirects to the support page
    const handleRefund = (orderId) => {
        const isConfirmed = window.confirm("Are you sure you want to request a refund? You will be redirected to the support page to submit a ticket.");
        if (isConfirmed) {
            console.log(`Refund requested for order: ${orderId}`);
            router.push('/support');
        }
    };

    const filteredOrders = orders.filter(order => {
        if (activeTab === 'All') {
            return true;
        }
        return order.status === activeTab;
    });

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-xl text-white">Loading profile...</p>
            </div>
        );
    }

    const tabClasses = (tabName) => {
        return `px-6 py-2 rounded-full font-semibold transition-colors ${
            activeTab === tabName
                ? 'bg-teal-500 text-gray-900'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
        }`;
    };

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <div className="bg-gray-800 rounded-2xl p-6 shadow-xl mb-8">
                <div className="flex items-center space-x-4 mb-4">
                    <div className="bg-teal-500 rounded-full p-3">
                        <User size={32} className="text-gray-900" />
                    </div>
                    <div className="flex-grow">
                        <h1 className="text-2xl font-bold text-white">My Profile</h1>
                        <p className="text-gray-400">{profileData?.email || user?.email || "User"}</p>
                    </div>
                </div>
                
                <div className="flex flex-col md:flex-row gap-4">
                    <button onClick={handleLogout} className="w-full md:w-auto bg-transparent border border-red-500 text-red-500 font-bold py-3 px-6 rounded-full hover:bg-red-500/10 transition-colors flex items-center justify-center space-x-2">
                        <LogOut size={20} />
                        <span>Log Out</span>
                    </button>
                </div>
            </div>

            <div className="bg-gray-800 rounded-2xl p-6 shadow-xl mb-8">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center space-x-2">
                    <Lock size={24} />
                    <span>Account Information</span>
                </h2>
                
                <div className="space-y-4">
                    <div className="bg-gray-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex-grow">
                            <p className="font-semibold text-white">Email Address</p>
                            <p className="text-sm text-gray-400">{profileData?.email || user?.email || "Not available"}</p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                            <button onClick={handlePasswordChange} className="text-sm text-teal-400 font-bold hover:text-white transition-colors">
                                Change Password <ChevronRight size={16} className="inline ml-1" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="bg-gray-800 rounded-2xl p-6 shadow-xl mb-8">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center space-x-2">
                    <Package size={24} />
                    <span>My Orders</span>
                </h2>

                <div className="flex flex-wrap gap-2 mb-6">
                    {['All', 'Pending', 'Sending', 'Completed', 'Refunded'].map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)} className={tabClasses(tab)}>
                            {tab}
                        </button>
                    ))}
                </div>
                
                {filteredOrders.length === 0 ? (
                    <p className="text-gray-400">You have no {activeTab.toLowerCase()} orders.</p>
                ) : (
                    <div className="space-y-4">
                       {filteredOrders.map(order => (
                         <div 
                            key={order.id} 
                            className="bg-gray-900 rounded-xl p-4 flex flex-col gap-4"
                          >
                            {/* Top row: Order info + Total + Details */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="flex-grow">
                                    <p className="font-semibold text-white">Order ID: {order.id}</p>
                                    <p className="text-sm text-gray-400">Date: {order.date}</p>
                                </div>
                                <div className="flex-shrink-0 text-right">
                                    <p className="text-lg font-bold text-teal-400">${formatPrice(order.total)}</p>
                                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${
                                        order.status === 'Completed' ? 'bg-green-600 text-white' : 
                                        order.status === 'Pending' ? 'bg-yellow-600 text-black' : 
                                        order.status === 'Sending' ? 'bg-blue-600 text-white' : 
                                        'bg-gray-600 text-white'
                                    }`}>
                                        {order.status}
                                    </span>
                                </div>
                            </div>
                            
                            {/* Items and Fulfillment Row */}
                            {order.items.map((item, itemIndex) => {
                                const fulfillment = getItemFulfillment(item);
                                
                                return (
                                    <div key={`${order.id}-${itemIndex}`} className="flex items-center justify-between gap-4 border-t border-gray-800 pt-3">
                                        <div className="flex items-center space-x-3">
                                            <img 
                                                src={item.image || "https://placehold.co/40x40/374151/E5E7EB?text=IMG"} 
                                                alt={item.name} 
                                                className="w-10 h-10 rounded-md object-cover" 
                                            />
                                            <div className="text-sm">
                                                <p className="text-white">{item.name} (${item.value})</p>
                                                <p className="text-gray-400">Qty: {item.quantity}</p>
                                            </div>
                                        </div>
                                        
                                        {/* Fulfillment Status/Code Display */}
                                        <div className="flex-shrink-0">
                                            {order.status === 'Completed' && fulfillment ? (
                                                <div className="space-x-2">
                                                    <button 
                                                        onClick={() => handleToggleCode(order.id, itemIndex)} 
                                                        className={`text-sm font-semibold py-1 px-3 rounded-full transition-colors ${item.showCode ? 'bg-red-500 text-white' : 'bg-teal-500 text-gray-900'}`}
                                                    >
                                                        {item.showCode ? 'Hide Code' : 'View Code'}
                                                    </button>
                                                    {item.showCode && (
                                                        <p className="font-mono text-xs text-teal-400 mt-2 p-2 bg-gray-800 rounded break-all">
                                                            {fulfillment.content}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : order.status === 'Pending' || order.status === 'Sending' ? (
                                                <span className="text-sm text-yellow-500">Awaiting Fulfillment</span>
                                            ) : (
                                                <span className="text-sm text-gray-500">N/A</span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            
                            {/* Refund Action (Only show if completed and within a reasonable timeframe) */}
                            {order.status === 'Completed' && (
                                <button 
                                    onClick={() => handleRefund(order.id)} 
                                    className="w-full mt-4 bg-red-600/20 text-red-400 font-semibold py-2 px-4 rounded-lg hover:bg-red-600/30 transition-colors"
                                >
                                    Request Refund
                                </button>
                            )}

                          </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}