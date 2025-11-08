import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest, API_ENDPOINTS } from '../config/api';
import { CartDB } from '../utils/indexedDB';

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  selectedOptions: Record<string, string>;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  syncWithServer: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);  // Holds cart data and functions

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartDB] = useState(new CartDB());

  useEffect(() => {
    loadCartFromIndexedDB();   // the stored cart details is shown in UI when cicked on the cart symbol
  }, []);

  // Tries to access cart data from indexedDB, if failed -> fetches from localstorage
  const loadCartFromIndexedDB = async () => {
    try {
      const items = await cartDB.getAllItems();
      setCartItems(items);
    } catch (error) {
      console.error('Error loading cart from IndexedDB:', error);
      // Fallback to localStorage
      const fallbackItems = localStorage.getItem('cartItems');
      if (fallbackItems) {
        setCartItems(JSON.parse(fallbackItems));
      }
    }
  };

  const saveToStorage = async (items: CartItem[]) => {
    try {
      // Primary storage: IndexedDB
      await cartDB.clearItems();
      for (const item of items) {
        await cartDB.addItem(item);
      }
      
      // Backup storage: localStorage
      localStorage.setItem('cartItems', JSON.stringify(items));
    } catch (error) {
      console.error('Error saving to storage:', error);
      // Fallback to localStorage only
      localStorage.setItem('cartItems', JSON.stringify(items));
    }
  };

  // When same item is added twice or more to cart, the quantity is increased automatically in the cart instead of adding it as separate item in the cart
  const addToCart = (item: CartItem) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(i => i.id === item.id);
      let newItems;
      
      if (existingItem) {
        newItems = prevItems.map(i => 
          i.id === item.id 
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
      } else {
        newItems = [...prevItems, item];
      }
      
      saveToStorage(newItems);
      // Attempt to persist to backend (best-effort)
      (async () => {
        try {
          // Ensure a persistent guestId for unauthenticated users so repeated adds map to the same user
          let guestId = localStorage.getItem('guestId');
          if (!guestId) {
            guestId = `guest_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
            localStorage.setItem('guestId', guestId);
          }

          await apiRequest(API_ENDPOINTS.ADD_TO_CART, {
            method: 'POST',
            body: JSON.stringify({
              userId: guestId,
              productId: item.id,
              productName: item.name,
              price: item.price,
              quantity: item.quantity,
              selectedOptions: item.selectedOptions,
              image: item.image
            })
          });
          console.log('Cart item posted to backend');
        } catch (err) {
          console.warn('Failed to post cart item to backend (will rely on offline buffering):', err);
        }
      })();
      return newItems;
    });
  };

  // Removes the item from the cart
  const removeFromCart = (id: string) => {
    setCartItems(prevItems => {
      const newItems = prevItems.filter(item => item.id !== id);
      saveToStorage(newItems);
      return newItems;
    });
  };

  // If quantity of item is <=0 -> removes the item from cart
  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    
    setCartItems(prevItems => {
      const newItems = prevItems.map(item =>
        item.id === id ? { ...item, quantity } : item
      );
      saveToStorage(newItems);
      return newItems;
    });
  };

  // clears all items from the cart
  const clearCart = () => {
    setCartItems([]);
    saveToStorage([]);
  };

  // prints the grand total of all items in cart -> THIS SHOULDN'T HAPPEN... NEED TO CHECK
  const getTotalPrice = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const syncWithServer = async () => {
    try {
      // Simulate server sync - in real implementation, this would sync with backend
      console.log('Syncing cart with server...', cartItems);
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('Cart synced successfully');
    } catch (error) {
      console.error('Failed to sync cart with server:', error);
    }
  };
  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getTotalPrice,
    syncWithServer
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};