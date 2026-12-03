import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartService } from '../services/cartService';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated, role } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || role !== 'user') {
      setCart(null);
      return null;
    }
    setLoading(true);
    try {
      const data = await cartService.getCart();
      setCart(data);
      return data;
    } catch {
      setCart(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, role]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (foodId, quantity = 1) => {
    setLoading(true);
    try {
      const updated = await cartService.addItem(foodId, quantity);
      setCart(updated);
      return updated;
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    setLoading(true);
    try {
      const updated = await cartService.updateQuantity(itemId, quantity);
      setCart(updated);
      return updated;
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (itemId) => {
    setLoading(true);
    try {
      const updated = await cartService.removeItem(itemId);
      setCart(updated);
      return updated;
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    setLoading(true);
    try {
      const updated = await cartService.clearCart();
      setCart(updated);
      return updated;
    } finally {
      setLoading(false);
    }
  };

  const cartCount = cart?.total_items || 0;
  const cartTotal = cart?.grand_total || '0.00';

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        cartTotal,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
