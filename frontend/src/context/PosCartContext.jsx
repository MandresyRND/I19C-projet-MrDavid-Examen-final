import React, { createContext, useState } from 'react';

export const PosCartContext = createContext();

export function PosCartProvider({ children }) {
  const [posCart, setPosCart] = useState([]);

  const addToPosCart = (product) => {
    setPosCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantite >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantite: item.quantite + 1 } : item
        );
      }
      return [...prev, { ...product, quantite: 1 }];
    });
  };

  const removeFromPosCart = (productId) => {
    setPosCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updatePosQuantity = (productId, quantite) => {
    if (quantite <= 0) return removeFromPosCart(productId);
    setPosCart((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantite } : item))
    );
  };

  const clearPosCart = () => setPosCart([]);

  return (
    <PosCartContext.Provider
      value={{ posCart, setPosCart, addToPosCart, removeFromPosCart, updatePosQuantity, clearPosCart }}
    >
      {children}
    </PosCartContext.Provider>
  );
}
