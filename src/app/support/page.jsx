"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, ShoppingCart, Gamepad2, ChevronDown } from 'lucide-react';
import { useAuth, useDb } from '../providers';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage"; 
import { getApp } from "firebase/app"; // Assuming this import is needed for getStorage(app)

// Centralized app ID for correct Firestore pathing
const __app_id = 'gemju-861f4'; 

// Helper function to show login alert (keeping this in case logic is used elsewhere)
const showLoginAlert = () => {
    alert("Submission failed: You must be logged in to submit a support ticket.");
};


export default function SupportPage() {
    // 🛑 CRITICAL FIX: Destructure 'user' from useAuth() and 'db, app' from useDb()
    const { user } = useAuth(); 
    const { db, app } = useDb(); 

    const [activeFaq, setActiveFaq] = useState(null);
    const [formData, setFormData] = useState({ 
        name: '', 
        email: '', 
        subject: '', 
        message: '',
        orderNumber: '',
        supportImage: null
    });
    const [submissionStatus, setSubmissionStatus] = useState('');
    
    // Status flag derived from user state
    const isAuthenticated = !!user;

    // Pre-fill email and disable email input if user is logged in
    useEffect(() => {
        if (isAuthenticated) {
            setFormData(prev => ({ ...prev, email: user.email || '' }));
        } else {
             // Reset email if user logs out
            setFormData(prev => ({ ...prev, email: '' }));
        }
    }, [isAuthenticated, user]); 

    const faqs = [
        // ... (FAQs remain the same)
        {
          question: "My code says 'Already Redeemed.' What should I do?",
          answer: "If you are certain you have not redeemed the code, please submit a ticket immediately using the contact form above. Include your **Order ID** and the exact **error message** you received so our team can investigate the code's status.",
        },
        {
          question: "How long does it take to receive my digital gift card?",
          answer: "Most digital goods are delivered **instantly** via email after your payment is successfully processed. In some cases, it may take up to 30 minutes. If you do not receive your code, please check your spam folder or contact our support team.",
        },
        {
          question: "What is your refund policy for unused codes?",
          answer: "Refunds for **unused** digital codes are handled on a case-by-case basis within 14 days of purchase. Once a code has been viewed or redeemed, it is non-refundable. Please open a support ticket to discuss your specific case.",
        },
        {
          question: "What payment methods are supported?",
          answer: "We support major credit/debit cards (Visa, Mastercard, Amex), mobile wallets (Apple Pay, Google Pay), and various cryptocurrencies.",
        },
        {
          question: "My game account purchase has a login issue.",
          answer: "Please ensure you have followed all instructions provided with the account. If the issue persists, submit a ticket and include the **platform name**, the **exact product name**, and a detailed description of the login failure.",
        }
    ];

    const toggleFaq = (index) => {
        setActiveFaq(activeFaq === index ? null : index);
    };

    const handleFormChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e) => {
        setFormData({ ...formData, supportImage: e.target.files[0] });
    };

    const handleSubmitTicket = async (e) => {
        e.preventDefault();
        
        // 🛑 ENFORCEMENT: Block submission if user is not logged in or db is missing
        if (!isAuthenticated || !user.uid || !db) {
            // Display alert and return; button disabled state should prevent this path
            alert("Submission failed: You must be logged in to submit a support ticket.");
            return;
        }

        if (!formData.email || !formData.subject || !formData.message) {
            alert("Please fill in all required fields (Email, Subject, Message).");
            return;
        }

        setSubmissionStatus("submitting");
        let imageUrl = null;
        
        try {
            // 1. Handle Image Upload (Always saved under the user's UID)
            if (formData.supportImage) {
                const storage = getStorage(app); 
                
                const imageRef = ref(
                    storage,
                    // Path is strictly tied to the user's UID
                    `support_tickets/${user.uid}/${Date.now()}_${formData.supportImage.name}`
                );

                await uploadBytes(imageRef, formData.supportImage);
                imageUrl = await getDownloadURL(imageRef);
            }

            // 2. Save Ticket Data to Firestore (Always saved under the user's UID)
            const ticketsRef = collection(db, "artifacts", __app_id, "tickets");
            
            const payload = {
                email: formData.email,
                subject: formData.subject,
                message: formData.message,
                status: "open",
                createdAt: serverTimestamp(),
                
                // Data strictly tied to authenticated user
                userId: user.uid, 
                supportImageUrl: imageUrl || null,
                
                name: formData.name.trim() || null,
                orderNumber: formData.orderNumber.trim() || null,
            };

            await addDoc(ticketsRef, payload);

            setSubmissionStatus("success");
            // Reset form fields
            setFormData({ 
                name: '', 
                email: user.email || '', 
                subject: '', 
                message: '',
                orderNumber: '',
                supportImage: null,
            });

            setTimeout(() => setSubmissionStatus(""), 5000);
        } catch (error) {
            console.error("Error submitting ticket:", error);
            alert("Submission failed. Please check the console for details.");
            setSubmissionStatus("error");
            setTimeout(() => setSubmissionStatus(""), 5000);
        }
    };

    const getButtonText = () => {
        switch (submissionStatus) {
            case "submitting":
                return "Submitting...";
            case "success":
                return "Ticket Submitted! ✅";
            case "error":
                return "Submission Failed! ❌";
            default:
                // Show login prompt if not authenticated
                return isAuthenticated ? "Submit Ticket" : "Log in to Submit";
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans antialiased">
            <main className="container mx-auto px-4 py-8">
                <h1 className="text-4xl font-bold mb-8 text-center text-teal-400">
                    Digital Gift Card Support
                </h1>

                {/* Contact Form */}
                <div className="bg-gray-800 rounded-xl p-6 mb-8 max-w-3xl mx-auto shadow-2xl">
                    <h2 className="text-2xl font-bold mb-4">Open a New Support Ticket</h2>
                    
                    {!isAuthenticated && (
                        <div className="bg-red-900/50 border border-red-700 text-red-100 p-4 rounded-lg mb-6 text-center">
                            You must be logged in to submit a support ticket or upload files. Please <Link href="/login" className="font-bold underline hover:text-white">Log In</Link>.
                        </div>
                    )}

                    <form onSubmit={handleSubmitTicket} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleFormChange}
                                placeholder="Your Name (Optional)"
                                className="bg-gray-700 text-white placeholder-gray-400 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                                disabled={!isAuthenticated}
                            />
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleFormChange}
                                placeholder="Email Address (Required)"
                                required
                                className="bg-gray-700 text-white placeholder-gray-400 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                                disabled={!isAuthenticated}
                            />
                        </div>

                        <input
                            type="text"
                            name="orderNumber"
                            value={formData.orderNumber}
                            onChange={handleFormChange}
                            placeholder="Order Number (Optional, highly recommended for order issues)"
                            className="w-full bg-gray-700 text-white placeholder-gray-400 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                            disabled={!isAuthenticated}
                        />

                        <input
                            type="text"
                            name="subject"
                            value={formData.subject}
                            onChange={handleFormChange}
                            placeholder="Subject (e.g., Refund Request, Code Not Received)"
                            required
                            className="w-full bg-gray-700 text-white placeholder-gray-400 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                            disabled={!isAuthenticated}
                        />

                        <textarea
                            name="message"
                            value={formData.message}
                            onChange={handleFormChange}
                            placeholder="Your Message (Detailed description of your issue)"
                            rows="5"
                            required
                            className="w-full bg-gray-700 text-white placeholder-gray-400 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
                            disabled={!isAuthenticated}
                        ></textarea>

                        {/* File Upload */}
                        <div className="p-3 border-2 border-dashed border-gray-700 rounded-lg">
                            <label className="block text-sm font-medium text-gray-300 mb-1">
                                Attach Screenshot (Optional)
                            </label>
                            <input
                                type="file"
                                name="supportImage"
                                onChange={handleFileChange}
                                accept="image/*"
                                className="w-full text-sm text-gray-400
                                    file:mr-4 file:py-2 file:px-4
                                    file:rounded-full file:border-0
                                    file:text-sm file:font-semibold
                                    file:bg-teal-500 file:text-gray-900
                                    hover:file:bg-teal-600 disabled:opacity-50"
                                disabled={!isAuthenticated} 
                            />
                            {formData.supportImage && (
                                <p className="text-xs text-gray-500 mt-2">Selected: {formData.supportImage.name}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={submissionStatus === "submitting" || !isAuthenticated}
                            className={`w-full font-bold py-3 px-8 rounded-full transition-colors ${
                                submissionStatus === "success"
                                    ? "bg-green-500 text-white"
                                    : submissionStatus === "error"
                                    ? "bg-red-500 text-white"
                                    : "bg-teal-500 hover:bg-teal-600 text-gray-900"
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            {getButtonText()}
                        </button>
                    </form>
                </div>

                {/* FAQ */}
                <div className="bg-gray-800 rounded-xl p-6 max-w-3xl mx-auto shadow-2xl">
                    <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
                    <div className="space-y-4">
                        {faqs.map((faq, index) => (
                            <div
                                key={index}
                                className="border-b border-gray-700 pb-4 last:border-b-0"
                            >
                                <button
                                    onClick={() => toggleFaq(index)}
                                    className="flex justify-between items-center w-full text-left py-2 font-semibold text-xl hover:text-teal-400 transition-colors"
                                >
                                    <span>{faq.question}</span>
                                    <ChevronDown
                                        size={20}
                                        className={`transform transition-transform ${
                                            activeFaq === index ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>
                                {activeFaq === index && (
                                    <p className="mt-2 text-gray-400">{faq.answer}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}