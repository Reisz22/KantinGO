import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useCart } from "./cart";
import { useOrders } from "./orders";
import { useUser } from "./user";
import { useNotifications } from "./notifications";
import { useVoucher } from "../context/VoucherContext";
import { triggerSplash } from "./auth";

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useUser();
  const { clearCart } = useCart();
  const { clearOrders } = useOrders();
  const { clearVouchers } = useVoucher();
  const { clearAll: clearNotifications } = useNotifications();

  return useCallback(() => {
    logout();
    clearCart();
    clearOrders();
    clearVouchers();
    clearNotifications();
    queryClient.clear();
    triggerSplash();
    navigate("/login", { replace: true });
  }, [
    logout,
    clearCart,
    clearOrders,
    clearVouchers,
    clearNotifications,
    queryClient,
    navigate,
  ]);
}
