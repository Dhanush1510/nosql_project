// Importing React components
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { mockProducts } from '../data/mockProducts';
import { Product } from '../types';

// Setting functionality of page based on whether the actions are performed online/offline
const HomePage: React.FC = () => {
  const { logout, user } = useAuth();
  const { addToCart, cartItems } = useCart();
  const navigate = useNavigate();
  const [products] = useState<Product[]>(mockProducts);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Sync cart when coming back online
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleAddToCart = (product: Product) => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
      selectedOptions: {}
    });

    // Show temporary feedback using state instead of DOM manipulation
    setNotification('Added to cart!');
    setTimeout(() => {
      setNotification(null);
    }, 2000);
  };

// Defining the page
  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-sky-500">
      {/* Notification */}
      {notification && (
        <div className="fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform transition-all duration-300">
          {notification}
        </div>
      )}

      {/* Navigation Bar */}
      <nav className="bg-black bg-opacity-20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex space-x-8">
              <Link to="/home" className="text-white hover:text-sky-300 transition-colors duration-300">
                Home
              </Link>
              <a href="#products" className="text-white hover:text-sky-300 transition-colors duration-300">
                Products
              </a>
              <a href="#about" className="text-white hover:text-sky-300 transition-colors duration-300">
                About
              </a>
              <a href="#contact" className="text-white hover:text-sky-300 transition-colors duration-300">
                Contact
              </a>
            </div>
            <div className="flex items-center space-x-4">
              {!isOnline && (
                <span className="bg-red-500 text-white px-2 py-1 rounded text-sm">
                  Offline Mode
                </span>
              )}
              <Link
                to="/cart"
                className="relative text-white hover:text-sky-300 transition-colors duration-300 flex items-center"
              >
                <ShoppingCart className="h-6 w-6" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {cartItems.length}
                  </span>
                )}
              </Link>
              <span className="text-white">Welcome, {user?.username}</span>
              <button
                onClick={handleLogout}
                className="bg-black text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors duration-300"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="text-center py-16">
        <h1 className="text-6xl font-bold text-white mb-4" style={{ fontFamily: 'Arial, sans-serif' }}>
          ShopHeal
        </h1>
        <p className="text-xl text-white opacity-90">
          Self-Healing E-commerce Experience
        </p>
      </div>

      {/* Products Section */}
      <div id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-3xl font-bold text-white text-center mb-12">
          Featured Products
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {products.map((product) => (
            <div key={product.id} className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6 hover:bg-opacity-20 transition-all duration-300">
              <Link to={`/product/${product.id}`}>
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-48 object-cover rounded-lg mb-4 hover:scale-105 transition-transform duration-300"
                />
              </Link>
              
              <h3 className="text-lg font-bold text-white mb-2">
                {product.name}
              </h3>
              
              <p className="text-sky-300 text-xl font-semibold mb-2">
                ${product.price}
              </p>
              
              <p className="text-white text-sm opacity-90 mb-4 line-clamp-2">
                {product.description}
              </p>
              
              <button
                onClick={() => handleAddToCart(product)}
                className="w-full bg-black text-white py-2 px-4 rounded hover:bg-blue-600 transition-colors duration-300 font-semibold"
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-black bg-opacity-30 text-white text-center py-8">
        <p className="opacity-90">
          © 2025 ShopHeal - Self-Healing E-commerce Platform
        </p>
      </footer>
    </div>
  );
};

export default HomePage;  // Displaying the page