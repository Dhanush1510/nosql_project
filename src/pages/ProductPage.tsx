import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, ArrowLeft, ShoppingCart } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { mockProducts } from '../data/mockProducts';
import { Product } from '../types';

const ProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, cartItems } = useCart();
  const { user, logout } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    const foundProduct = mockProducts.find(p => p.id === id);
    if (foundProduct) {
      setProduct(foundProduct);
    }
  }, [id]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleGoBack = () => {
    navigate('/home');
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleOptionSelect = (category: string, value: string) => {
    setSelectedOptions(prev => ({
      ...prev,
      [category]: value
    }));
  };

  const handleOrderNow = () => {
    if (!product) return;

    // Add to cart with selected options
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || product.image,
      quantity: 1,
      selectedOptions
    });

    // Show success notification using state instead of DOM manipulation
    setNotification('Added to cart! Redirecting to cart...');

    // Navigate to cart page after brief delay
    setTimeout(() => {
      navigate('/cart');
    }, 1500);
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center">
        {/* Navigation Bar */}
        <nav className="bg-black bg-opacity-20 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-8">
                <button
                  onClick={handleGoBack}
                  className="text-white hover:text-sky-300 transition-colors duration-300 flex items-center"
                >
                  <ArrowLeft className="h-5 w-5 mr-2" />
                  Back to Home
                </button>
              </div>
              <div className="flex items-center space-x-4">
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

        <div className="text-white text-xl">Product not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-sky-500">
      {/* Notification */}
      {notification && (
        <div className="fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transform transition-all duration-300">
          {notification}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Product Name Header */}
        <h1 className="text-4xl font-bold text-white mb-8" style={{ fontFamily: 'Arial, sans-serif' }}>
          {product.name}
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Left Section - Images */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg p-4">
              <img
                src={product.images[selectedImageIndex]}
                alt={product.name}
                className="w-full h-96 object-cover rounded-lg"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              {product.images.map((image: string, index: number) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`bg-white rounded-lg p-2 transition-all duration-300 ${
                    selectedImageIndex === index ? 'ring-2 ring-sky-500' : 'hover:ring-1 ring-gray-300'
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    className="w-full h-20 object-cover rounded"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right Section - Details */}
          <div className="space-y-6">
            {/* Price */}
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
              <p className="text-3xl font-bold text-sky-300 mb-2">
                ${product.price}
              </p>
              <p className="text-white opacity-90">
                {product.description}
              </p>
            </div>

            {/* Product Options */}
            <div className="space-y-4">
              {product.options.map((option) => (
                <div key={option.name} className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-4">
                  <button
                    onClick={() => toggleSection(option.name)}
                    className="flex justify-between items-center w-full text-left"
                  >
                    <span className="text-lg font-semibold text-white">
                      {option.name}
                    </span>
                    {expandedSections[option.name] ? (
                      <ChevronUp className="h-5 w-5 text-white" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-white" />
                    )}
                  </button>

                  {expandedSections[option.name] && (
                    <div className="mt-4 space-y-2">
                      {option.values.map((value: string) => (
                        <button
                          key={value}
                          onClick={() => handleOptionSelect(option.name, value)}
                          className={`block w-full text-left px-3 py-2 rounded-md transition-colors duration-300 ${
                            selectedOptions[option.name] === value
                              ? 'bg-sky-500 text-white'
                              : 'bg-white bg-opacity-20 text-white hover:bg-opacity-30'
                          }`}
                        >
                          <span className="text-sm">{value}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Order Now Button */}
            <button
              onClick={handleOrderNow}
              className="w-full bg-orange-500 text-black font-bold py-4 px-6 rounded-lg hover:bg-orange-600 transition-colors duration-300 text-lg"
            >
              Order Now
            </button>

            {/* Specifications */}
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Specifications</h3>
              <div className="space-y-2">
                {product.specifications?.map((spec) => (
                  <div key={spec.name} className="flex justify-between">
                    <span className="text-white opacity-90">{spec.name}:</span>
                    <span className="text-white font-semibold">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPage;