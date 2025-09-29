"use client";

import React from 'react';

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Terms of Service</h1>
      <div className="bg-gray-800 rounded-xl p-6 leading-relaxed text-gray-300 space-y-4">
        <p>Welcome to GemJu! By using our website and services, you agree to be bound by the following Terms of Service ("Terms").</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">1. Account Responsibility</h2>
        <p>You are responsible for maintaining the confidentiality of your account information, including your password. You are also responsible for all activities that occur under your account.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">2. Prohibited Uses</h2>
        <p>You agree not to use our services for any illegal or unauthorized purpose. You must not, in the use of the Service, violate any laws in your jurisdiction.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">3. Intellectual Property</h2>
        <p>The content, features, and functionality of the Service are and will remain the exclusive property of GemJu. Our trademarks and trade dress may not be used in connection with any product or service without our prior written consent.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">4. Termination</h2>
        <p>We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">5. Governing Law</h2>
        <p>These Terms shall be governed and construed in accordance with the laws of [Your Country], without regard to its conflict of law provisions.</p>
      </div>
    </div>
  );
}
