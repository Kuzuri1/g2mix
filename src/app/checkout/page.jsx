"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CreditCard, ShoppingCart, Lock, AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import { useAuth, useDb } from '../providers';
import { doc, onSnapshot, setDoc, deleteDoc, collection, serverTimestamp, query, where, getDocs, limit, updateDoc as firestoreUpdateDoc } from 'firebase/firestore'; 
import { useRouter } from 'next/navigation';

// Define the correct App ID and Cart Document ID
const __app_id = 'gemju-861f4';
const CART_DOC_ID = 'current';

// Helper to format prices (No change)
const formatPrice = (price) => {
    if (price === undefined || price === null || isNaN(price)) return '---';
    const numericPrice = parseFloat(price);
    const formattedString = numericPrice.toFixed(2);
    return `$${formattedString}`;
}

// ... MockPaymentModal (No Change) ...
const MockPaymentModal = ({ total, onSubmit, onClose, isLoading }) => (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 rounded-xl p-8 w-full max-w-sm shadow-2xl border border-teal-500/50">
            <h3 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                <CreditCard size={24} className="text-teal-400" />
                <span>Confirm Mock Payment</span>
            </h3>
            <p className="text-gray-300 mb-6">
                You are about to place an order for <span className="font-bold text-teal-400">{formatPrice(total)}</span> using the simulated payment method.
            </p>
            <div className="space-y-3">
                <button
                    onClick={onSubmit}
                    disabled={isLoading}
                    className="w-full bg-teal-500 text-gray-900 font-bold py-3 rounded-full hover:bg-teal-600 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                    {isLoading ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle size={20} />}
                    <span>{isLoading ? 'Processing...' : `Confirm & Pay ${formatPrice(total)}`}</span>
                </button>
                <button
                    onClick={onClose}
                    disabled={isLoading}
                    className="w-full bg-gray-700 text-gray-300 font-semibold py-3 rounded-full hover:bg-gray-600 transition-colors disabled:opacity-50"
                >
                    Cancel
                </button>
            </div>
        </div>
    </div>
);

// -------------------------------------------------------------
// CheckoutPage Component
// -------------------------------------------------------------
export default function CheckoutPage() {
    const { user } = useAuth();
    const { db } = useDb();
    const router = useRouter();

    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState({ message: null, type: null });
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false); 
    const [orderPlacedSuccessfully, setOrderPlacedSuccessfully] = useState(false); 
    const [isRedirecting, setIsRedirecting] = useState(false); 
    
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        country: '',
    });

    const countries = [
        { code: 'US', name: 'United States' },
        { code: 'CA', name: 'Canada' },
        { code: 'GB', name: 'United Kingdom' },
        { code: 'AU', name: 'Australia' },
        { code: 'DE', name: 'Germany' },
        { code: 'FR', name: 'France' },
        { code: 'JP', name: 'Japan' },
    ];
    
    // --- AUTOMATED FULFILLMENT CORE LOGIC ---
    const attemptAutomatedFulfillment = async (items, orderId) => {
        const codesRef = collection(db, 'artifacts', __app_id, 'codes');
        let fulfillmentStatus = 'Completed';
        let fulfilledItems = [];
        let itemsToMarkUsed = [];

        for (const item of items) {
            // If the item is already fulfilled (e.g., manually added code), skip it.
            if (item.productCode || item.fileContent) {
                fulfilledItems.push(item);
                continue;
            }

            // Attempt to pull a single code from inventory for this item type
            const codeQuery = query(
                codesRef,
                where('productId', '==', item.productId),
                where('denominationValue', '==', parseFloat(item.value)),
                // Assuming item.tag holds the region/currency code from the product page selection
                where('denominationRegion', '==', item.tag || 'Global'), 
                where('status', '==', 'available'),
                limit(1)
            );

            const codeSnapshot = await getDocs(codeQuery);

            if (!codeSnapshot.empty) {
                const codeDoc = codeSnapshot.docs[0];
                const codeData = codeDoc.data();

                // Assign the code to the item and mark the item for inventory update
                fulfilledItems.push({
                    ...item,
                    productCode: codeData.code,
                });
                itemsToMarkUsed.push(codeDoc.ref);
            } else {
                // If stock is missing, the order cannot be completed automatically
                fulfillmentStatus = 'Pending';
                fulfilledItems.push(item); // Keep the unfulfilled item in the list
            }
        }
        
        // Mark all retrieved codes as 'used' in one batch operation
        if (itemsToMarkUsed.length > 0) {
             const batch = [];
             itemsToMarkUsed.forEach(codeRef => {
                 batch.push(firestoreUpdateDoc(codeRef, {
                     status: 'used',
                     usedInOrderId: orderId,
                     usedAt: serverTimestamp(),
                 }));
             });
             await Promise.all(batch);
        }

        return {
            status: fulfillmentStatus,
            items: fulfilledItems,
        };
    };
    // --- END AUTOMATED FULFILLMENT CORE LOGIC ---

    // Fetch Cart Items (No change)
    useEffect(() => {
        if (!user || !db) {
            setLoading(false);
            return;
        }

        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', CART_DOC_ID);

        const unsubscribe = onSnapshot(cartRef, (docSnap) => {
            if (docSnap.exists()) {
                const fetchedItems = docSnap.data().items || [];
                setCartItems(fetchedItems);
                
                if (user.email && !formData.email) {
                    setFormData(prev => ({ ...prev, email: user.email }));
                }

            } else {
                setCartItems([]);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error fetching cart items:", error);
            setStatus({ message: "Failed to load cart. Please try again.", type: 'error' });
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, db]);
    
    // Redirection logic (No change)
    useEffect(() => {
        if (loading || isRedirecting) return; 

        if (!user) {
            setIsRedirecting(true);
            router.push('/login');
        } 
        else if (cartItems.length === 0 && !orderPlacedSuccessfully) { 
            setIsRedirecting(true);
            const timer = setTimeout(() => {
                router.push('/cart');
            }, 50); 
            return () => clearTimeout(timer);
        }
    }, [user, cartItems.length, loading, router, orderPlacedSuccessfully, isRedirecting]);


    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // CORE CHECKOUT LOGIC IMPLEMENTATION (UPDATED)
    const handlePlaceOrder = async () => {
        if (!user || cartItems.length === 0) return;

        setIsSubmitting(true);
        setStatus({ message: 'Processing payment...', type: 'info' });
        
        const totalAmount = subtotal;
        const orderDocRef = doc(collection(db, 'artifacts', __app_id, 'orders'));
        const orderId = orderDocRef.id;

        try {
            // 1. Attempt Automated Fulfillment (Assign codes and update order status/items)
            const fulfillmentResult = await attemptAutomatedFulfillment(cartItems, orderId);

            // 2. Create the final Order Document
            const newOrder = {
                userId: user.uid,
                status: fulfillmentResult.status, // 'Completed' or 'Pending'
                amount: totalAmount,
                items: fulfillmentResult.items, // Use items with attached codes
                checkoutInfo: formData, 
                paymentMethod: 'Credit/Debit Card (MOCK)',
                createdAt: serverTimestamp(),
                fulfilledAt: fulfillmentResult.status === 'Completed' ? serverTimestamp() : null,
            };

            await setDoc(orderDocRef, newOrder);

            // 3. Clear the user's cart 
            const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', CART_DOC_ID);
            await deleteDoc(cartRef);
            
            setOrderPlacedSuccessfully(true);
            setIsRedirecting(true);

            // 4. Redirect to confirmation page
            setStatus({ message: 'Payment successful! Redirecting to confirmation...', type: 'success' });
            
            setTimeout(() => {
                router.push(`/order-confirmation/${orderId}`); 
            }, 500); 

        } catch (error) {
            console.error("Checkout failed:", error);
            setStatus({ message: `Payment failed. Error: ${error.message}`, type: 'error' });
            setIsSubmitting(false);
            setShowPaymentModal(false);
            setIsRedirecting(false); 
        }
    };
    
    // Function to validate form fields and open the modal (No change)
    const handleInitialSubmit = (e) => {
        e.preventDefault();
        
        const { firstName, lastName, email, phoneNumber, country } = formData;
        if (!firstName || !lastName || !email || !phoneNumber || !country) {
            setStatus({ message: 'Please fill out all contact information fields.', type: 'error' });
            return;
        }
        
        setShowPaymentModal(true);
        setStatus(false);
    }

    const subtotal = cartItems.reduce((acc, item) => acc + (parseFloat(item.price) || 0) * (item.quantity || 0), 0);
    const totalDisplay = formatPrice(subtotal);

    if (loading || isRedirecting) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p className="text-xl text-white">{isRedirecting ? 'Redirecting...' : 'Loading checkout...'}</p>
            </div>
        );
    }
    
    // Render nothing if not ready or already handled by useEffect
    if (!user || cartItems.length === 0) {
        return null;
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-6xl">
            {showPaymentModal && (
                <MockPaymentModal 
                    total={subtotal} 
                    onSubmit={handlePlaceOrder} 
                    onClose={() => setShowPaymentModal(false)}
                    isLoading={isSubmitting}
                />
            )}
            
            <h1 className="text-3xl font-bold text-white mb-6">Checkout</h1>
            
            {/* Status Message Display */}
            {status.message && (
                <div className className={`p-4 mb-6 rounded-lg text-white flex items-center space-x-3 ${
                    status.type === 'error' ? 'bg-red-600' : status.type === 'success' ? 'bg-green-600' : 'bg-blue-600'
                }`}>
                    <AlertCircle size={20} />
                    <p>{status.message}</p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                    <form onSubmit={handleInitialSubmit} className="bg-gray-800 p-6 rounded-2xl shadow-xl">
                        <h2 className="text-xl font-bold text-white mb-6">1. Contact Information</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            {/* Input Fields */}
                            <div>
                                <label htmlFor="firstName" className="block text-sm font-medium text-gray-400 mb-1">First Name</label>
                                <input
                                    type="text" id="firstName" name="firstName" value={formData.firstName} onChange={handleChange}
                                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" required
                                />
                            </div>
                            <div>
                                <label htmlFor="lastName" className="block text-sm font-medium text-gray-400 mb-1">Last Name</label>
                                <input
                                    type="text" id="lastName" name="lastName" value={formData.lastName} onChange={handleChange}
                                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" required
                                />
                            </div>
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-400 mb-1">Email Address</label>
                                <input
                                    type="email" id="email" name="email" value={formData.email} onChange={handleChange}
                                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" required
                                />
                            </div>
                            <div>
                                <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-400 mb-1">Phone Number (Whatsapp)</label>
                                <input
                                    type="tel" id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange}
                                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500" required
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="country" className="block text-sm font-medium text-gray-400 mb-1">Country</label>
                                <select
                                    id="country" name="country" value={formData.country} onChange={handleChange}
                                    className="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500 appearance-none" required
                                >
                                    <option value="">Select a country</option>
                                    {countries.map(country => (
                                        <option key={country.code} value={country.code}>{country.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <h2 className="text-xl font-bold text-white mb-6">2. Payment Method</h2>
                        <div className="bg-gray-900 rounded-xl p-4 flex items-center justify-between border border-teal-500">
                            <span className="font-semibold text-white">Mock Payment Gateway (Test Only)</span>
                            <CreditCard size={24} className="text-teal-400" />
                        </div>
                        <div className="mt-4">
                            <p className="text-gray-400 text-sm">This is a mock payment step. Your order will be created and marked as 'Pending' upon clicking Pay.</p>
                        </div>
                        
                        {/* Summary button is now INSIDE the form, which submits to handleInitialSubmit */}
                        <button type="submit" className="w-full block text-center bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 rounded-full shadow-lg mt-6">
                            <div className="flex items-center justify-center space-x-2">
                                <Lock size={20} />
                                <span>Proceed to Payment Simulation</span>
                            </div>
                        </button>
                    </form>
                </div>

                {/* Order Summary */}
                <div className="md:col-span-1">
                    <div className="bg-gray-800 p-6 rounded-2xl shadow-xl space-y-4">
                        <h2 className="text-xl font-bold text-white">Order Summary</h2>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                            {cartItems.map(item => (
                                <div key={`${item.id}-${item.value}`} className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <img src={item.image || "https://placehold.co/40x40/374151/E5E7EB?text=IMG"} alt={item.name} className="w-10 h-10 rounded-md" />
                                        <span className="text-sm text-white">{item.name} (${item.value}) x {item.quantity}</span>
                                    </div>
                                    <span className="text-sm text-gray-300">{formatPrice(item.price * item.quantity)}</span>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-between text-gray-300">
                            <span>Subtotal</span>
                            <span>{totalDisplay}</span>
                        </div>
                        <div className="flex justify-between text-gray-300">
                            <span>Shipping</span>
                            <span>Free</span>
                        </div>
                        <div className="border-t border-gray-700 pt-4 flex justify-between font-bold text-white text-lg">
                            <span>Total</span>
                            <span>{totalDisplay}</span>
                        </div>
                        
                        {/* Final Pay Button in summary should visually reflect the action taken by the form submission */}
                        <button type="button" onClick={handleInitialSubmit} className="w-full block text-center bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 rounded-full shadow-lg">
                            <div className="flex items-center justify-center space-x-2">
                                <Lock size={20} />
                                <span>Pay {totalDisplay}</span>
                            </div>
                        </button>
                        
                        <p className="text-xs text-gray-400 text-center mt-2">By clicking "Proceed to Payment Simulation", you agree to our <a href="/terms" className="underline hover:text-white">Terms of Service</a>.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}