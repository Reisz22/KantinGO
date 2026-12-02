import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import type { CartAddOn, CartItem, Menu } from "../mock/types";
import { getWarungMenus } from "../api";
import { isMockMode } from "../auth";

const STORAGE_KEY = "kantingo_cart_state_v1";

export interface CartState {
  items: CartItem[];
  warungId: string | null;
  warungNama: string | null;
}

type CartAction =
  | {
      type: "ADD_ITEM";
      payload: {
        item: {
          menuId: string;
          warungId: string;
          jumlah?: number;
          addOns?: CartAddOn[];
          catatan?: string;
          hargaSatuan: number;
          menu?: Menu;
        };
        warungNama?: string;
      };
    }
  | { type: "UPDATE_QTY"; payload: { itemId: string; qty: number } }
  | { type: "REMOVE_ITEM"; payload: { itemId: string } }
  | { type: "CLEAR_CART" }
  | { type: "LOAD_STATE"; payload: CartState }
  | { type: "SYNC_VALIDATED_CART"; payload: CartItem[] };

function areAddOnsEqual(a: CartAddOn[] = [], b: CartAddOn[] = []): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => (x.optionId || x.id || "").localeCompare(y.optionId || y.id || ""));
  const sortedB = [...b].sort((x, y) => (x.optionId || x.id || "").localeCompare(y.optionId || y.id || ""));
  return sortedA.every((opt, idx) => (opt.optionId || opt.id || "") === (sortedB[idx].optionId || sortedB[idx].id || ""));
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "LOAD_STATE":
      return action.payload;

    case "ADD_ITEM": {
      const { item, warungNama } = action.payload;
      const addOns = item.addOns || [];
      const jumlah = Math.max(1, item.jumlah ?? 1);
      const catatan = (item.catatan || "").trim();

      const existingIndex = state.items.findIndex(
        (i) =>
          i.warungId === item.warungId &&
          i.menuId === item.menuId &&
          (i.catatan || "") === catatan &&
          areAddOnsEqual(i.addOns, addOns)
      );

      let newItems: CartItem[];
      if (existingIndex > -1) {
        newItems = state.items.map((it, idx) =>
          idx === existingIndex ? { ...it, jumlah: it.jumlah + jumlah } : it
        );
      } else {
        const uniqueId = `cart-${item.menuId}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        const newItem: CartItem = {
          id: uniqueId,
          menuId: item.menuId,
          warungId: item.warungId,
          jumlah,
          addOns,
          catatan: catatan || undefined,
          hargaSatuan: item.hargaSatuan,
          menu: item.menu,
          warungNama:
            warungNama ||
            item.menu?.canteenName ||
            (state.warungId === item.warungId ? state.warungNama : null) ||
            undefined,
          quantity: jumlah,
          notes: catatan || undefined,
        };
        newItems = [...state.items, newItem];
      }

      const activeItem = newItems[newItems.length - 1];
      return {
        items: newItems,
        warungId: activeItem?.warungId || null,
        warungNama: activeItem?.warungNama || null,
      };
    }

    case "UPDATE_QTY": {
      const { itemId, qty } = action.payload;
      if (qty <= 0) {
        const remaining = state.items.filter((i) => i.id !== itemId);
        const activeItem = remaining[remaining.length - 1];
        return {
          items: remaining,
          warungId: activeItem?.warungId || null,
          warungNama: activeItem?.warungNama || null,
        };
      }

      const updated = state.items.map((i) =>
        i.id === itemId ? { ...i, jumlah: qty, quantity: qty } : i
      );

      return {
        ...state,
        items: updated,
      };
    }

    case "REMOVE_ITEM": {
      const remaining = state.items.filter((i) => i.id !== action.payload.itemId);
      const activeItem = remaining[remaining.length - 1];
      return {
        items: remaining,
        warungId: activeItem?.warungId || null,
        warungNama: activeItem?.warungNama || null,
      };
    }

    case "CLEAR_CART":
      return {
        items: [],
        warungId: null,
        warungNama: null,
      };

    case "SYNC_VALIDATED_CART": {
      const validItems = action.payload;
      const activeItem = validItems[validItems.length - 1];
      return {
        items: validItems,
        warungId: activeItem?.warungId || null,
        warungNama: activeItem?.warungNama || null,
      };
    }

    default:
      return state;
  }
}

export interface AddItemInput {
  menuId: string;
  warungId: string;
  jumlah?: number;
  addOns?: CartAddOn[];
  catatan?: string;
  hargaSatuan: number;
  menu?: Menu;
}

export interface CartGroup {
  warungId: string;
  warungNama: string;
  items: CartItem[];
  totalItem: number;
  subtotal: number;
}

export function itemSubtotal(item: CartItem): number {
  const addOnsPrice = (item.addOns || []).reduce(
    (sum, addon) => sum + (addon.hargaTambahan || 0),
    0
  );
  return (item.hargaSatuan + addOnsPrice) * item.jumlah;
}

export function groupCartItems(items: CartItem[]): CartGroup[] {
  const groups = new Map<string, CartGroup>();

  items.forEach((item) => {
    const warungId = String(item.warungId || "unknown");
    const existing = groups.get(warungId);
    const warungNama =
      item.warungNama || item.menu?.canteenName || "Warung Kantin";

    if (existing) {
      existing.items.push(item);
      existing.totalItem += item.jumlah;
      existing.subtotal += itemSubtotal(item);
      if (!existing.warungNama && warungNama) {
        existing.warungNama = warungNama;
      }
      return;
    }

    groups.set(warungId, {
      warungId,
      warungNama,
      items: [item],
      totalItem: item.jumlah,
      subtotal: itemSubtotal(item),
    });
  });

  return Array.from(groups.values());
}

interface CartContextValue {
  items: CartItem[];
  warungId: string | null;
  warungNama: string | null;
  totalItem: number;
  subtotal: number;
  addItem: (item: AddItemInput, warungNama?: string) => boolean;
  updateQty: (itemId: string, qty: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const initialCartState: CartState = {
  items: [],
  warungId: null,
  warungNama: null,
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(cartReducer, initialCartState, () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items)) {
          return parsed;
        }
      }
    } catch {}
    return initialCartState;
  });

  const warungIdsKey = useMemo(() => {
    return Array.from(new Set(state.items.map((item) => String(item.warungId))))
      .sort()
      .join(",");
  }, [state.items]);

  const cartItemsKey = useMemo(() => {
    return state.items
      .map((item) => `${item.warungId}:${item.menuId}`)
      .sort()
      .join("|");
  }, [state.items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  useEffect(() => {
    if (isMockMode() || !warungIdsKey) return;
    let active = true;

    Promise.all(
      warungIdsKey.split(",").map((warungId) =>
        getWarungMenus(warungId)
          .then((menus) => ({ warungId, menus }))
          .catch(() => ({ warungId, menus: null }))
      )
    )
      .then((results) => {
        if (!active) return;

        const menusByWarung = new Map<string, Map<string, Menu>>();
        results.forEach(({ warungId, menus }) => {
          if (!menus) return;
          menusByWarung.set(
            warungId,
            new Map(
              menus
                .filter((menu) => menu.isAvailable !== false)
                .map((menu) => [String(menu.id), menu])
            )
          );
        });

        let changed = false;
        const validated = state.items
          .map((item) => {
            const menuMap = menusByWarung.get(String(item.warungId));
            if (!menuMap) return item;
            const freshMenu = menuMap.get(String(item.menuId));
            if (!freshMenu) {
              changed = true;
              return null;
            }
            if (freshMenu.harga !== item.hargaSatuan) {
              changed = true;
            }
            return {
              ...item,
              hargaSatuan: freshMenu.harga,
              menu: freshMenu,
              warungNama:
                item.warungNama || freshMenu.canteenName || "Warung Kantin",
            };
          })
          .filter((item): item is CartItem => item !== null);

        if (changed) {
          dispatch({ type: "SYNC_VALIDATED_CART", payload: validated });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [cartItemsKey, warungIdsKey]);

  const totalItem = useMemo(() => {
    return state.items.reduce((acc, item) => acc + item.jumlah, 0);
  }, [state.items]);

  const subtotal = useMemo(() => {
    return state.items.reduce((acc, item) => {
      const addOnsPrice = (item.addOns || []).reduce(
        (sum, a) => sum + (a.hargaTambahan || 0),
        0
      );
      return acc + (item.hargaSatuan + addOnsPrice) * item.jumlah;
    }, 0);
  }, [state.items]);

  const addItem = useCallback(
    (item: AddItemInput, warungNama?: string): boolean => {
      dispatch({
        type: "ADD_ITEM",
        payload: { item, warungNama },
      });
      return true;
    },
    []
  );

  const updateQty = useCallback((itemId: string, qty: number) => {
    dispatch({ type: "UPDATE_QTY", payload: { itemId, qty } });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    dispatch({ type: "REMOVE_ITEM", payload: { itemId } });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const contextValue: CartContextValue = {
    items: state.items,
    warungId: state.warungId,
    warungNama: state.warungNama,
    totalItem,
    subtotal,
    addItem,
    updateQty,
    removeItem,
    clearCart,
  };

  return (
    <CartContext.Provider value={contextValue}>{children}</CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
