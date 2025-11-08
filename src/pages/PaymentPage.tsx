import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CheckCircle, ArrowLeft, ShoppingCart } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { CustomerDetails } from '../types';
import { apiRequest, API_ENDPOINTS } from '../config/api';

const PaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const { cartItems, getTotalPrice, clearCart } = useCart();
  const { user, logout } = useAuth();
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const details = localStorage.getItem('customerDetails');
    if (details) {
      setCustomerDetails(JSON.parse(details));
    }
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleGoBack = () => {
    navigate('/customer-details');
  };

  const handlePayment = async () => {
    setIsLoading(true);

    try {
      // Get orderId from localStorage
      const orderId = localStorage.getItem('currentOrderId');
      if (!orderId) {
        alert('Order not found. Please go back to cart and try again.');
        navigate('/cart');
        return;
      }

      // Prepare payment data
      const paymentData = {
        orderId,
        paymentMethod: 'credit_card' // Default payment method, can be made dynamic later
      };

      // Call backend API to process payment
      const response = await apiRequest(API_ENDPOINTS.PROCESS_PAYMENT, {
        method: 'POST',
        body: JSON.stringify(paymentData)
      });

      // Save order to localStorage for offline functionality (optional)
      const order = {
        id: orderId,
        items: cartItems,
        customerDetails,
        totalAmount: getTotalPrice(),
        status: 'completed',
        createdAt: new Date(),
        transactionId: response.orderDetails.transactionId
      };

      localStorage.setItem('lastOrder', JSON.stringify(order));

      // Clear cart after successful payment
      clearCart();

      // Clear stored orderId and customer details
      localStorage.removeItem('currentOrderId');
      localStorage.removeItem('customerDetails');

      setShowSuccess(true);

      // Redirect to home after 3 seconds
      setTimeout(() => {
        navigate('/home');
      }, 3000);

    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-xl p-8 text-center max-w-md">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Order Placed Successfully!
          </h2>
          <p className="text-gray-600 mb-4">
            Thank you for your purchase. You will be redirected to the home page shortly.
          </p>
          <div className="animate-pulse bg-green-100 text-green-800 px-4 py-2 rounded-lg">
            Redirecting...
          </div>
        </div>
      </div>
    );
  }

  if (!customerDetails || cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center">
        <div className="text-white text-xl">No order details found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 p-4">
      {/* Navigation Bar */}
      <nav className="bg-black bg-opacity-20 backdrop-blur-sm fixed top-0 left-0 right-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <button
                onClick={handleGoBack}
                className="text-white hover:text-sky-300 transition-colors duration-300 flex items-center"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Back to Details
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

      <div className="pt-20">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-white text-center mb-8" style={{ fontFamily: 'Arial, sans-serif' }}>
          Payment Page
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Section - Product and Customer Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Product Details */}
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
              <h2 className="text-xl font-bold text-white mb-4">Order Details</h2>
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center space-x-4 mb-4 p-4 bg-white bg-opacity-20 rounded-lg">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                    <p className="text-sky-300">${item.price} x {item.quantity}</p>
                    {Object.entries(item.selectedOptions).map(([key, value]) => (
                      <p key={key} className="text-white text-sm opacity-80">
                        {key}: {value}
                      </p>
                    ))}
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-white">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Customer Details Summary */}
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6">
              <h2 className="text-xl font-bold text-white mb-4">Shipping Details</h2>
              <div className="bg-white bg-opacity-20 rounded-lg p-4 space-y-2">
                <p className="text-white"><span className="font-semibold">Name:</span> {customerDetails.name}</p>
                <p className="text-white"><span className="font-semibold">Phone:</span> {customerDetails.phone}</p>
                <p className="text-white"><span className="font-semibold">Email:</span> {customerDetails.email}</p>
                <p className="text-white">
                  <span className="font-semibold">Address:</span> {customerDetails.address}
                  {customerDetails.landmark && `, ${customerDetails.landmark}`}
                </p>
                <p className="text-white">
                  <span className="font-semibold">Location:</span> {customerDetails.city}, {customerDetails.state} - {customerDetails.zipCode}
                </p>
              </div>
            </div>
          </div>

          {/* Right Section - Payment */}
          <div className="lg:col-span-1">
            <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-6 sticky top-4">
              <h2 className="text-xl font-bold text-white mb-6 text-center">Payment Summary</h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-white">
                  <span>Subtotal:</span>
                  <span>${getTotalPrice().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Shipping:</span>
                  <span>$5.99</span>
                </div>
                <div className="flex justify-between text-white">
                  <span>Tax:</span>
                  <span>${(getTotalPrice() * 0.1).toFixed(2)}</span>
                </div>
                <hr className="border-white border-opacity-30" />
                <div className="flex justify-between text-white text-xl font-bold">
                  <span>Total Amount:</span>
                  <span>${(getTotalPrice() + 5.99 + (getTotalPrice() * 0.1)).toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handlePayment}
                disabled={isLoading}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Processing...
                  </div>
                ) : (
                  'Pay Now'
                )}
              </button>

              <div className="mt-4 text-center">
                <p className="text-white text-sm opacity-80">
                  Secure payment powered by self-healing technology
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default PaymentPage;