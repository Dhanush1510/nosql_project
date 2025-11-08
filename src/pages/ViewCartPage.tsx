import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest, API_ENDPOINTS } from '../config/api';

const ViewCartPage: React.FC = () => {
  const navigate = useNavigate();
  const { cartItems, removeFromCart, updateQuantity, getTotalPrice, clearCart } = useCart();
  const { user, logout } = useAuth();
  const [isInitiatingOrder, setIsInitiatingOrder] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleQuantityChange = (id: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(id);
    } else {
      updateQuantity(id, newQuantity);
    }
  };

  const handleProceedToCheckout = async () => {
    if (cartItems.length === 0) {
      alert('Your cart is empty. Please add some items first.');
      return;
    }

    setIsInitiatingOrder(true);

    try {
      // Prepare order data
      const orderData = {
        products: cartItems.map(item => ({
          productId: item.id,
          productName: item.name,
          price: item.price,
          quantity: item.quantity,
          selectedOptions: item.selectedOptions,
          image: item.image
        })),
        totalAmount: getTotalPrice()
      };

      // Call backend to initiate order
      const response = await apiRequest(API_ENDPOINTS.INITIATE_ORDER, {
        method: 'POST',
        body: JSON.stringify(orderData)
      });

      // Store orderId in localStorage for use in subsequent pages
      localStorage.setItem('currentOrderId', response.orderId);

      // Navigate to customer details page
      navigate('/customer-details');
    } catch (error) {
      console.error('Error initiating order:', error);
      alert('Failed to initiate order. Please try again.');
    } finally {
      setIsInitiatingOrder(false);
    }
  };

  const handleContinueShopping = () => {
    navigate('/home');
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black to-sky-500">
        {/* Navigation Bar */}
        <nav className="bg-black bg-opacity-20 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-8">
                <button
                  onClick={handleContinueShopping}
                  className="text-white hover:text-sky-300 transition-colors duration-300 flex items-center"
                >
                  <ArrowLeft className="h-5 w-5 mr-2" />
                  Back to Shopping
                </button>
              </div>
              <div className="flex items-center space-x-4">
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

        {/* Empty Cart */}
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-12 text-center max-w-md">
            <ShoppingBag className="h-24 w-24 text-white opacity-50 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-white mb-4">Your Cart is Empty</h2>
            <p className="text-white opacity-90 mb-8">
              Looks like you haven't added any items to your cart yet.
            </p>
            <button
              onClick={handleContinueShopping}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 transform hover:scale-105"
            >
              Start Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-sky-500">
      {/* Navigation Bar */}
      <nav className="bg-black bg-opacity-20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <button
                onClick={handleContinueShopping}
                className="text-white hover:text-sky-300 transition-colors duration-300 flex items-center"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Continue Shopping
              </button>
            </div>
            <div className="flex items-center space-x-4">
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold text-white text-center mb-8" style={{ fontFamily: 'Arial, sans-serif' }}>
          Shopping Cart
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Section - Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">
                  Cart Items ({cartItems.length})
                </h2>
                <button
                  onClick={clearCart}
                  className="text-red-400 hover:text-red-300 transition-colors duration-300 flex items-center"
                >
                  <Trash2 className="h-5 w-5 mr-2" />
                  Clear Cart
                </button>
              </div>

              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="bg-white bg-opacity-20 rounded-lg p-6 hover:bg-opacity-30 transition-all duration-300">
                    <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
                      {/* Product Image */}
                      <div className="flex-shrink-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-24 h-24 object-cover rounded-lg shadow-md"
                        />
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-white mb-2 truncate">
                          {item.name}
                        </h3>
                        <p className="text-sky-300 text-xl font-semibold mb-2">
                          ${item.price}
                        </p>
                        
                        {/* Selected Options */}
                        {Object.entries(item.selectedOptions).length > 0 && (
                          <div className="space-y-1 mb-3">
                            {Object.entries(item.selectedOptions).map(([key, value]) => (
                              <p key={key} className="text-white text-sm opacity-80">
                                <span className="font-medium">{key}:</span> {value}
                              </p>
                            ))}
                          </div>
                        )}

                        {/* Quantity Controls */}
                        <div className="flex items-center space-x-3">
                          <span className="text-white font-medium">Quantity:</span>
                          <div className="flex items-center bg-white bg-opacity-20 rounded-lg">
                            <button
                              onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                              className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-l-lg transition-colors duration-300"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="px-4 py-2 text-white font-semibold min-w-[3rem] text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                              className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-r-lg transition-colors duration-300"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Price and Remove */}
                      <div className="flex flex-col items-end space-y-3">
                        <div className="text-right">
                          <p className="text-white text-sm opacity-80">Subtotal</p>
                          <p className="text-2xl font-bold text-white">
                            ${(item.price * item.quantity).toFixed(2)}
                          </p>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-400 hover:text-red-300 transition-colors duration-300 flex items-center"
                        >
                          <Trash2 className="h-5 w-5 mr-1" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Section - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6 sticky top-4">
              <h2 className="text-2xl font-bold text-white mb-6 text-center">
                Order Summary
              </h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-white">
                  <span>Items ({cartItems.length}):</span>
                  <span>${getTotalPrice().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Shipping:</span>
                  <span>$5.99</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Tax (10%):</span>
                  <span>${(getTotalPrice() * 0.1).toFixed(2)}</span>
                </div>
                <hr className="border-white border-opacity-30" />
                <div className="flex justify-between text-white text-xl font-bold">
                  <span>Total:</span>
                  <span>${(getTotalPrice() + 5.99 + (getTotalPrice() * 0.1)).toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleProceedToCheckout}
                  disabled={isInitiatingOrder}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-4 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
                >
                  {isInitiatingOrder ? 'Initiating Order...' : 'Proceed to Checkout'}
                </button>
                
                <button
                  onClick={handleContinueShopping}
                  className="w-full bg-black hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-300"
                >
                  Continue Shopping
                </button>
              </div>

              <div className="mt-6 text-center">
                <p className="text-white text-sm opacity-80">
                  🔒 Secure checkout with offline-first technology
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewCartPage;