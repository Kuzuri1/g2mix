"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useDb } from '../providers';
import { collection, onSnapshot, query } from "firebase/firestore";
import { Search, Star } from 'lucide-react';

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
          src={product.image}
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

export default function SearchPage() {
  const { db } = useDb();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const searchQuery = searchParams.get('q') || '';

  useEffect(() => {
    if (!db) return;
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const productsRef = collection(db, 'artifacts', appId, 'products');

    const unsubscribe = onSnapshot(productsRef, (snapshot) => {
      const productList = snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }));
      setProducts(productList);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching products:", err);
      setError("Failed to load products. Check your database permissions.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [db]);

  const filteredProducts = products.filter(product => 
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    product.tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-xl text-white">Searching for products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100 font-sans antialiased py-8 flex flex-col justify-center items-center text-center">
        <p className="text-xl text-white">Error: {error}</p>
        <p className="text-sm text-gray-400 mt-2">Please check the console for more details.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 antialiased py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
          <div className="flex items-center mb-6">
            <Search size={24} className="text-teal-400 mr-2" />
            <h1 className="text-2xl font-bold text-white">Search Results for "{searchQuery}"</h1>
          </div>
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-lg text-gray-400">No products found for your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
