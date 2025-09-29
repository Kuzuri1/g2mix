"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, User, Gift, Gamepad2, Rocket, ChevronRight, Star } from 'lucide-react';
import { useDb } from './providers';
// Updated imports for querying
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

// 💥 CRITICAL FIX: The App ID must match the one used by your Admin Page.
const __app_id = 'gemju-861f4'; 


// ✅ Category Card (No Change)
const CategoryCard = ({ category }) => {
  const Icon = category.icon;
  return (
    <Link
      href={`/category/${category.id}`}
      className="
        group relative flex flex-col items-center justify-center
        w-36 h-36 rounded-2xl
        bg-gray-800/50 backdrop-blur-sm border border-gray-700
        shadow-lg hover:shadow-2xl
        transition-all duration-500
        hover:scale-105 hover:-rotate-1
        overflow-hidden
      "
    >
      {/* Glow background */}
      <div
        className="
          absolute inset-0 opacity-0 group-hover:opacity-100
          bg-gradient-to-tr from-teal-500/30 via-purple-500/20 to-pink-500/30
          blur-xl transition-opacity duration-500
        "
      ></div>

      {/* Icon circle */}
      <div
        className="
          relative flex items-center justify-center
          w-14 h-14 rounded-full
          bg-gray-900/70 border border-gray-600
          group-hover:bg-teal-600/30 group-hover:border-teal-400
          transition-colors duration-500
        "
      >
        <Icon
          size={28}
          className="text-teal-400 group-hover:text-white transition-colors duration-500"
        />
      </div>

      {/* Title */}
      <p className="mt-3 text-sm font-semibold text-white group-hover:text-teal-300 transition-colors duration-500">
        {category.name}
      </p>
    </Link>
  );
};

// ✅ Product Card (No Change)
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
        src={product.image || "https://placehold.co/400x400/1F2937/fff?text=No+Image"}
        alt={product.name}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
    </div>
    <div className="p-3 flex flex-col items-center text-center">
      <h3 className="text-base font-semibold text-white group-hover:text-teal-400 transition-colors">
        {product.name}
      </h3>
      {product.tag && <span className="text-xs text-gray-400 mt-1">{product.tag}</span>}
      {product.rating !== undefined && (
        <div className="flex items-center justify-center mt-2 space-x-1">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={14}
              className={i < Math.round(product.rating) ? "text-yellow-400 fill-yellow-400" : "text-gray-600"}
            />
          ))}
          <span className="text-xs text-gray-400 ml-1">{product.reviews || 0}</span>
        </div>
      )}
    </div>
  </Link>
);

// ✅ Section Wrapper (No Change)
const Section = ({ title, products }) => {
  if (products.length === 0) return null;
  return (
    <section className="mb-8 bg-gray-800/50 p-6 rounded-2xl shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-white text-center">{title}</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"> 
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};

// ✅ Slider (No Change)
const Slider = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = [
    { image: "https://placehold.co/1200x500/0F766E/fff?text=MEGA+LUCKY+DRAW", title: "MEGA LUCKY DRAW", subtitle: "Top Up & Win Big" },
    { image: "https://placehold.co/1200x500/3B82F6/fff?text=NEW+GAMES+AVAILABLE", title: "NEW GAMES AVAILABLE", subtitle: "Find your next adventure" },
    { image: "https://placehold.co/1200x500/9333EA/fff?text=SPECIAL+DISCOUNTS", title: "SPECIAL DISCOUNTS", subtitle: "Shop now and save" },
  ];
  useEffect(() => {
    const interval = setInterval(() => setCurrentSlide((prev) => (prev + 1) % slides.length), 5000);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="relative w-full overflow-hidden rounded-lg shadow-xl mb-8">
      <div className="flex transition-transform duration-500 ease-in-out" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
        {slides.map((slide, i) => (
          <div key={i} className="w-full flex-shrink-0 relative">
            <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-center p-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight text-white">{slide.title}</h1>
              <p className="mt-1 text-base sm:text-lg text-gray-200">{slide.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)} className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-white/30 text-white rounded-full hover:bg-white/50 transition">
        <ChevronRight size={20} className="rotate-180" />
      </button>
      <button onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-white/30 text-white rounded-full hover:bg-white/50 transition">
        <ChevronRight size={20} />
      </button>
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex space-x-1">
        {slides.map((_, i) => (
          <button key={i} onClick={() => setCurrentSlide(i)} className={`h-1.5 w-1.5 rounded-full ${currentSlide === i ? 'bg-white' : 'bg-white/50'}`}></button>
        ))}
      </div>
    </div>
  );
};

// ✅ Homepage
export default function Homepage() {
  const { db } = useDb();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) return;

    // Correct Firestore path using the matching __app_id
    const productsRef = collection(db, "artifacts", __app_id, "products");

    // Query to ensure products are sorted by the latest ones first
    const productsQuery = query(
      productsRef, 
      orderBy("createdAt", "desc") 
    );

    const unsubscribe = onSnapshot(productsQuery, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
      setProducts(list);
      setLoading(false);
    });
    
    return () => unsubscribe();
  }, [db]);

  const categories = [
    { id: "gift-cards", name: "Gift Cards", icon: Gift },
    { id: "games", name: "Games", icon: Gamepad2 },
    { id: "shopping", name: "Shopping", icon: ShoppingCart },
    { id: "software", name: "Software", icon: Rocket },
    { id: "streaming", name: "Streaming", icon: User },
  ];
  
  const displayLimit = 10; 

  // Latest Arrivals - uses the first items of the correctly sorted product list
  const latestArrivals = products.slice(0, displayLimit); 
  
  // Existing filtering logic
  const popularGiftCards = products.filter(p => p.isGame === false).slice(0, displayLimit);
  const discountedGiftCards = products.filter(p => p.isDiscounted).slice(0, displayLimit);
  const bestSellingGames = products.filter(p => p.isGame && p.rating > 4.7).slice(0, displayLimit);

  if (loading) return <div className="flex justify-center items-center min-h-screen"><p className="text-xl text-white">Loading products...</p></div>;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 py-8">
      <div className="container mx-auto px-4 max-w-7xl">

        {/* Hero */}
        <section className="relative bg-teal-600 rounded-3xl p-8 md:p-16 text-center text-white overflow-hidden shadow-xl mb-8">
          <div className="absolute inset-0 z-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at center, rgba(255,255,255,0.1), transparent 70%)' }}></div>
          <div className="relative z-10 flex flex-col items-center">
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">Your Digital Gaming Universe</h1>
            <p className="mt-4 text-lg md:text-xl font-light max-w-2xl">Get instant delivery on games, top-ups, and gift cards from your favorite brands.</p>
            <div className="mt-8 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <Link href="/games" className="bg-white text-teal-600 px-8 py-3 rounded-full font-bold shadow-lg hover:shadow-xl hover:bg-gray-50 transition-all duration-300">Explore Now</Link>
              <Link href="/gift-cards" className="bg-transparent border border-white text-white px-8 py-3 rounded-full font-bold hover:bg-white hover:text-teal-600 transition-all duration-300">Top-up Your Account</Link>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mb-8 bg-gray-800/50 p-6 rounded-2xl shadow-lg">
          <h2 className="text-2xl font-bold mb-6 text-white text-center">Browse by Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 justify-items-center">
            {categories.map(cat => <CategoryCard key={cat.id} category={cat} />)}
          </div>
        </section>

        {/* Slider */}
        <Slider />

        {/* LATEST ARRIVALS SECTION: Should display your new product here */}
        <Section title="🚀 Latest Arrivals" products={latestArrivals} />
        
        {/* Products */}
        <Section title="Popular Gift Cards" products={popularGiftCards} />
        <Section title="Best Selling Games" products={bestSellingGames} />
        <Section title="Discounted Gift Cards" products={discountedGiftCards} />
      </div>
    </div>
  );
}