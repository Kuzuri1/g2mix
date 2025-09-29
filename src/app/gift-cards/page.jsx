"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useDb } from '../providers';
import { collection, onSnapshot } from "firebase/firestore";
import { Star, ChevronRight, Gift, Gamepad2, ShoppingCart, Film, CreditCard, Menu } from 'lucide-react';

const __app_id = 'gemju-861f4';

// --- ProductCard Component (No Change) ---
const ProductCard = ({ product }) => (
  <Link
    href={`/product/${product.id}`}
    className="group relative rounded-lg overflow-hidden bg-gray-800/60 backdrop-blur-sm border border-gray-700 hover:border-teal-500 transition-all duration-300 shadow-md hover:shadow-xl transform hover:-translate-y-1"
  >
    {product.isDiscounted && (
      <span className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full z-10">
        Sale!
      </span>
    )}
    <div className="relative w-full aspect-square overflow-hidden">
      <img
        src={product.image || "https://placehold.co/400x400/374151/E5E7EB?text=Gift+Card"} 
        alt={product.name}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
    </div>

    <div className="p-3 flex flex-col items-center text-center">
      <h3 className="text-base font-semibold text-white group-hover:text-teal-400 transition-colors">
        {product.name}
      </h3>
      {product.tag && (
        <span className="text-xs text-gray-400 mt-1">{product.tag}</span>
      )}

      {product.rating !== undefined && (
        <div className="flex items-center justify-center mt-2 space-x-1">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={14}
              className={
                i < Math.round(product.rating)
                  ? "text-yellow-400 fill-yellow-400"
                  : "text-gray-600"
              }
            />
          ))}
          <span className="text-xs text-gray-400 ml-1">{product.reviews || 0}</span>
        </div>
      )}
    </div>
  </Link>
);

// --- FilterSection Component (No Change) ---
const FilterSection = ({ title, options, selected, onSelect }) => (
  <div className="mb-6">
    <h3 className="text-lg font-bold text-white mb-3">{title}</h3>
    <ul className="space-y-2">
      {options.map(option => (
        <li key={option.id}>
          <button
            onClick={() => onSelect(option.id)}
            className={`
              w-full text-left px-4 py-2 rounded-lg transition-colors flex items-center space-x-2
              ${selected === option.id
                ? 'bg-teal-500 text-gray-900 font-semibold'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }
            `}
          >
            {option.icon}
            <span>{option.name}</span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

// --- GiftCardsPage Component ---
export default function GiftCardsPage() {
  const { db } = useDb();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all-gift-cards');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!db) return;
    
    const productsRef = collection(db, 'artifacts', __app_id, 'products');

    const unsubscribe = onSnapshot(productsRef, (snapshot) => {
      const productList = snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }));
      setProducts(productList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [db]);

  const allGiftCardProducts = products.filter(p => p.isGame === false);

  const categories = [
    { id: 'all-gift-cards', name: 'All Gift Cards', icon: <Gift size={16} /> },
    { id: 'streaming', name: 'Streaming', icon: <Film size={16} /> },
    { id: 'payment-cards', name: 'Payment Cards', icon: <CreditCard size={16} /> },
    { id: 'console-gift-cards', name: 'Console/Gaming', icon: <Gamepad2 size={16} /> },
    { id: 'popular', name: 'Popular', icon: <Star size={16} /> },
    { id: 'discounted', name: 'On Sale', icon: <ShoppingCart size={16} /> },
  ];

  const filteredProducts = allGiftCardProducts.filter(p => {
    if (selectedCategory === 'all-gift-cards') return true;
    
    if (selectedCategory === 'popular') return p.rating > 4.5;
    if (selectedCategory === 'discounted') return p.isDiscounted === true;
    
    if (p.categoryId === selectedCategory) return true;

    // Fallback filter by product tag
    if (selectedCategory === 'streaming' && (p.tag?.toLowerCase().includes('streaming') || p.categoryId === 'streaming')) return true;
    if (selectedCategory === 'payment-cards' && (p.tag?.toLowerCase().includes('payment') || p.tag?.toLowerCase().includes('visa') || p.categoryId === 'payment-cards')) return true;
    if (selectedCategory === 'console-gift-cards' && (p.tag?.toLowerCase().includes('console') || p.tag?.toLowerCase().includes('xbox') || p.tag?.toLowerCase().includes('playstation') || p.categoryId === 'console-gift-cards')) return true;

    return false;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-xl text-white">Loading gift cards...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 antialiased py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="md:hidden flex justify-between items-center bg-gray-800 p-4 rounded-xl shadow-lg mb-4">
          <h1 className="text-xl font-bold text-white">Gift Cards</h1>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition">
            <Menu size={20} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Sidebar */}
          <aside className={`fixed md:sticky top-0 left-0 h-full w-64 md:w-auto md:top-24 bg-gray-900 md:bg-gray-800 p-6 rounded-2xl shadow-lg z-50 transition-transform transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden absolute top-4 right-4 p-2 rounded-full bg-gray-700 text-white">
              <ChevronRight size={20} className="transform rotate-180" />
            </button>
            <FilterSection 
              title="Category"
              options={categories}
              selected={selectedCategory}
              onSelect={(id) => {
                setSelectedCategory(id);
                setIsSidebarOpen(false); // Close sidebar on mobile after selection
              }}
            />
          </aside>
          
          {/* Main Content */}
          <main className={`md:col-span-3 p-6 rounded-2xl shadow-lg ${isSidebarOpen ? 'hidden md:block' : 'block'}`}>
            <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-white">Gift Cards</h1>
                <p className="text-sm text-gray-400">Showing {filteredProducts.length} results</p>
              </div>
              {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                ) : (
                <div className="text-center py-10">
                  <p className="text-lg text-gray-400">No gift cards found matching your selection. Try clearing your filters or check back later!</p>
                  <Link href="/" className="mt-4 inline-block bg-teal-500 text-gray-900 font-bold py-2 px-6 rounded-full hover:bg-teal-600 transition-colors">
                    Start Shopping
                  </Link>
                </div>
                )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}