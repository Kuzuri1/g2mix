"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useDb } from '../providers';
import {
    collection,
    query,
    onSnapshot,
    doc,
    where,
    getDoc,
    getDocs,
    serverTimestamp,
    setDoc,
    deleteDoc,
    updateDoc,
    limit,
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import {
    LayoutDashboard,
    LogOut,
    Users,
    Package,
    Ticket,
    DollarSign,
    Zap,
    ArrowLeft,
    Search,
    CreditCard,
    Gift,
    Plus,
    Trash2,
    Edit,
} from 'lucide-react';

// Centralized app ID for correct Firestore pathing
const __app_id = 'gemju-861f4';

// -------------------------------------------------------------
// Hook to check if user is admin
// -------------------------------------------------------------
const useIsAdmin = (user) => {
    const { db } = useDb();
    const [isAdmin, setIsAdmin] = useState(null);

    useEffect(() => {
        if (!db || !user) {
            setIsAdmin(false);
            return;
        }

        const userRef = doc(db, 'artifacts', __app_id, 'users', user.uid);

        const unsubscribe = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists() && docSnap.data().role === 'admin') {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        }, (error) => {
            console.error("Error fetching admin status:", error);
            setIsAdmin(false);
        });

        return () => unsubscribe();
    }, [db, user]);

    return isAdmin;
};

// -------------------------------------------------------------
// Sidebar
// -------------------------------------------------------------
const Sidebar = ({ activeTab, onTabChange }) => {
    const { auth } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        try {
            await signOut(auth);
            router.push("/login");
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    const tabs = [
        { name: "Dashboard", icon: <LayoutDashboard /> },
        { name: "Products", icon: <Package /> },
        { name: "Categories", icon: <Gift /> },
        { name: "Inventory", icon: <Zap /> },
        { name: "Users", icon: <Users /> },
        { name: "Orders", icon: <CreditCard /> },
        { name: "Tickets", icon: <Ticket /> },
    ];

    return (
        <div className="flex flex-col w-56 bg-gray-900 border-r border-gray-800 h-screen p-4 sticky top-0">
            <h1 className="text-2xl font-extrabold text-teal-400 mb-6 border-b border-gray-700 pb-3">
                Admin Portal
            </h1>

            <nav className="flex-grow space-y-2">
                {tabs.map((tab) => (
                    <button
                        key={tab.name}
                        onClick={() => onTabChange(tab.name)}
                        className={`flex items-center w-full space-x-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                            activeTab === tab.name
                                ? "bg-teal-600 text-gray-900 shadow-lg"
                                : "text-gray-300 hover:bg-gray-700"
                            }`}
                    >
                        {tab.icon}
                        <span>{tab.name}</span>
                    </button>
                ))}
            </nav>

            <button
                onClick={handleLogout}
                className="flex items-center justify-center space-x-2 w-full bg-red-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors shadow-md"
            >
                <LogOut size={20} />
                <span>Logout</span>
            </button>
        </div>
    );
};

// -------------------------------------------------------------
// DashboardTab
// -------------------------------------------------------------
const DashboardTab = () => {
    const { db } = useDb();
    const [dashboardData, setDashboardData] = useState({
        totalUsers: 0,
        visitorsToday: 0,
        completedOrders: 0,
        handledOrders: 0,
        activeTickets: 0,
    });

    useEffect(() => {
        if (!db) return;

        const usersRef = collection(db, "artifacts", __app_id, "users");
        const ordersRef = collection(db, "artifacts", __app_id, "orders");
        const ticketsRef = collection(db, "artifacts", __app_id, "tickets");

        // 1. Total Users
        const unsubUsers = onSnapshot(usersRef, (snap) => {
            setDashboardData((prev) => ({
                ...prev,
                totalUsers: snap.size,
            }));
        });

        // 2. Orders Completed
        const ordersCompletedQuery = query(
            ordersRef,
            where("status", "==", "Completed")
        );
        const unsubCompleted = onSnapshot(ordersCompletedQuery, (snap) => {
            setDashboardData((prev) => ({
                ...prev,
                completedOrders: snap.size,
            }));
        });

        // 3. Orders Being Handled (Pending/Sending)
        const ordersHandlingQuery = query(
            ordersRef,
            where("status", "in", ["Pending", "Sending"]) // Ensure these match your actual data status strings
        );
        const unsubHandling = onSnapshot(ordersHandlingQuery, (snap) => {
            setDashboardData((prev) => ({
                ...prev,
                handledOrders: snap.size,
            }));
        });

        // 4. Active Tickets (Open/In-Progress)
        const ticketsQuery = query(
            ticketsRef,
            where("status", "in", ["open", "in-progress"])
        );
        const unsubTickets = onSnapshot(ticketsQuery, (snap) => {
            setDashboardData((prev) => ({
                ...prev,
                activeTickets: snap.size,
            }));
        });

        // Mock Visitors Data
        setDashboardData(prev => ({ ...prev, visitorsToday: 420 }));


        return () => {
            unsubUsers();
            unsubCompleted();
            unsubHandling();
            unsubTickets();
        };
    }, [db]);

    const stats = [
        {
            title: "Total Users",
            value: dashboardData.totalUsers,
            icon: <Users />,
            color: "text-purple-400",
            subtext: "Registered accounts",
        },
        {
            title: "Visitors Today",
            value: dashboardData.visitorsToday,
            icon: <DollarSign />,
            color: "text-cyan-400",
            subtext: "Mocked data (replace with GA)",
        },
        {
            title: "Orders Completed",
            value: dashboardData.completedOrders,
            icon: <Package />,
            color: "text-green-400",
            subtext: "Successfully delivered",
        },
        {
            title: "Orders Being Handled",
            value: dashboardData.handledOrders,
            icon: <Zap />,
            color: "text-yellow-400",
            subtext: "Pending/Processing",
        },
        {
            title: "Active Tickets",
            value: dashboardData.activeTickets,
            icon: <Ticket />,
            color: "text-red-400",
            subtext: "Open or In-Progress",
        },
    ];

    return (
        <div className="space-y-8 p-6 w-full">
            <h2 className="text-3xl font-bold text-white mb-6">Dashboard Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {stats.map((stat) => (
                    <div
                        key={stat.title}
                        className="bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-700 transition-transform hover:scale-[1.02]"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-400">
                                {stat.title}
                            </h3>
                            {React.cloneElement(stat.icon, {
                                className: `${stat.color} w-6 h-6`,
                            })}
                        </div>
                        <p className="text-4xl font-extrabold mt-2 text-white">
                            {stat.value}
                        </p>
                        <p className="text-sm mt-1 text-gray-500">{stat.subtext}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

// -------------------------------------------------------------
// ProductForm Component - UPDATED FOR MULTI-REGION
// -------------------------------------------------------------

const ProductForm = ({ initialProduct, onSave, onCancel }) => {
    const { db } = useDb();
    const isEditing = !!initialProduct.id;
    
    // Updated initial state logic for multi-region support
    const initialValues = initialProduct.values && initialProduct.values.length > 0 
        ? initialProduct.values.map(v => ({ 
            ...v, 
            region: v.region || initialProduct.tag || 'Global' 
        }))
        : [{ value: 0, price: 0, cryptoPrice: 0, region: 'Global' }];

    const [productData, setProductData] = useState({
        ...initialProduct,
        values: initialValues,
        tag: '', // Will be derived on submit
    });
    const [categories, setCategories] = useState([]);

    // Fetch categories on load
    useEffect(() => {
        const categoriesRef = collection(db, 'artifacts', __app_id, 'categories');
        const unsubscribe = onSnapshot(categoriesRef, (snapshot) => {
            setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsubscribe();
    }, [db]);


    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setProductData({ 
            ...productData, 
            [name]: type === 'checkbox' ? checked : value 
        });
    };

    const handleValueChange = (index, e) => {
        const { name, value } = e.target;
        const newValues = [...productData.values];

        newValues[index] = {
            ...newValues[index],
            // Ensure price/cryptoPrice are floats, value is integer, region is string
            [name]: (name === 'price' || name === 'cryptoPrice') 
                ? parseFloat(value) 
                : (name === 'value' ? parseInt(value) : value)
        };
        setProductData({ ...productData, values: newValues });
    };

    const handleAddValue = () => {
        setProductData({
            ...productData,
            values: [...productData.values, { value: 0, price: 0, cryptoPrice: 0, region: 'Global' }],
        });
    };

    const handleRemoveValue = (index) => {
        const newValues = productData.values.filter((_, i) => i !== index);
        setProductData({ ...productData, values: newValues });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!db) return;

        const productsRef = collection(db, 'artifacts', __app_id, 'products');

        // Filter and clean up values. Derive a master tag.
        const cleanedValues = productData.values
            .filter(v => parseFloat(v.value) > 0 && parseFloat(v.price) > 0 && v.region.trim().length > 0)
            .map(v => ({
                ...v,
                value: parseFloat(v.value),
                price: parseFloat(v.price),
                cryptoPrice: parseFloat(v.cryptoPrice) || 0,
                region: v.region.trim()
            }));

        if (cleanedValues.length === 0) {
            alert("Please define at least one valid denomination with a region, value, and price.");
            return;
        }

        const finalData = {
            ...productData,
            values: cleanedValues,
            // Set the main 'tag' field to the region of the first denomination for simple display on the homepage
            tag: cleanedValues[0].region, 
            updatedAt: serverTimestamp(),
        };

        try {
            if (isEditing) {
                await updateDoc(doc(productsRef, initialProduct.id), finalData); 
            } else {
                await setDoc(doc(productsRef, productData.id), {
                    ...finalData,
                    createdAt: serverTimestamp(),
                    rating: 0,
                    reviews: 0,
                });
            }
            onSave();
        } catch (error) {
            console.error("Error saving product:", error);
            alert(`Error saving product: ${error.message}`);
        }
    };

    return (
        <div className="p-6 w-full">
            <button
                onClick={onCancel}
                className="mb-6 px-4 py-2 bg-gray-700 rounded text-white hover:bg-gray-600 flex items-center space-x-2 transition-colors"
            >
                <ArrowLeft size={18} />
                <span>Back to Product List</span>
            </button>

            <h2 className="text-3xl font-bold text-white mb-6">{isEditing ? `Edit Product: ${productData.name}` : 'Add New Product'}</h2>

            <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-4">

                {/* Basic Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                        type="text" name="id" placeholder="Product ID (e.g., steam-gift-card)" required
                        value={productData.id} onChange={handleInputChange}
                        className="bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                        disabled={isEditing}
                    />
                    <input
                        type="text" name="name" placeholder="Product Name (e.g., Steam Gift Card)" required
                        value={productData.name} onChange={handleInputChange}
                        className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                    />
                    <input
                        type="text" name="image" placeholder="Image URL"
                        value={productData.image} onChange={handleInputChange}
                        className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                    />

                    <select
                        name="categoryId" required
                        value={productData.categoryId} onChange={handleInputChange}
                        className="bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500 appearance-none"
                    >
                        <option value="">Choose Category</option>
                        {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                    </select>
                    <div className="flex items-center space-x-3 text-gray-300 bg-gray-700 p-3 rounded-lg">
                        <input
                            type="checkbox" name="isGame"
                            checked={productData.isGame} onChange={handleInputChange}
                            className="w-4 h-4 text-teal-500 bg-gray-600 rounded border-gray-500 focus:ring-teal-500"
                        />
                        <label>Is Game Account?</label>
                    </div>
                </div>

                <textarea
                    name="description" placeholder="Product Description" rows="4"
                    value={productData.description} onChange={handleInputChange}
                    className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                />

                {/* Pricing Denominations */}
                <h3 className="text-xl font-semibold text-white pt-4 border-t border-gray-700">Pricing & Regions</h3>
                <p className="text-sm text-gray-400">Define the unique value, price, and currency/region for each tier.</p>

                <div className="space-y-3">
                    {/* Table Header */}
                    <div className="grid grid-cols-5 gap-3 items-center text-gray-400 font-semibold text-sm">
                        <span>Region/Currency</span>
                        <span>Value (e.g. 10)</span>
                        <span>Price (e.g. 9.50)</span>
                        <span>Crypto Price (Optional)</span>
                        <span></span>
                    </div>

                    {productData.values.map((val, index) => (
                        // Updated grid layout for 5 columns
                        <div key={index} className="grid grid-cols-5 gap-3 items-center">
                             <input
                                type="text" name="region" placeholder="Region (e.g., US, EUR, Global)" required
                                value={val.region} onChange={(e) => handleValueChange(index, e)}
                                className="bg-gray-700 text-white placeholder-gray-500 p-2 rounded-lg"
                            />
                            <input
                                type="number" name="value" placeholder="Value" required
                                value={val.value} onChange={(e) => handleValueChange(index, e)}
                                className="bg-gray-700 text-white placeholder-gray-500 p-2 rounded-lg"
                            />
                            <input
                                type="number" name="price" placeholder="Fiat Price" required
                                value={val.price} onChange={(e) => handleValueChange(index, e)}
                                className="bg-gray-700 text-white placeholder-gray-500 p-2 rounded-lg"
                            />
                            <input
                                type="number" name="cryptoPrice" placeholder="Crypto Price"
                                value={val.cryptoPrice || ''} onChange={(e) => handleValueChange(index, e)}
                                className="bg-gray-700 text-white placeholder-gray-500 p-2 rounded-lg"
                            />
                            <button
                                type="button" onClick={() => handleRemoveValue(index)}
                                className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition-colors"
                            >
                                <Trash2 size={20} />
                            </button>
                        </div>
                    ))}
                    <button
                        type="button" onClick={handleAddValue}
                        className="w-full bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 mt-2"
                    >
                        <Plus size={20} />
                        <span>Add Denomination/Region</span>
                    </button>
                </div>

                <button
                    type="submit"
                    className="w-full bg-teal-500 text-gray-900 font-bold py-3 rounded-xl hover:bg-teal-600 transition-colors shadow-lg mt-6"
                >
                    {isEditing ? 'Save Changes' : 'Create Product'}
                </button>
            </form>
        </div>
    );
};


// -------------------------------------------------------------
// ProductList Component
// -------------------------------------------------------------

const ProductList = ({ onAddProduct, onEditProduct }) => {
    const { db } = useDb();
    const [products, setProducts] = useState([]);

    useEffect(() => {
        if (!db) return;
        const productsRef = collection(db, 'artifacts', __app_id, 'products');

        const unsubscribe = onSnapshot(productsRef, (snapshot) => {
            const productList = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            }));
            setProducts(productList);
        });

        return () => unsubscribe();
    }, [db]);

    const handleDeleteProduct = async (productId) => {
        if (!db || !window.confirm("Are you sure you want to delete this product?")) return;

        try {
            const productRef = doc(db, 'artifacts', __app_id, 'products', productId);
            await deleteDoc(productRef);
        } catch (error) {
            console.error("Error deleting product:", error);
            alert("Failed to delete product.");
        }
    };

    return (
        <div className="p-6 w-full">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-white">Product Catalog Management</h2>
                <button
                    onClick={onAddProduct}
                    className="flex items-center space-x-2 bg-teal-500 text-gray-900 font-bold py-2 px-4 rounded-lg hover:bg-teal-600 transition-colors shadow-md"
                >
                    <Plus size={20} />
                    <span>Add Product</span>
                </button>
            </div>

            {products.length === 0 ? (
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-center text-gray-400">
                    No products found. Click "Add Product" to create one.
                </div>
            ) : (
                <div className="space-y-4">
                    {products.map((product) => (
                        <div key={product.id} className="bg-gray-800 p-4 rounded-lg border border-gray-700 flex justify-between items-center transition-colors hover:bg-gray-700">
                            <div className="flex items-center space-x-4">
                                <img
                                    src={product.image || 'https://placehold.co/60x60/374151/E5E7EB?text=IMG'}
                                    alt={product.name}
                                    className="w-10 h-10 object-cover rounded-md"
                                />
                                <div>
                                    <p className="text-white font-medium">{product.name} ({product.tag})</p> 
                                    <p className="text-gray-400 text-sm">Category: {product.categoryId}</p>
                                </div>
                            </div>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => onEditProduct(product)}
                                    className="p-2 bg-blue-600 rounded-lg text-white hover:bg-blue-700 transition-colors"
                                    title="Edit Product"
                                >
                                    <Edit size={18} />
                                </button>
                                <button
                                    onClick={() => handleDeleteProduct(product.id)}
                                    className="p-2 bg-red-600 rounded-lg text-white hover:bg-red-700 transition-colors"
                                    title="Delete Product"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// -------------------------------------------------------------
// ProductsTab (Main Container)
// -------------------------------------------------------------
const ProductsTab = () => {
    const [view, setView] = useState('list');
    const [selectedProduct, setSelectedProduct] = useState(null);

    const handleEdit = (product) => {
        setSelectedProduct(product);
        setView('edit');
    };

    const handleSave = () => {
        setSelectedProduct(null);
        setView('list');
    };

    const emptyProduct = {
        id: '',
        name: '',
        tag: 'Global', 
        image: '',
        isGame: false,
        categoryId: '',
        description: '',
        values: [{ value: 0, price: 0, cryptoPrice: 0, region: 'Global' }], 
    };

    if (view === 'add') {
        return <ProductForm initialProduct={emptyProduct} onSave={handleSave} onCancel={() => setView('list')} />;
    }

    if (view === 'edit' && selectedProduct) {
        return <ProductForm initialProduct={selectedProduct} onSave={handleSave} onCancel={() => setView('list')} />;
    }

    return (
        <ProductList
            onAddProduct={() => setView('add')}
            onEditProduct={handleEdit}
        />
    );
};


// -------------------------------------------------------------
// CategoryForm Component
// -------------------------------------------------------------

const CategoryForm = ({ initialCategory, onSave, onCancel }) => {
    const { db } = useDb();
    const isEditing = !!initialCategory.id;
    const [categoryData, setCategoryData] = useState(initialCategory);
    const [loading, setLoading] = useState(false);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCategoryData({ ...categoryData, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!db) return;

        if (!categoryData.id || !categoryData.name) {
            alert("Category ID and Name are required.");
            return;
        }

        setLoading(true);
        const categoriesRef = collection(db, 'artifacts', __app_id, 'categories');

        try {
            const finalData = {
                ...categoryData,
                updatedAt: serverTimestamp(),
            };

            if (isEditing) {
                await updateDoc(doc(categoriesRef, initialCategory.id), finalData);
            } else {
                const docSnap = await getDoc(doc(categoriesRef, categoryData.id));
                if (docSnap.exists()) {
                    throw new Error(`Category ID '${categoryData.id}' already exists.`);
                }

                await setDoc(doc(categoriesRef, categoryData.id), {
                    ...finalData,
                    createdAt: serverTimestamp(),
                });
            }
            onSave();
        } catch (error) {
            console.error("Error saving category:", error);
            alert(`Error saving category: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 w-full">
            <button
                onClick={onCancel}
                className="mb-6 px-4 py-2 bg-gray-700 rounded text-white hover:bg-gray-600 flex items-center space-x-2 transition-colors"
            >
                <ArrowLeft size={18} />
                <span>Back to Categories List</span>
            </button>

            <h2 className="text-3xl font-bold text-white mb-6">
                {isEditing ? `Edit Category: ${categoryData.name}` : 'Add New Category'}
            </h2>

            <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-4">

                {/* ID Field */}
                <div>
                    <label className="block text-gray-400 mb-1">Category ID (e.g., gift-cards)</label>
                    <input
                        type="text" name="id" required
                        value={categoryData.id} onChange={handleInputChange}
                        className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                        disabled={isEditing}
                    />
                </div>

                {/* Name Field */}
                <div>
                    <label className="block text-gray-400 mb-1">Category Name (e.g., Gift Cards)</label>
                    <input
                        type="text" name="name" required
                        value={categoryData.name} onChange={handleInputChange}
                        className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                    />
                </div>

                {/* Image URL Field */}
                <div>
                    <label className="block text-gray-400 mb-1">Image URL (Optional)</label>
                    <input
                        type="text" name="image"
                        value={categoryData.image || ''} onChange={handleInputChange}
                        className="w-full bg-gray-700 text-white placeholder-gray-500 p-3 rounded-lg focus:ring-teal-500"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-teal-500 text-gray-900 font-bold py-3 rounded-xl hover:bg-teal-600 transition-colors shadow-lg mt-6 disabled:opacity-50"
                >
                    {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Category'}
                </button>
            </form>
        </div>
    );
};

// -------------------------------------------------------------
// CategoryList Component
// -------------------------------------------------------------

const CategoryList = ({ onAddCategory, onEditCategory }) => {
    const { db } = useDb();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!db) return;
        setLoading(true);
        const categoriesRef = collection(db, 'artifacts', __app_id, 'categories');

        const unsubscribe = onSnapshot(categoriesRef, (snapshot) => {
            const categoryList = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            }));
            setCategories(categoryList);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching categories:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [db]);

    const handleDeleteCategory = async (categoryId) => {
        if (!db || !window.confirm("WARNING: Deleting a category will orphan all associated products. Are you absolutely sure?")) return;

        try {
            const categoryRef = doc(db, 'artifacts', __app_id, 'categories', categoryId);
            await deleteDoc(categoryRef);
        } catch (error) {
            console.error("Error deleting category:", error);
            alert("Failed to delete category.");
        }
    };

    if (loading) {
        return <div className="p-6 w-full text-center text-white">Loading categories...</div>;
    }

    return (
        <div className="p-6 w-full">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-white">Product Categories</h2>
                <button
                    onClick={onAddCategory}
                    className="flex items-center space-x-2 bg-teal-500 text-gray-900 font-bold py-2 px-4 rounded-lg hover:bg-teal-600 transition-colors shadow-md"
                >
                    <Plus size={20} />
                    <span>Add Category</span>
                </button>
            </div>

            {categories.length === 0 ? (
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-center text-gray-400">
                    No categories found. Click "Add Category" to create one.
                </div>
            ) : (
                <div className="space-y-4">
                    {categories.map((category) => (
                        <div key={category.id} className="bg-gray-800 p-4 rounded-lg border border-gray-700 flex justify-between items-center transition-colors hover:bg-gray-700">
                            <div className="flex items-center space-x-4">
                                <img
                                    src={category.image || 'https://placehold.co/40x40/374151/E5E7EB?text=Cat'}
                                    alt={category.name}
                                    className="w-10 h-10 object-cover rounded-full"
                                />
                                <div>
                                    <p className="text-white font-medium">{category.name}</p>
                                    <p className="text-gray-400 text-sm font-mono">{category.id}</p>
                                </div>
                            </div>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => onEditCategory(category)}
                                    className="p-2 bg-blue-600 rounded-lg text-white hover:bg-blue-700 transition-colors"
                                    title="Edit Category"
                                >
                                    <Edit size={18} />
                                </button>
                                <button
                                    onClick={() => handleDeleteCategory(category.id)}
                                    className="p-2 bg-red-600 rounded-lg text-white hover:bg-red-700 transition-colors"
                                    title="Delete Category"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


// -------------------------------------------------------------
// CategoriesTab (Main Container)
// -------------------------------------------------------------
const CategoriesTab = () => {
    const [view, setView] = useState('list'); // 'list', 'add', 'edit'
    const [selectedCategory, setSelectedCategory] = useState(null);

    const handleEdit = (category) => {
        setSelectedCategory(category);
        setView('edit');
    };

    const handleSave = () => {
        setSelectedCategory(null);
        setView('list');
    };

    const emptyCategory = {
        id: '',
        name: '',
        image: '',
    };

    if (view === 'add') {
        return <CategoryForm initialCategory={emptyCategory} onSave={handleSave} onCancel={() => setView('list')} />;
    }

    if (view === 'edit' && selectedCategory) {
        return <CategoryForm initialCategory={selectedCategory} onSave={handleSave} onCancel={() => setView('list')} />;
    }

    return (
        <CategoryList
            onAddCategory={() => setView('add')}
            onEditCategory={handleEdit}
        />
    );
};


// -------------------------------------------------------------
// InventoryUploadForm Component
// -------------------------------------------------------------

const InventoryUploadForm = () => {
    const { db } = useDb();
    const [products, setProducts] = useState([]);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [selectedDenomination, setSelectedDenomination] = useState(''); 
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');

    // --- Data Fetching ---
    useEffect(() => {
        if (!db) return;
        const productsRef = collection(db, 'artifacts', __app_id, 'products');
        const unsubscribe = onSnapshot(productsRef, (snapshot) => {
            const productList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setProducts(productList);
        });
        return () => unsubscribe();
    }, [db]);

    const selectedProduct = products.find(p => p.id === selectedProductId);

    useEffect(() => {
        setSelectedDenomination('');
    }, [selectedProductId]);


    // --- Handlers ---

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!db || !selectedProductId || !selectedDenomination || !file) {
            setStatusMessage("Please select a product, a denomination, and a file.");
            return;
        }

        setLoading(true);
        setStatusMessage("Parsing file and uploading codes...");

        try {
            const reader = new FileReader();
            reader.readAsText(file);

            reader.onload = async (event) => {
                const text = event.target.result;
                const codes = text.split('\n')
                    .map(line => line.trim())
                    .filter(line => line.length > 0);

                if (codes.length === 0) {
                    throw new Error("The file is empty or contains no valid codes.");
                }

                const [value, region] = selectedDenomination.split('|');

                const codesRef = collection(db, 'artifacts', __app_id, 'codes');
                let successfulUploads = 0;
                let failedUploads = 0;

                for (const code of codes) {
                    const newCodeRef = doc(codesRef);
                    try {
                        await setDoc(newCodeRef, {
                            productId: selectedProductId,
                            denominationValue: parseFloat(value),
                            denominationRegion: region, 
                            code: code,
                            status: 'available',
                            createdAt: serverTimestamp(),
                        });
                        successfulUploads++;
                    } catch (error) {
                        console.error(`Failed to upload code ${code}:`, error);
                        failedUploads++;
                    }
                }

                setStatusMessage(`Upload complete! Successfully uploaded ${successfulUploads} codes. ${failedUploads > 0 ? `(${failedUploads} failed uploads.)` : ''}`);

                setSelectedProductId('');
                setSelectedDenomination('');
                setFile(null);
                document.getElementById('code-file-input').value = null;

            };

            reader.onerror = (error) => {
                throw new Error("Error reading file: " + error.message);
            };

        } catch (error) {
            console.error("Upload failed:", error);
            setStatusMessage(`Upload failed: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="p-6 w-full">
            <h2 className="text-3xl font-bold text-white mb-6">Digital Code Inventory Management</h2>

            <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-6">

                <h3 className="text-xl font-semibold text-teal-400">1. Select Product & Denomination</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Product Selection */}
                    <div>
                        <label className="block text-gray-400 mb-1">Product</label>
                        <select
                            value={selectedProductId}
                            onChange={(e) => setSelectedProductId(e.target.value)}
                            className="w-full bg-gray-700 text-white p-3 rounded-lg focus:ring-teal-500 appearance-none"
                            required
                        >
                            <option value="" disabled>Choose Product</option>
                            {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Denomination/Value/Region Selection */}
                    <div>
                        <label className="block text-gray-400 mb-1">Denomination / Value / Region</label>
                        <select
                            value={selectedDenomination}
                            onChange={(e) => setSelectedDenomination(e.target.value)}
                            className="w-full bg-gray-700 text-white p-3 rounded-lg focus:ring-teal-500 appearance-none"
                            required
                            disabled={!selectedProduct}
                        >
                            <option value="" disabled>Choose Value and Region</option>
                            {selectedProduct?.values.map((v, index) => (
                                // Format: "Value|Region" for handling in submit function
                                <option
                                    key={`${selectedProduct.id}-${index}-${v.region}`}
                                    value={`${v.value}|${v.region}`}
                                >
                                    ${v.value} - {v.region}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <h3 className="text-xl font-semibold text-teal-400 pt-4 border-t border-gray-700">2. Upload Codes (.txt file)</h3>

                <input
                    type="file"
                    id="code-file-input"
                    accept=".txt"
                    onChange={handleFileChange}
                    className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600 transition-colors"
                    required
                    disabled={!selectedDenomination}
                />

                <p className="text-sm text-gray-400">
                    Upload a plain `.txt` file with one digital code per line.
                </p>

                <button
                    type="submit"
                    disabled={loading || !file || !selectedDenomination}
                    className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors shadow-lg disabled:opacity-50 mt-6"
                >
                    {loading ? 'Processing...' : 'Upload & Stock Codes'}
                </button>

                {statusMessage && (
                    <div className={`p-3 rounded-lg text-sm font-medium ${statusMessage.includes('Successfully') ? 'bg-green-800 text-green-200' : 'bg-red-800 text-red-200'}`}>
                        {statusMessage}
                    </div>
                )}
            </form>

            <CodeSummary />
        </div>
    );
};

// -------------------------------------------------------------
// CodeSummary Component
// -------------------------------------------------------------

const CodeSummary = () => {
    const { db } = useDb();
    const [summary, setSummary] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!db) return;
        setLoading(true);
        const codesRef = collection(db, 'artifacts', __app_id, 'codes');

        // Listen for all available codes
        const unsubscribe = onSnapshot(query(codesRef, where('status', '==', 'available')), (snapshot) => {
            const counts = {};
            snapshot.docs.forEach(doc => {
                const data = doc.data();
                // Grouping key now relies on three fields: ProductId, Value, and Region
                const key = `${data.productId}_${data.denominationValue}_${data.denominationRegion}`;
                counts[key] = (counts[key] || 0) + 1;
            });

            // Format for display
            const summaryList = Object.keys(counts).map(key => {
                const [productId, value, region] = key.split('_');
                return {
                    id: key,
                    productId,
                    value: parseFloat(value),
                    region,
                    count: counts[key]
                };
            }).sort((a, b) => (a.productId + a.region).localeCompare(b.productId + b.region));

            setSummary(summaryList);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [db]);

    return (
        <div className="mt-8">
            <h3 className="text-2xl font-bold text-white mb-4">Current Available Stock</h3>
            {loading ? (
                <p className="text-gray-500">Loading inventory summary...</p>
            ) : summary.length === 0 ? (
                <p className="text-gray-500 bg-gray-800 p-4 rounded-lg">No available codes in inventory.</p>
            ) : (
                <div className="space-y-2">
                    {summary.map(item => (
                        <div key={item.id} className="bg-gray-800 p-3 rounded-lg border border-gray-700 flex justify-between items-center">
                            <p className="text-white font-medium">
                                {item.productId} - {item.region} (${item.value})
                            </p>
                            <span className={`px-3 py-1 text-sm font-bold rounded-full ${item.count < 10 ? 'bg-red-700 text-white' : 'bg-green-700 text-white'}`}>
                                {item.count} in stock
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


// -------------------------------------------------------------
// InventoryTab (Main Container)
// -------------------------------------------------------------
const InventoryTab = () => {
    return <InventoryUploadForm />;
};

// -------------------------------------------------------------
// TicketDetails Component
// -------------------------------------------------------------
const TicketDetails = ({ ticket, onBack }) => {
    // Placeholder for now. This would handle status updates, replies, etc.

    return (
        <div className="p-6 w-full">
            <button
                onClick={onBack}
                className="mb-6 px-4 py-2 bg-gray-700 rounded text-white hover:bg-gray-600 flex items-center space-x-2 transition-colors"
            >
                <ArrowLeft size={18} />
                <span>Back to Ticket List</span>
            </button>

            <h2 className="text-3xl font-bold text-teal-400 mb-4">Ticket: {ticket.subject}</h2>

            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-4">
                <p className="text-gray-400">Status: <span className="font-bold capitalize text-yellow-300">{ticket.status}</span></p>
                <p className="text-gray-400">User ID: <span className="font-mono text-xs text-gray-500">{ticket.userId}</span></p>
                <p className="text-gray-400">Created At: {ticket.createdAt?.toDate()?.toLocaleDateString() || 'N/A'}</p>

                <div className="pt-4 border-t border-gray-700">
                    <p className="text-white font-semibold mb-2">Message:</p>
                    <p className="text-gray-300 whitespace-pre-wrap bg-gray-700 p-3 rounded-lg">{ticket.message}</p>
                </div>

                {/* Future: Add status update controls here */}
                <div className="pt-4 border-t border-gray-700">
                    <button className="bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 mr-3">Mark Resolved</button>
                    <button className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700">Reply / Update</button>
                </div>
            </div>
        </div>
    );
};

// -------------------------------------------------------------
// TicketList Component
// -------------------------------------------------------------

const TicketList = ({ onSelectTicket }) => {
    const { db } = useDb();
    const [tickets, setTickets] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('open'); // 'open', 'closed', 'all'
    const [loading, setLoading] = useState(true);
    const [statusMessage, setStatusMessage] = useState('');

    const statusMap = {
        'open': ['open', 'in-progress'],
        'closed': ['resolved', 'closed'],
        'all': ['open', 'in-progress', 'resolved', 'closed'],
    };

    useEffect(() => {
        if (!db) return;
        setLoading(true);
        setStatusMessage('');

        const fetchTickets = async () => {
            const ticketCollectionRef = collection(db, "artifacts", __app_id, "tickets");
            let finalQuery;
            let targetUserIds = [];

            if (searchTerm.trim() !== '') {
                // 1. Search for user ID by email
                const usersRef = collection(db, "artifacts", __app_id, "users");
                const userQuery = query(usersRef, where('email', '==', searchTerm.trim()));

                try {
                    const userSnap = await getDocs(userQuery);
                    targetUserIds = userSnap.docs.map(doc => doc.id);
                } catch (error) {
                    console.error("Error searching user:", error);
                    setStatusMessage(`Error searching for user email: ${error.message}`);
                    setLoading(false);
                    setTickets([]);
                    return;
                }

                if (targetUserIds.length === 0) {
                    setStatusMessage(`No user found with email: ${searchTerm.trim()}`);
                    setLoading(false);
                    setTickets([]);
                    return;
                }
            }

            // 2. Build the ticket query
            let queryConstraints = [];
            const allowedStatuses = statusMap[filterStatus];

            if (allowedStatuses.length > 0 && filterStatus !== 'all') {
                queryConstraints.push(where("status", "in", allowedStatuses));
            }

            if (targetUserIds.length > 0) {
                queryConstraints.push(where("userId", "==", targetUserIds[0]));
            }

            finalQuery = query(ticketCollectionRef, ...queryConstraints);


            // 3. Set up real-time listener
            const unsub = onSnapshot(finalQuery, (snap) => {
                const ticketList = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                setTickets(ticketList);
                setLoading(false);
                if (searchTerm.trim() !== '' && ticketList.length === 0) {
                    setStatusMessage(`User found, but they have no tickets matching status '${filterStatus}'.`);
                } else if (ticketList.length > 0) {
                    setStatusMessage('');
                }
            }, (error) => {
                console.error("Error fetching tickets:", error);
                setStatusMessage(`Error fetching tickets: ${error.message}`);
                setLoading(false);
            });

            return unsub;
        };

        let cleanup = fetchTickets();

        return () => {
            cleanup.then(unsub => unsub());
        }

    }, [db, searchTerm, filterStatus]);

    const getStatusColor = (status) => {
        switch (status) {
            case 'resolved':
            case 'closed': return 'bg-gray-600';
            case 'in-progress': return 'bg-blue-600';
            case 'open': return 'bg-red-600';
            default: return 'bg-gray-500';
        }
    };

    return (
        <div className="p-6 w-full">
            <h2 className="text-3xl font-bold text-white mb-6">Support Ticket Management</h2>

            {/* Controls: Search and Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="email"
                        placeholder="Search by user email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
                    />
                </div>
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="md:w-48 bg-gray-700 text-white p-3 rounded-lg focus:ring-teal-500 appearance-none"
                >
                    <option value="open">Open/In-Progress</option>
                    <option value="closed">Resolved/Closed</option>
                    <option value="all">All Tickets</option>
                </select>
            </div>

            {/* Status Message */}
            {statusMessage && (
                <div className="p-3 mb-4 rounded-lg bg-red-800 text-red-200 text-sm font-medium">
                    {statusMessage}
                </div>
            )}

            {/* List */}
            {loading ? (
                <p className="text-gray-500 text-center py-8">Loading tickets...</p>
            ) : tickets.length === 0 ? (
                <p className="text-gray-500 bg-gray-800 p-4 rounded-lg">No tickets found matching current criteria.</p>
            ) : (
                <div className="space-y-4">
                    {tickets.map((ticket) => (
                        <div
                            key={ticket.id}
                            onClick={() => onSelectTicket(ticket)}
                            className="bg-gray-800 p-4 rounded-lg border border-gray-700 cursor-pointer hover:bg-gray-700 transition-colors flex justify-between items-center"
                        >
                            <div>
                                <p className="text-white font-medium">{ticket.subject}</p>
                                <p className="text-gray-400 text-sm">
                                    User ID: <span className="font-mono text-xs">{ticket.userId}</span>
                                </p>
                            </div>
                            <div className="flex items-center space-x-4">
                                <span className={`px-3 py-1 text-xs font-bold text-white rounded-full capitalize ${getStatusColor(ticket.status)}`}>
                                    {ticket.status}
                                </span>
                                <ArrowLeft className="rotate-180 text-teal-400 w-5 h-5" />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


// -------------------------------------------------------------
// TicketsTab (Main Container)
// -------------------------------------------------------------
const TicketsTab = () => {
    const [selectedTicket, setSelectedTicket] = useState(null);

    if (selectedTicket) {
        return <TicketDetails ticket={selectedTicket} onBack={() => setSelectedTicket(null)} />;
    }

    return <TicketList onSelectTicket={setSelectedTicket} />;
};


// -------------------------------------------------------------
// ManualCodeForm Component (for OrderDetails)
// -------------------------------------------------------------
const ManualCodeForm = ({ item, orderId, onFulfill }) => {
    const [code, setCode] = useState('');
    const [type, setType] = useState('code'); // 'code' or 'fileContent'
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!code) return;
        setIsSubmitting(true);
        
        await onFulfill(item, code, type);

        setIsSubmitting(false);
    };

    return (
        <form onSubmit={handleSubmit} className="bg-gray-700 p-4 rounded-lg mt-3 space-y-3">
            <h4 className="text-sm font-bold text-yellow-400">Manual Fulfillment for {item.name}</h4>
            
            {/* Input Type Selector */}
            <div className="flex space-x-4">
                <label className="text-gray-300 flex items-center space-x-2">
                    <input 
                        type="radio" 
                        name="type" 
                        value="code" 
                        checked={type === 'code'} 
                        onChange={() => setType('code')} 
                        className="w-4 h-4 text-teal-500 bg-gray-800 border-gray-600 focus:ring-teal-500"
                    />
                    <span>Digital Key/Code</span>
                </label>
                <label className="text-gray-300 flex items-center space-x-2">
                    <input 
                        type="radio" 
                        name="type" 
                        value="fileContent" 
                        checked={type === 'fileContent'} 
                        onChange={() => setType('fileContent')} 
                        className="w-4 h-4 text-teal-500 bg-gray-800 border-gray-600 focus:ring-teal-500"
                    />
                    <span>Account Details (Text)</span>
                </label>
            </div>
            
            {/* Input Field */}
            {type === 'code' ? (
                <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Enter digital key/code here"
                    className="w-full bg-gray-600 text-white p-2 rounded-lg focus:ring-teal-500"
                    required
                />
            ) : (
                <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Enter full account details (login/password/instructions)"
                    className="w-full bg-gray-600 text-white p-2 rounded-lg focus:ring-teal-500"
                    rows="3"
                    required
                />
            )}
            
            <button
                type="submit"
                disabled={isSubmitting || !code}
                className="w-full bg-teal-500 text-gray-900 font-bold py-2 rounded-lg hover:bg-teal-600 disabled:opacity-50 transition"
            >
                {isSubmitting ? 'Sending...' : 'Manually Fulfill Item'}
            </button>
        </form>
    );
};


// -------------------------------------------------------------
// FulfillmentHandler (CORE LOGIC)
// -------------------------------------------------------------
const FulfillmentHandler = ({ order, onFulfillSuccess, onFulfillError }) => {
    const { db } = useDb();
    const [isProcessing, setIsProcessing] = useState(false);

    const isReady = order.status === 'Pending' || order.status === 'Sending';
    const requiresDigitalFulfillment = order.items?.some(item =>
        item.productId && item.value > 0
    );

    const runFulfillment = async () => {
        if (!db || !isReady) return;

        setIsProcessing(true);
        const codesRef = collection(db, 'artifacts', __app_id, 'codes');
        const orderRef = doc(db, 'artifacts', __app_id, 'orders', order.id);

        let updatedItems = [...order.items];
        let fulfillmentSuccessful = true;
        let missingItems = [];

        try {
            for (let i = 0; i < updatedItems.length; i++) {
                const item = updatedItems[i];
                const itemProductId = item.productId;
                const itemValue = item.value;
                const itemRegion = item.tag || 'Global'; 

                if (item.productCode || item.fileContent) continue;

                const codeQuery = query(
                    codesRef,
                    where('productId', '==', itemProductId),
                    where('denominationValue', '==', itemValue),
                    where('denominationRegion', '==', itemRegion),
                    where('status', '==', 'available'),
                    limit(1)
                );

                const codeSnapshot = await getDocs(codeQuery);

                if (codeSnapshot.empty) {
                    missingItems.push(`${item.name} (${itemRegion} $${itemValue})`);
                    fulfillmentSuccessful = false;
                    continue;
                }

                const codeDoc = codeSnapshot.docs[0];
                const codeData = codeDoc.data();

                updatedItems[i].productCode = codeData.code;

                await updateDoc(codeDoc.ref, {
                    status: 'used',
                    usedInOrderId: order.id,
                    usedAt: serverTimestamp(),
                });
            }

            if (fulfillmentSuccessful && missingItems.length === 0) {
                await updateDoc(orderRef, {
                    items: updatedItems,
                    status: 'Completed',
                    fulfilledAt: serverTimestamp(),
                });
                onFulfillSuccess('Order successfully fulfilled and completed! Inventory updated.');
            } else {
                await updateDoc(orderRef, {
                    items: updatedItems,
                    status: 'Sending', 
                });
                onFulfillError(`Fulfillment error: Could not find codes for: ${missingItems.join(', ')}. Order status remains 'Sending'.`);
            }

        } catch (error) {
            console.error("Fulfillment failed:", error);
            onFulfillError(`A fatal error occurred during fulfillment: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    if (!requiresDigitalFulfillment) {
        return (
            <p className="text-gray-500 bg-gray-900 p-3 rounded-lg border border-gray-700">
                Fulfillment not applicable: Order items do not contain digital product details (Value/Region).
            </p>
        );
    }

    return (
        <div className="pt-4 border-t border-gray-700">
            <button
                onClick={runFulfillment}
                disabled={!isReady || isProcessing}
                className={`w-full py-3 rounded-lg font-bold transition-colors shadow-md ${
                    isReady
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    }`}
            >
                {isProcessing ? 'Processing Fulfillment...' : 'Run Automated Fulfillment'}
            </button>
        </div>
    );
};


// -------------------------------------------------------------
// OrderDetails (Detail View Component)
// -------------------------------------------------------------
const OrderDetails = ({ order, onBack }) => {
    const { db } = useDb();
    const [userInfo, setUserInfo] = useState(null);
    const [fulfillmentStatus, setFulfillmentStatus] = useState({ message: '', type: '' });
    const [currentOrder, setCurrentOrder] = useState(order);

    useEffect(() => {
        if (!db || !order?.id) return;
        const orderRef = doc(db, 'artifacts', __app_id, 'orders', order.id);

        const unsubscribe = onSnapshot(orderRef, (docSnap) => {
            if (docSnap.exists()) {
                setCurrentOrder({ id: docSnap.id, ...docSnap.data() });
            }
        });
        return () => unsubscribe();
    }, [db, order]);

    useEffect(() => {
        if (!db || !currentOrder?.userId) return;

        const fetchUser = async () => {
            try {
                const userRef = doc(db, 'artifacts', __app_id, 'users', currentOrder.userId);
                const userSnap = await getDoc(userRef);
                setUserInfo(userSnap.exists() ? userSnap.data() : null);
            } catch (error) {
                console.error("Error fetching order user info:", error);
                setUserInfo(null);
            }
        };

        fetchUser();
    }, [db, currentOrder]);
    
    // 💥 Manual Fulfillment Handler for individual items
    const handleManualFulfillment = async (itemToFulfill, inputCode, type) => {
        const orderRef = doc(db, 'artifacts', __app_id, 'orders', order.id);
        
        let updatedItems = currentOrder.items.map(item => {
            if (item.id === itemToFulfill.id && item.value === itemToFulfill.value) {
                // Return the item with the fulfillment code added
                const updatedItem = { 
                    ...item, 
                    // Set the appropriate key to the new inputCode, or keep the existing value
                    productCode: type === 'code' ? inputCode : item.productCode,
                    fileContent: type === 'fileContent' ? inputCode : item.fileContent,
                };
                
                // Ensure no 'undefined' fields are passed to Firestore by explicitly setting the unused field to null/deleting it
                // We use delete here to keep the structure clean if the field was empty before.
                if (type === 'code') delete updatedItem.fileContent;
                if (type === 'fileContent') delete updatedItem.productCode;

                return updatedItem;
            }
            return item;
        });

        // Check if all items are now fulfilled
        const isFullyFulfilled = updatedItems.every(item => item.productCode || item.fileContent);
        const newStatus = isFullyFulfilled ? 'Completed' : 'Sending';

        try {
            // Update the Firestore order document
            await updateDoc(orderRef, {
                items: updatedItems,
                status: newStatus,
                updatedAt: serverTimestamp(),
                ...(isFullyFulfilled && { fulfilledAt: serverTimestamp() })
            });

            setFulfillmentStatus({ 
                message: `Item fulfilled successfully. Order status set to '${newStatus}'.`, 
                type: 'success' 
            });

        } catch (error) {
            console.error("Manual fulfillment error:", error);
            setFulfillmentStatus({ 
                message: `Failed to update order: ${error.message}`, 
                type: 'error' 
            });
        }
    };


    const isCodeProduct = (item) => item.productCode || item.fileContent;

    const statusColor = (status) => {
        switch (status) {
            case 'Completed': return 'text-green-400';
            case 'Sending': return 'text-blue-400';
            case 'Pending': return 'text-yellow-400';
            case 'Refunded': return 'text-red-400';
            default: return 'text-gray-400';
        }
    };

    return (
        <div className="p-6 w-full">
            <button
                onClick={onBack}
                className="mb-6 px-4 py-2 bg-gray-700 rounded text-white hover:bg-gray-600 flex items-center space-x-2 transition-colors"
            >
                <ArrowLeft size={18} />
                <span>Back to Orders List</span>
            </button>

            <h2 className="text-3xl font-bold text-teal-400 mb-4">Order Details: {currentOrder.id}</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {/* Order Summary Card */}
                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 md:col-span-1 space-y-2">
                    <h3 className="text-xl font-semibold text-white">Order Summary</h3>
                    <p className="text-gray-400">Status: <span className={`font-bold ${statusColor(currentOrder.status)}`}>{currentOrder.status}</span></p>
                    <p className="text-gray-400">Total: <span className="font-bold text-green-400">${currentOrder.amount || currentOrder.paymentInfo?.total}</span></p>
                    <p className="text-gray-400 text-sm">Date: {(currentOrder.createdAt?.toDate()?.toLocaleDateString() || 'N/A')}</p>
                </div>

                {/* User Info Card */}
                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 md:col-span-2 space-y-2">
                    <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
                        <Users size={20} />
                        <span>User Information (UID: {currentOrder.userId})</span>
                    </h3>
                    {userInfo ? (
                        <>
                            <p className="text-gray-400">Email: <span className="text-teal-300">{userInfo.email}</span></p>
                            <p className="text-gray-400">Role: <span className="capitalize">{userInfo.role || 'user'}</span></p>
                            <p className="text-gray-400">Name: {userInfo.name || 'N/A'}</p>
                        </>
                    ) : (
                        <p className="text-red-400">User profile not found in database.</p>
                    )}
                </div>
            </div>

            {/* Fulfillment Status Message */}
            {fulfillmentStatus.message && (
                <div className={`p-4 mb-4 rounded-lg text-sm font-medium ${fulfillmentStatus.type === 'success' ? 'bg-green-800 text-green-200' : 'bg-red-800 text-red-200'}`}>
                    {fulfillmentStatus.message}
                </div>
            )}

            {/* Run Fulfillment Control */}
            <FulfillmentHandler
                order={currentOrder}
                onFulfillSuccess={(msg) => setFulfillmentStatus({ message: msg, type: 'success' })}
                onFulfillError={(msg) => setFulfillmentStatus({ message: msg, type: 'error' })}
            />

            {/* Product Items and Digital Codes */}
            <h3 className="text-2xl font-semibold text-white mt-6 mb-3">Product Fulfillment</h3>
            <div className="space-y-4">
                {currentOrder.items?.map((item, index) => {
                    const isFulfilled = item.productCode || item.fileContent;
                    
                    return (
                        <div key={index} className="bg-gray-700 p-4 rounded-lg border border-gray-600">
                            <p className="text-lg font-medium text-white">
                                {item.name} (${item.value}) (x{item.quantity})
                            </p>
                            <p className="text-sm text-gray-400">Region: {item.tag || 'Global'}</p>

                            {/* Fulfillment Status Area */}
                            <div className={`mt-2 p-3 rounded-lg ${isFulfilled ? 'bg-gray-900' : 'bg-red-900/30 border border-red-700'}`}>
                                <p className="text-sm font-semibold text-red-400">
                                    {isFulfilled ? 'Digital Key/Account:' : 'Awaiting Fulfillment!'}
                                </p>

                                {item.productCode && (
                                    <p className="font-mono text-lg text-green-400 break-all">Code: {item.productCode}</p>
                                )}

                                {item.fileContent && (
                                    <div className="space-y-1">
                                        <p className="text-sm text-yellow-400">Account Details:</p>
                                        <pre className="font-mono text-sm text-white bg-gray-800 p-2 rounded break-all">
                                            {item.fileContent}
                                        </pre>
                                    </div>
                                )}

                                {/* Manual Fulfillment Form */}
                                {!isFulfilled && (
                                    <ManualCodeForm 
                                        item={item} 
                                        orderId={currentOrder.id}
                                        onFulfill={handleManualFulfillment} 
                                    />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


// -------------------------------------------------------------
// OrdersTab (Lists All Orders)
// -------------------------------------------------------------
const OrdersTab = ({ onSelectOrder }) => {
    const { db } = useDb();
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        if (!db) return;
        const ordersRef = collection(db, "artifacts", __app_id, "orders");

        const unsub = onSnapshot(ordersRef, (snap) => {
            setOrders(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsub();
    }, [db]);

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'bg-green-600';
            case 'Pending': return 'bg-yellow-600';
            case 'Sending': return 'bg-blue-600';
            case 'Refunded': return 'bg-red-600';
            default: return 'bg-gray-500';
        }
    };

    return (
        <div className="p-6 w-full">
            <h2 className="text-3xl font-bold text-white mb-6">Order Management</h2>
            {orders.length === 0 ? (
                <p className="text-gray-500 bg-gray-800 p-4 rounded-lg">No orders found.</p>
            ) : (
                <div className="space-y-4">
                    {orders.map((order) => (
                        <div
                            key={order.id}
                            onClick={() => onSelectOrder(order)} // CRITICAL: Pass the full order object for detail view
                            className="bg-gray-800 p-4 rounded-lg border border-gray-700 cursor-pointer hover:bg-gray-700 transition-colors flex justify-between items-center"
                        >
                            <div>
                                <p className="text-white font-medium">Order ID: <span className="font-mono text-sm text-teal-300">{order.id}</span></p>
                                <p className="text-gray-400 text-sm">User: {order.userId}</p>
                            </div>
                            <div className="flex items-center space-x-4">
                                <span className={`px-3 py-1 text-xs font-bold text-white rounded-full ${getStatusColor(order.status)}`}>
                                    {order.status}
                                </span>
                                <p className="text-lg font-semibold text-white">${order.amount || order.paymentInfo?.total || 'N/A'}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


// -------------------------------------------------------------
// UsersTab (Lists Users)
// -------------------------------------------------------------
const UsersTab = ({ onSelectUser }) => {
    const { db } = useDb();
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (!db) return;
        const usersRef = collection(db, "artifacts", __app_id, "users");

        const unsub = onSnapshot(usersRef, (snap) => {
            setUsers(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsub();
    }, [db]);

    const filteredUsers = users.filter(user =>
        user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-6 w-full">
            <h2 className="text-3xl font-bold text-white mb-6">User Accounts</h2>

            <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search users by email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
                />
            </div>

            {filteredUsers.length === 0 && searchTerm !== '' ? (
                <p className="text-gray-500">No users found matching "{searchTerm}".</p>
            ) : filteredUsers.length === 0 && searchTerm === '' ? (
                <p className="text-gray-500">No users found.</p>
            ) : (
                <ul className="space-y-2">
                    {filteredUsers.map((u) => (
                        <li
                            key={u.id}
                            onClick={() => onSelectUser(u)}
                            className="bg-gray-800 p-4 rounded-lg border border-gray-700 cursor-pointer hover:bg-gray-700 transition-colors flex justify-between items-center"
                        >
                            <div>
                                <p className="text-white font-medium">{u.email}</p>
                                <p className="text-gray-400 text-sm">Role: {u.role || 'user'}</p>
                            </div>
                            <ArrowLeft className="rotate-180 text-teal-400 w-5 h-5" />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

// -------------------------------------------------------------
// UserDetails (User Detail View)
// -------------------------------------------------------------
const UserDetails = ({ user: selectedUser, onBack }) => {
    const { db } = useDb();
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        if (!db || !selectedUser) return;

        const ordersRef = query(
            collection(db, "artifacts", __app_id, "orders"),
            where("userId", "==", selectedUser.id)
        );
        const unsub = onSnapshot(ordersRef, (snap) => {
            setOrders(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsub();
    }, [db, selectedUser]);

    return (
        <div className="p-6 w-full">
            <button
                onClick={onBack}
                className="mb-4 px-4 py-2 bg-gray-700 rounded text-white hover:bg-gray-600 flex items-center space-x-2 transition-colors"
            >
                <ArrowLeft size={18} />
                <span>Back to Users</span>
            </button>

            {/* User Info */}
            <h2 className="text-3xl font-bold text-white mb-4">
                {selectedUser.name || "User Details"}
            </h2>
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 mb-6 space-y-2">
                <p className="text-gray-300">Email: <span className="font-medium text-teal-400">{selectedUser.email}</span></p>
                <p className="text-gray-300">User ID: <span className="font-mono text-gray-500 text-xs">{selectedUser.id}</span></p>
                <p className="text-gray-300">Role: <span className="font-semibold capitalize text-yellow-300">{selectedUser.role || 'user'}</span></p>

                <p className="text-gray-400 pt-2 border-t border-gray-700">Orders Total: {orders.length}</p>
            </div>

            {/* Orders List */}
            <h3 className="text-2xl font-semibold text-white mb-3">Order History</h3>
            {orders.length === 0 ? (
                <p className="text-gray-500 bg-gray-800 p-4 rounded-lg">No orders found for this user.</p>
            ) : (
                <ul className="space-y-3">
                    {orders.map((order) => (
                        <li
                            key={order.id}
                            className="bg-gray-800 p-4 rounded-lg border border-gray-700"
                        >
                            <p className="text-white font-medium">Order ID: {order.id}</p>
                            <p className="text-gray-400">Status: {order.status}</p>
                            <p className="text-gray-400">
                                Amount: {order.amount || "N/A"}
                            </p>

                            {/* Checkout Info inside Order */}
                            {order.checkoutInfo && (
                                <div className="mt-2 p-3 bg-gray-900 rounded-lg">
                                    <p className="text-sm text-gray-300 font-semibold">
                                        Checkout Information:
                                    </p>
                                    <p className="text-gray-400 text-sm">Name: {order.checkoutInfo.name || 'N/A'}</p>
                                    <p className="text-gray-400 text-sm">Email: {order.checkoutInfo.email || 'N/A'}</p>
                                    <p className="text-gray-400 text-sm">Address: {order.checkoutInfo.address || 'N/A'}</p>
                                    <p className="text-gray-400 text-sm">Phone: {order.checkoutInfo.phone || 'N/A'}</p>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

// -------------------------------------------------------------
// AdminPage (Main Export)
// -------------------------------------------------------------
const AdminPage = () => {
    const { user } = useAuth();
    const router = useRouter();
    const isAdmin = useIsAdmin(user);
    const [activeTab, setActiveTab] = useState("Dashboard");
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [productFormView, setProductFormView] = useState('list'); // 'list', 'add', 'edit'

    useEffect(() => {
        if (user === null) {
            router.push("/login");
        } else if (isAdmin === false) {
            router.push("/");
        }
    }, [user, isAdmin, router]);

    const resetProductView = () => {
        setSelectedProduct(null);
        setProductFormView('list');
    };

    const renderTabContent = () => {
        if (activeTab === "Users") {
            if (selectedUser) {
                return <UserDetails user={selectedUser} onBack={() => setSelectedUser(null)} />;
            }
            return <UsersTab onSelectUser={setSelectedUser} />;
        }

        if (activeTab === "Orders") {
            if (selectedOrder) {
                return <OrderDetails order={selectedOrder} onBack={() => setSelectedOrder(null)} />;
            }
            return <OrdersTab onSelectOrder={setSelectedOrder} />;
        }

        if (activeTab === "Categories") {
            return <CategoriesTab />;
        }

        if (activeTab === "Inventory") {
            return <InventoryTab />;
        }

        if (activeTab === "Tickets") {
            return <TicketsTab />;
        }

        if (activeTab === "Products") {
            if (productFormView === 'add' || productFormView === 'edit') {
                const initialData = productFormView === 'edit' 
                    ? selectedProduct 
                    : { id: '', name: '', tag: 'Global', image: '', isGame: false, categoryId: '', description: '', values: [{ value: 0, price: 0, cryptoPrice: 0, region: 'Global' }] };
                
                return <ProductForm
                    initialProduct={initialData}
                    onSave={resetProductView}
                    onCancel={resetProductView}
                />;
            }
            return <ProductList onAddProduct={() => setProductFormView('add')} onEditProduct={(p) => { setSelectedProduct(p); setProductFormView('edit'); }} />;
        }

        if (activeTab === "Dashboard") {
            return <DashboardTab />;
        }

        return (
            <div className="p-6 w-full text-center text-gray-500">
                Select a tab from the sidebar.
            </div>
        );
    };

    if (!user || isAdmin === null) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-950 text-white">
                Loading Admin Panel...
            </div>
        );
    }

    if (isAdmin) {
        return (
            <div className="flex bg-gray-950 min-h-screen">
                <Sidebar
                    activeTab={activeTab}
                    onTabChange={(tab) => {
                        setActiveTab(tab);
                        setSelectedUser(null);
                        setSelectedOrder(null);
                        setProductFormView('list');
                    }}
                />
                <main className="flex-grow p-6">
                    {renderTabContent()}
                </main>
            </div>
        );
    }

    return null;
};

export default AdminPage;