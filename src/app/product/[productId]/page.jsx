"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Search, ShoppingCart, User, Gamepad2, Star, CheckCircle, Heart, ChevronDown, Rocket, AlertCircle } from 'lucide-react';
import { useDb, useAuth } from '../../providers';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// The App ID must match the one used by your Admin Page.
const __app_id = 'gemju-861f4'; 

export default function ProductPage() {
    const { productId } = useParams();
    const { user } = useAuth();
    const { db } = useDb();
    const router = useRouter();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState(null);
    const [selectedValue, setSelectedValue] = useState(null);

    // Helper to format the price display (Uses toFixed(2) for strict formatting)
    const formatPrice = (price) => {
        if (price === undefined || price === null || isNaN(price)) return '---';

        const numericPrice = parseFloat(price);
        const formattedString = numericPrice.toFixed(2);
        
        return `$${formattedString}`;
    }

    useEffect(() => {
        if (!db) return;
        setLoading(true);
        
        const productRef = doc(db, 'artifacts', __app_id, 'products', productId);

        const fetchProduct = async () => {
            try {
                const productSnap = await getDoc(productRef);
                if (productSnap.exists()) {
                    let productData = { ...productSnap.data(), id: productSnap.id };
                    
                    // Explicitly parse number fields on fetch
                    if (productData.values) {
                        productData.values = productData.values.map(v => ({
                            ...v,
                            value: parseFloat(v.value),
                            price: parseFloat(v.price),
                            cryptoPrice: parseFloat(v.cryptoPrice) || 0,
                        }));
                    }
                    
                    setProduct(productData);
                    
                    if (productData.values && productData.values.length > 0) {
                        setSelectedValue(productData.values[0]);
                    }
                } else {
                    setProduct(null);
                }
            } catch (error) {
                console.error("Error fetching product:", error);
                setMessage({ type: 'error', text: 'Error fetching product data.' });
            } finally {
                setLoading(false);
            }
        };
        
        if (productId) {
            fetchProduct();
        } else {
            setLoading(false);
        }
    }, [db, productId]);

    // Handle value selection change
    const handleValueChange = (e) => {
        const selectedValueStr = e.target.value;
        const selectedOption = product.values.find(v => v.value.toString() === selectedValueStr);
        setSelectedValue(selectedOption);
    };

    const handleAddToCart = async () => {
        if (!user) {
            setMessage({ type: 'error', text: 'You must be logged in to add items to the cart.' });
            return;
        }
        if (!product || !selectedValue) {
            setMessage({ type: 'error', text: 'Product not found or value not selected.' });
            return;
        }

        setMessage({ type: 'info', text: 'Adding to cart...' });

        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', 'current');
        const cartSnap = await getDoc(cartRef);

        try {
            const itemToAdd = {
                id: product.id,
                name: product.name,
                image: product.image,
                tag: product.tag,
                productId: product.id,
                value: selectedValue.value,
                price: selectedValue.price,
                quantity: 1
            };

            const existingItems = cartSnap.exists() ? cartSnap.data().items || [] : [];
            const itemIndex = existingItems.findIndex(item => item.id === itemToAdd.id && item.value === itemToAdd.value);

            if (itemIndex > -1) {
                existingItems[itemIndex].quantity += 1;
                await setDoc(cartRef, { items: existingItems });
            } else {
                await setDoc(cartRef, { items: [...existingItems, itemToAdd] });
            }
            
            setMessage({ type: 'success', text: `${product.name} ${formatPrice(selectedValue.price)} added to cart!` });
        } catch (error) {
            console.error("Error adding to cart:", error);
            setMessage({ type: 'error', text: 'Failed to add item to cart. (Check console and security rules)' });
        }
    };

    // ✅ UPDATED FUNCTION: Redirects to /cart
    const handleBuyNow = async () => {
        if (!user) {
            setMessage({ type: 'error', text: 'You must be logged in to buy a product.' });
            return;
        }
        if (!product || !selectedValue) {
            setMessage({ type: 'error', text: 'Product not found or value not selected.' });
            return;
        }

        setMessage({ type: 'info', text: 'Redirecting to cart...' });

        const itemForCheckout = {
            id: product.id,
            name: product.name,
            image: product.image,
            tag: product.tag,
            productId: product.id,
            value: selectedValue.value,
            price: selectedValue.price,
            quantity: 1
        };
        
        const cartRef = doc(db, 'artifacts', __app_id, 'users', user.uid, 'cart', 'current');
        
        // Overwrite cart with only the 'Buy Now' item
        await setDoc(cartRef, { items: [itemForCheckout] });

        // 💥 FIX: Redirect to the cart page
        router.push('/cart'); 
    };
    
    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-teal-500"></div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen bg-gray-900 text-gray-100 font-sans antialiased flex flex-col items-center justify-center text-center">
                <h1 className="text-4xl font-bold mb-4">404 - Product Not Found</h1>
                <p className="text-lg mb-8">The product you are looking for ({productId}) does not exist or the ID is incorrect.</p>
                <Link href="/" className="bg-teal-500 hover:bg-teal-600 transition-colors text-gray-900 font-bold py-3 px-8 rounded-full shadow-lg transform hover:scale-105">
                    Go Home
                </Link>
            </div>
        );
    }
    
    const isActionDisabled = !product || !selectedValue;

    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl">
            {message && (
                <div className={`fixed bottom-4 right-4 z-50 p-4 rounded-lg shadow-lg text-white flex items-center space-x-2 ${
                    message.type === 'error' ? 'bg-red-500' : message.type === 'success' ? 'bg-green-500' : 'bg-blue-500'
                }`}>
                    {message.type === 'error' && <AlertCircle size={20} />}
                    {message.type === 'success' && <CheckCircle size={20} />}
                    <p>{message.text}</p>
                </div>
            )}
            {/* Breadcrumbs */}
            <nav className="text-sm text-gray-500 mb-6">
                <Link href="/" className="hover:underline">Home</Link>
                <span className="mx-2">/</span>
                <span className="text-gray-400">{product.name}</span>
            </nav>

            {/* Product Details Section */}
            <section className="bg-gray-800 rounded-2xl p-6 sm:p-10 lg:p-16 mb-12 flex flex-col md:flex-row gap-8 lg:gap-16 items-center">
                {/* Product Image */}
                <div className="w-full md:w-1/2 flex justify-center">
                    <img
                        src={product.image || "https://placehold.co/500x500/1F2937/fff?text=No+Image"}
                        alt={product.name}
                        className="w-full max-w-sm rounded-2xl shadow-xl"
                    />
                </div>

                {/* Product Info */}
                <div className="w-full md:w-1/2">
                    <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">{product.name}</h1>
                    <p className="text-sm text-gray-400 mb-4">{product.tag}</p>

                    {/* Rating */}
                    <div className="flex items-center text-yellow-400 mb-4">
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} fill={i < Math.round(product.rating || 5) ? "currentColor" : "none"} stroke="currentColor" className={i < Math.round(product.rating || 5) ? "" : "text-gray-600"} />
                        ))}
                        <span className="text-base text-white font-semibold ml-2">{product.rating || 'N/A'}</span>
                        <span className="text-sm text-gray-400 ml-2">({product.reviews || 0} reviews)</span>
                    </div>

                    {/* Main Price Display */}
                    <div className="text-5xl font-bold text-teal-400 mb-6">
                        {formatPrice(selectedValue?.price)}
                        {selectedValue && selectedValue.cryptoPrice > 0 && (
                            <span className="text-xl text-yellow-500 ml-4">({selectedValue.cryptoPrice.toFixed(2)} Crypto)</span>
                        )}
                    </div>

                    <p className="text-lg text-gray-300 mb-6">{product.description}</p>

                    {/* Options */}
                    <div className="flex flex-col space-y-4 mb-8">
                        <div>
                            <label htmlFor="value" className="block text-sm font-medium text-gray-400 mb-1">Select Value</label>
                            <div className="relative">
                                <select 
                                    id="value" 
                                    value={selectedValue?.value || ''}
                                    onChange={handleValueChange} 
                                    disabled={isActionDisabled}
                                    className="w-full pl-3 pr-10 py-2 text-base bg-gray-700 border border-gray-600 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {product.values && product.values.map((value, index) => (
                                        <option key={index} value={value.value}>
                                            ${value.value}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={20} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="region" className="block text-sm font-medium text-gray-400 mb-1">Region / Tag</label>
                            <div className="relative">
                                <input 
                                    type="text"
                                    id="region" 
                                    value={product.tag || 'Global'}
                                    readOnly
                                    className="w-full pl-3 pr-10 py-2 text-base bg-gray-700 border border-gray-600 rounded-lg focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Buy button and info */}
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <button 
                            onClick={handleBuyNow} 
                            disabled={isActionDisabled}
                            className={`flex-1 w-full sm:w-auto bg-teal-500 transition-colors text-gray-900 font-bold py-3 px-8 rounded-full shadow-lg transform ${isActionDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-teal-600 hover:scale-105'}`}
                        >
                            Buy Now
                        </button>
                        <button 
                            onClick={handleAddToCart} 
                            disabled={isActionDisabled}
                            className={`flex-1 w-full sm:w-auto border border-gray-600 transition-colors text-gray-100 font-bold py-3 px-8 rounded-full shadow-lg transform ${isActionDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-gray-500 hover:scale-105'}`}
                        >
                            Add to Cart
                        </button>
                        <div className="flex-1 flex flex-wrap justify-center sm:justify-start items-center gap-4 mt-4 sm:mt-0">
                            <p className="flex items-center text-sm text-gray-400">
                                <span className="mr-1">Secure Payments</span>
                                <CheckCircle size={16} className="text-teal-400" />
                            </p>
                            <p className="flex items-center text-sm text-gray-400">
                                <span className="mr-1">Instant Delivery</span>
                                <CheckCircle size={16} className="text-teal-400" />
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Tabbed content */}
            <section className="mb-12">
                <div className="border-b border-gray-700">
                    <div className="flex space-x-8">
                        <button className="py-2 border-b-2 border-teal-500 text-teal-400 font-bold focus:outline-none">
                            About
                        </button>
                        <button className="py-2 border-b-2 border-transparent text-gray-400 hover:text-white transition-colors focus:outline-none">
                            Reviews
                        </button>
                        <button className="py-2 border-b-2 border-transparent text-gray-400 hover:text-white transition-colors focus:outline-none">
                            FAQ
                        </button>
                    </div>
                </div>
                <div className="mt-6 text-gray-300 leading-relaxed">
                    <p>{product.description}</p>
                </div>
            </section>

            {/* Related Products Section */}
            <section className="mb-12">
                <h2 className="text-2xl font-bold mb-6">Related Products</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {/* Related products logic will go here */}
                </div>
            </section>
        </div>
    );
}