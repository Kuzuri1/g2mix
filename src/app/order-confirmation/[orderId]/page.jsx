"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Clock, Package, AlertCircle, Lock, X } from 'lucide-react';
import { useAuth, useDb } from '../../providers';
import { doc, getDoc } from 'firebase/firestore';

const __app_id = 'gemju-861f4';

// Helper to format prices
const formatPrice = (price) => {
    if (price === undefined || price === null || isNaN(price)) return 'N/A';
    return parseFloat(price).toFixed(2);
}

export default function OrderConfirmationPage() {
    const { orderId } = useParams();
    const { user } = useAuth();
    const { db } = useDb();
    const router = useRouter();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // States for secure fulfillment viewing
    const [agreedRegion, setAgreedRegion] = useState(false);
    const [agreedNoRefund, setAgredNoRefund] = useState(false); // Renamed: agreedNoRefund -> agreedNoRefund
    const [showCode, setShowCode] = useState(false);

    useEffect(() => {
        if (!user) {
            router.push('/login');
            return;
        }

        if (!db || !orderId) {
            setLoading(false);
            return;
        }

        const fetchOrder = async () => {
            try {
                const orderRef = doc(db, 'artifacts', __app_id, 'orders', orderId);
                const orderSnap = await getDoc(orderRef);

                if (orderSnap.exists()) {
                    setOrder({ id: orderSnap.id, ...orderSnap.data() });
                }
            } catch (error) {
                console.error("Error fetching order confirmation:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [user, db, orderId, router]);

    const isCompleted = order?.status === 'Completed';
    const hasDigitalKey = order?.items?.some(item => item.productCode || item.fileContent);

    // Dynamic checks based on state
    const canViewCode = isCompleted && hasDigitalKey && agreedRegion && agreedNoRefund;
    const isRefundDisabled = showCode; // Disable refund button if code is visible

    const handleViewCode = () => {
        if (canViewCode) {
            setShowCode(true);
        }
    };
    
    // ✅ UPDATED REFUND LOGIC
    const handleRefund = () => {
        if (isRefundDisabled) return;

        const isConfirmed = window.confirm("Are you sure you want to request a refund? You must contact support to proceed, and this action confirms you have NOT viewed the key.");
        
        if (isConfirmed) {
            // Redirect to the dedicated support/tickets page
            router.push('/support'); 
        }
    };

    const getItemFulfillment = (item) => {
        if (item.productCode) {
            return { type: 'Key', content: item.productCode, isCode: true };
        }
        if (item.fileContent) {
            return { type: 'Account Details', content: item.fileContent, isCode: false };
        }
        return null;
    }


    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-xl text-white">Verifying order...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center bg-gray-900 text-white">
                <AlertCircle size={64} className="text-red-500 mb-6" />
                <h1 className="text-3xl font-bold mb-3">Order Not Found</h1>
                <p className="text-gray-400 mb-8">Could not retrieve details for Order ID: {orderId}</p>
                <Link href="/profile" className="bg-teal-500 hover:bg-teal-600 text-gray-900 font-bold py-3 px-8 rounded-full transition-colors">
                    Go to Orders History
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-12 max-w-4xl min-h-screen">
            <div className="bg-gray-800 rounded-2xl p-8 shadow-2xl">
                
                {/* Header */}
                <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 ${isCompleted ? 'bg-green-600' : 'bg-yellow-500'}`}>
                    {isCompleted ? <CheckCircle size={40} className="text-white" /> : <Clock size={40} className="text-white" />}
                </div>
                <h1 className="text-4xl font-extrabold text-white mb-3 text-center">
                    {isCompleted ? 'Fulfillment Complete!' : 'Thank You! Processing Order.'}
                </h1>
                <p className="text-lg text-gray-300 mb-8 text-center">
                    Your order **#{order.id}** is now **{order.status}**.
                </p>

                {/* Status Card */}
                <div className="bg-gray-700 p-6 rounded-xl space-y-3 mb-8 border border-teal-500/50">
                    <div className="flex justify-between font-semibold">
                        <span className="text-gray-400 flex items-center space-x-2">
                            <Package size={18} />
                            <span>Order Status</span>
                        </span>
                        <span className={`capitalize font-bold ${isCompleted ? 'text-green-400' : 'text-yellow-400'}`}>
                            {order.status}
                        </span>
                    </div>
                    <div className="flex justify-between font-semibold">
                        <span className="text-gray-400 flex items-center space-x-2">
                            <Clock size={18} />
                            <span>Total Paid</span>
                        </span>
                        <span className="text-white font-bold">
                            {formatPrice(order.amount)} USD
                        </span>
                    </div>
                </div>

                {/* Fulfillment Section: Secure Key Access */}
                {isCompleted && hasDigitalKey && (
                    <div className="mt-8 pt-4 border-t border-gray-700 text-left">
                        <h2 className="text-xl font-bold text-white mb-4">Secure Digital Key Access</h2>
                        
                        {order.items.map((item, index) => {
                            const fulfillment = getItemFulfillment(item);
                            
                            if (!fulfillment) return null; 

                            return (
                                <div key={index} className="mb-4 p-4 rounded-xl bg-gray-700">
                                    <p className="font-semibold text-teal-400 mb-2">{item.name} ({item.tag || 'Global'})</p>

                                    {showCode ? (
                                        <div className="p-3 bg-gray-900 rounded-lg">
                                            <p className="text-sm text-gray-400">{fulfillment.type}:</p>
                                            <pre className={`font-mono text-lg break-all whitespace-pre-wrap ${fulfillment.isCode ? 'text-green-400' : 'text-yellow-400'}`}>
                                                {fulfillment.content}
                                            </pre>
                                            <p className="text-xs text-red-400 mt-2">
                                                WARNING: Key exposed. Refund is now unavailable for this order.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <p className="text-gray-400">Your key is ready. Please confirm the terms to unlock.</p>
                                            
                                            {/* CHECKBOXES */}
                                            <label className="flex items-center space-x-3 text-sm text-gray-300">
                                                <input 
                                                    type="checkbox" 
                                                    checked={agreedRegion}
                                                    onChange={(e) => setAgreedRegion(e.target.checked)}
                                                    className="w-4 h-4 text-teal-500 bg-gray-600 rounded border-gray-500 focus:ring-teal-500"
                                                />
                                                <span>I confirm the region ({item.tag || 'Global'}) is correct.</span>
                                            </label>
                                            <label className="flex items-center space-x-3 text-sm text-gray-300">
                                                <input 
                                                    type="checkbox" 
                                                    checked={agreedNoRefund}
                                                    onChange={(e) => setAgredNoRefund(e.target.checked)}
                                                    className="w-4 h-4 text-teal-500 bg-gray-600 rounded border-gray-500 focus:ring-teal-500"
                                                />
                                                <span>I agree that viewing the key voids the refund policy.</span>
                                            </label>

                                            {/* BUTTONS ROW */}
                                            <div className="flex gap-3 pt-2">
                                                {/* VIEW CODE BUTTON */}
                                                <button
                                                    onClick={handleViewCode}
                                                    disabled={!canViewCode}
                                                    className={`flex-1 py-3 rounded-full font-bold transition-colors shadow-md flex items-center justify-center space-x-2 ${
                                                        canViewCode ? 'bg-teal-500 hover:bg-teal-600 text-gray-900' : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                                    }`}
                                                >
                                                    <Lock size={20} />
                                                    <span>Show Key</span>
                                                </button>
                                                
                                                {/* REFUND BUTTON - Redirects to support */}
                                                <button
                                                    onClick={handleRefund}
                                                    disabled={isRefundDisabled}
                                                    className={`flex-1 py-3 rounded-full font-bold transition-colors shadow-md flex items-center justify-center space-x-2 ${
                                                        !isRefundDisabled ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                                    }`}
                                                >
                                                    <X size={20} />
                                                    <span>Request Refund</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
                
                {/* Pending State Message */}
                {order.status === 'Pending' && (
                    <p className="text-gray-400 mt-6 pt-4 border-t border-gray-700 text-center">
                        We are currently awaiting inventory assignment. If this status persists for more than 5 minutes, please contact support and provide your Order ID.
                    </p>
                )}
                

                {/* Call to Action */}
                <div className="space-y-4 mt-6 pt-4 border-t border-gray-700 text-center">
                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                        <Link 
                            href="/profile" 
                            className="w-full sm:w-auto inline-flex items-center justify-center bg-teal-500 text-gray-900 font-bold py-3 px-8 rounded-full hover:bg-teal-600 transition-colors shadow-lg"
                        >
                            View Orders History
                        </Link>
                        <Link 
                            href="/" 
                            className="w-full sm:w-auto inline-flex items-center justify-center border border-gray-600 text-gray-300 font-bold py-3 px-8 rounded-full hover:border-white transition-colors ml-4"
                        >
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}