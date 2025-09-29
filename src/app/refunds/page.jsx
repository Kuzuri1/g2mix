"use client";

import React from 'react';

export default function RefundsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Refund Policy</h1>
      <div className="bg-gray-800 rounded-xl p-6 leading-relaxed text-gray-300 space-y-4">
        <p>We offer refunds on a case-by-case basis. Please read the following conditions carefully to determine if you are eligible for a refund.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">1. Eligibility for a Refund</h2>
        <p>You may be eligible for a refund if the digital code you purchased is proven to be invalid or was already used at the time of purchase. We require proof, such as a screenshot or video showing the error code, to process a refund.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">2. Non-Refundable Items</h2>
        <p>We cannot offer refunds for a purchase made by mistake, for a product incompatible with your system, or for any reason other than a proven invalid code. Once a valid, working code is delivered, the sale is considered final.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">3. How to Request a Refund</h2>
        <p>To request a refund, please contact our support team at support@gemju.com with your order number and the reason for your request. We will review your case and respond as soon as possible.</p>
        
        <h2 className="text-xl font-semibold text-white mt-8 mb-2">4. Processing Time</h2>
        <p>Refunds are processed within 7-10 business days after a request is approved. The time it takes for the refund to appear in your account may vary depending on your bank or payment provider.</p>
      </div>
    </div>
  );
}
