import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';   // React-Routing: linking each pages using react package
import { ArrowLeft, ShoppingCart } from 'lucide-react';  // Icons used
import { useAuth } from '../contexts/AuthContext';   // current user and logout function
import { useCart } from '../contexts/CartContext';  // current cart status is shown
import { apiRequest, API_ENDPOINTS } from '../config/api';  // API calls

interface CustomerDetails {   // Initialising customer details
  name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  zipCode: string;
}

const CustomerDetailsPage: React.FC = () => {
  const navigate = useNavigate();  // lets us change pages
  const { user, logout } = useAuth();   // user details
  const { cartItems } = useCart();   // cart details
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>({   // customer details
    name: '',
    phone: '',
    email: '',
    address: '',
    landmark: '',
    city: '',
    state: '',
    zipCode: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const requiredFields: (keyof CustomerDetails)[] = ['name', 'phone', 'email', 'address', 'city', 'state', 'zipCode'];

    requiredFields.forEach(field => {
      if (!customerDetails[field].trim()) {
        newErrors[field] = 'This field is required';
      }
    });

    // Name validation - minimum 2 characters
    if (customerDetails.name && customerDetails.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    // Address validation - minimum 10 characters
    if (customerDetails.address && customerDetails.address.trim().length < 10) {
      newErrors.address = 'Address must be at least 10 characters';
    }

    // City validation - minimum 2 characters
    if (customerDetails.city && customerDetails.city.trim().length < 2) {
      newErrors.city = 'City must be at least 2 characters';
    }

    // State validation - minimum 2 characters
    if (customerDetails.state && customerDetails.state.trim().length < 2) {
      newErrors.state = 'State must be at least 2 characters';
    }

    // Email validation
    if (customerDetails.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerDetails.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone validation - valid mobile phone format
    if (customerDetails.phone && !/^\+?[1-9]\d{1,14}$/.test(customerDetails.phone.replace(/\D/g, ''))) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    // ZipCode validation - valid postal code
    if (customerDetails.zipCode && !/^\d{5,6}$/.test(customerDetails.zipCode.replace(/\D/g, ''))) {
      newErrors.zipCode = 'Please enter a valid ZIP code (5-6 digits)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof CustomerDetails, value: string) => {
    setCustomerDetails(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleGoBack = () => {
    navigate('/cart');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      alert('Please fill in all required fields correctly.');
      return;
    }

    setIsLoading(true);

    try {
      // Get orderId from localStorage (set during checkout)
      const orderId = localStorage.getItem('currentOrderId');
      if (!orderId) {
        alert('Order not found. Please go back to cart and try again.');
        navigate('/cart');
        return;
      }

      // Prepare customer details data
      const customerData = {
        orderId,
        name: customerDetails.name,
        phone: customerDetails.phone,
        email: customerDetails.email,
        address: customerDetails.address,
        landmark: customerDetails.landmark,
        city: customerDetails.city,
        state: customerDetails.state,
        zipCode: customerDetails.zipCode
      };

      console.log('Submitting customer details:', customerData);

      // Call backend API to save customer details
      const response = await apiRequest(API_ENDPOINTS.SUBMIT_CUSTOMER_DETAILS, {
        method: 'POST',
        body: JSON.stringify(customerData)
      });

      console.log('Customer details saved successfully:', response);

      // Save customer details to localStorage for offline functionality
      localStorage.setItem('customerDetails', JSON.stringify(customerDetails));

      // Navigate to payment page
      navigate('/payment');
    } catch (error) {
      console.error('Error saving customer details:', error);
      alert('Error saving details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

// Defining the page
  return (
    <div className="min-h-screen bg-gradient-to-br from-black to-sky-500 flex items-center justify-center p-4">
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
                Back to Cart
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

      <div className="pt-20 w-full flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8" style={{ fontFamily: 'Arial, sans-serif' }}>
          Customer Details
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerDetails.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="Enter your full name"
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={customerDetails.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="1234567890"
              />
              {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={customerDetails.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
              placeholder="your.email@example.com"
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Address <span className="text-red-500">*</span>
            </label>
            <textarea
              value={customerDetails.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
              rows={3}
              placeholder="Enter your complete address"
            />
            {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Landmark
            </label>
            <input
              type="text"
              value={customerDetails.landmark}
              onChange={(e) => handleInputChange('landmark', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
              placeholder="Near landmark (optional)"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerDetails.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="City"
              />
              {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                State <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerDetails.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="State"
              />
              {errors.state && <p className="text-red-500 text-sm mt-1">{errors.state}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ZIP Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerDetails.zipCode}
                onChange={(e) => handleInputChange('zipCode', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="123456"
              />
              {errors.zipCode && <p className="text-red-500 text-sm mt-1">{errors.zipCode}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-4 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
          >
            {isLoading ? 'Processing...' : 'Proceed to Payment'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
};

export default CustomerDetailsPage;   // allows page to get displayed