import { Check, Clock, Home, Receipt, Store, Tag } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { groupCartItems, itemSubtotal, useCart } from "../lib/cart";
import { useOrders } from "../lib/orders";
import { formatRupiah } from "../lib/format";
import type { Order, OrderItem } from "../lib/mock/types";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80";

function toOrderItems(items: any[], fallbackWarungId: string): OrderItem[] {
  return items.map((item) => ({
    menuId: item.menuId || item.id || "1",
    warungId: item.warungId || fallbackWarungId,
    nama: item.menu?.nama || item.nama || `Menu #${item.menuId || item.id}`,
    gambar: item.menu?.gambar || item.menu?.imageUrl || item.gambar || FALLBACK_IMAGE,
    jumlah: item.jumlah || 1,
    hargaSatuan: item.hargaSatuan || 0,
    catatan: item.catatan || "",
    addOns: item.addOns || [],
  }));
}

export default function CheckoutSuccess() {
  const location = useLocation();
  const { clearCart } = useCart();
  const { addOrder } = useOrders();
  const orderState = location.state;

  const backendOrders: Order[] = Array.isArray(orderState?.backendOrders)
    ? orderState.backendOrders
    : [];

  const baseOrderId = useMemo(() => {
    return (
      orderState?.orderId ||
      `KGO-${Math.floor(1000 + Math.random() * 9000)}`
    );
  }, [orderState?.orderId]);

  const checkoutGroupId =
    orderState?.checkoutGroupId || backendOrders[0]?.checkoutGroupId || undefined;

  const warungNama = orderState?.warungNama || "Kantin Bu Siti";
  const pickupTime = orderState?.pickupTime || "Secepatnya (±10 mnt)";
  const total = orderState?.total || 18000;
  const subtotal = orderState?.subtotal || total;
  const diskon = orderState?.discountAmount || 0;
  const biayaLayanan = orderState?.serviceFee ?? 1500;
  const voucher = orderState?.voucher || null;
  const items = orderState?.items || [];

  const warungGroups = useMemo(() => groupCartItems(items), [items]);

  const tickets = useMemo<Order[]>(() => {
    if (backendOrders.length > 0) {
      return backendOrders;
    }

    if (warungGroups.length === 0) {
      return [
        {
          id: baseOrderId,
          kodePesanan: baseOrderId,
          checkoutGroupId,
          warungId: orderState?.warungId || "1",
          warungNama,
          items: toOrderItems(items, orderState?.warungId || "1"),
          waktuPengambilan: pickupTime,
          voucher,
          subtotal,
          diskon,
          biayaLayanan,
          total,
          dibuatPada: new Date().toISOString(),
          status: "diproses",
          sudahDiulas: false,
        },
      ];
    }

    let remainingDiscount = diskon;

    return warungGroups.map((group, index) => {
      const isLast = index === warungGroups.length - 1;
      const proportionalDiscount =
        subtotal > 0 ? Math.round((diskon * group.subtotal) / subtotal) : 0;
      const groupDiscount = isLast
        ? remainingDiscount
        : Math.min(remainingDiscount, proportionalDiscount);
      remainingDiscount -= groupDiscount;

      const groupServiceFee = index === 0 ? biayaLayanan : 0;
      const groupCode =
        warungGroups.length === 1 ? baseOrderId : `${baseOrderId}-${index + 1}`;

      return {
        id: groupCode,
        kodePesanan: groupCode,
        checkoutGroupId: checkoutGroupId || baseOrderId,
        warungId: group.warungId,
        warungNama: group.warungNama,
        items: toOrderItems(group.items, group.warungId),
        waktuPengambilan: pickupTime,
        voucher,
        subtotal: group.subtotal,
        diskon: groupDiscount,
        biayaLayanan: groupServiceFee,
        total: Math.max(0, group.subtotal - groupDiscount + groupServiceFee),
        dibuatPada: new Date().toISOString(),
        status: "diproses",
        sudahDiulas: false,
      };
    });
  }, [
    backendOrders,
    warungGroups,
    baseOrderId,
    checkoutGroupId,
    orderState?.warungId,
    warungNama,
    pickupTime,
    voucher,
    subtotal,
    diskon,
    biayaLayanan,
    total,
    items,
  ]);

  const hasSavedRef = useRef(false);

  // Bersihkan cart dan simpan tiket pesanan per warung pada mount
  useEffect(() => {
    clearCart();

    if (!hasSavedRef.current) {
      hasSavedRef.current = true;
      try {
        tickets.forEach((ticket) => {
          addOrder({
            id: ticket.id,
            kodePesanan: ticket.kodePesanan,
            checkoutGroupId: ticket.checkoutGroupId,
            warungId: ticket.warungId,
            warungNama: ticket.warungNama,
            items: ticket.items,
            waktuPengambilan: ticket.waktuPengambilan,
            voucher: ticket.voucher,
            subtotal: ticket.subtotal,
            diskon: ticket.diskon,
            biayaLayanan: ticket.biayaLayanan,
            total: ticket.total,
            dibuatPada: ticket.dibuatPada,
          });
        });
      } catch (err) {
        console.error("Gagal menyimpan order ke OrderStore:", err);
      }
    }
  }, [clearCart, addOrder, tickets]);

  const displayGroupCode = checkoutGroupId || baseOrderId;
  const menuCount = tickets.reduce(
    (sum, ticket) => sum + (ticket.items?.length || 0),
    0
  );

  return (
    <div className="min-h-dvh bg-surface flex items-center justify-center p-4 md:p-6 lg:p-8">
      <div className="bg-white border border-blue-100 rounded-3xl p-6 md:p-10 text-center space-y-6 max-w-xl w-full shadow-soft animate-scaleUp">
        <div className="relative w-20 h-20 md:w-24 md:h-24 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping" />
          <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 ring-8 ring-emerald-50">
            <Check className="w-10 h-10 md:w-12 md:h-12 stroke-[3] animate-bounce" />
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Transaksi Selesai
          </span>
          <h1 className="text-2xl md:text-3xl font-black text-navy tracking-tight pt-1">
            Pembayaran Berhasil!
          </h1>
          <p className="text-xs md:text-sm text-navy/60 max-w-sm mx-auto">
            {tickets.length > 1
              ? `Pesananmu diteruskan ke ${tickets.length} warung. Gunakan tiket pick-up masing-masing warung di bawah.`
              : "Pesananmu telah dikonfirmasi dan langsung diteruskan ke counter dapur warung."}
          </p>
        </div>

        <div className="bg-surface rounded-2xl p-5 text-left space-y-3.5 border border-blue-100 text-xs md:text-sm">
          <div className="flex justify-between items-center pb-2.5 border-b border-blue-100/80">
            <span className="text-navy/60 font-medium">Kode Transaksi</span>
            <span className="font-mono font-black text-sm md:text-base text-primary bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
              {displayGroupCode}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-navy/60 flex items-center gap-1.5">
              <Store className="w-4 h-4 text-primary" />
              <span>{tickets.length > 1 ? "Mitra Kantin" : "Warung"}</span>
            </span>
            <span className="font-bold text-navy text-right max-w-[240px]">
              {tickets.length > 1
                ? `${tickets.length} Warung`
                : tickets[0]?.warungNama || warungNama}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-navy/60 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-primary" />
              <span>Waktu Pengambilan</span>
            </span>
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
              {pickupTime}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-navy/60 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-primary" />
              <span>Voucher Digunakan</span>
            </span>
            <span className="font-semibold text-navy">
              {voucher ? (
                <span className="text-primary font-bold">
                  {voucher.judul || voucher.kode}
                </span>
              ) : (
                <span className="text-navy/40">Tidak ada</span>
              )}
            </span>
          </div>

          <div className="pt-2 border-t border-blue-100/60 space-y-2">
            <span className="text-[11px] font-bold text-navy/60 uppercase tracking-wider block">
              Tiket Pick-up per Warung ({tickets.length})
            </span>
            <div className="space-y-2">
              {tickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  to={`/status/${ticket.id}`}
                  className="flex items-center justify-between gap-3 bg-white rounded-xl border border-blue-100 px-3 py-2.5 hover:border-primary/50 hover:shadow-xs transition-all"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Store className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0 text-left">
                      <span className="block text-[11px] text-navy/50 truncate">
                        {ticket.warungNama}
                      </span>
                      <span className="font-mono font-black text-xs sm:text-sm text-navy">
                        {ticket.kodePesanan}
                      </span>
                    </div>
                  </div>
                  <span className="font-semibold text-navy shrink-0">
                    {formatRupiah(ticket.total)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {items.length > 0 && (
            <div className="pt-2 border-t border-blue-100/60 space-y-1">
              <span className="text-[11px] font-bold text-navy/60 uppercase tracking-wider block">
                Ringkasan Menu ({menuCount})
              </span>
              <div className="space-y-0.5">
                {items.map((it: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex justify-between text-xs text-navy/80 gap-3"
                  >
                    <span className="truncate max-w-[240px]">
                      {it.jumlah}x{" "}
                      {it.menu?.nama || it.nama || `Menu #${it.menuId}`}
                    </span>
                    <span className="font-semibold text-navy shrink-0">
                      {formatRupiah(itemSubtotal(it))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2.5 border-t border-blue-100 flex justify-between items-baseline font-bold text-navy">
            <span className="text-sm md:text-base">Total Pembayaran</span>
            <span className="text-primary font-black text-lg md:text-xl">
              {formatRupiah(total)}
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <Link
            to="/status"
            state={{ defaultTab: "diproses" }}
            className="w-full py-4 px-6 rounded-full bg-primary hover:bg-blue-bright text-white text-sm md:text-base font-bold shadow-lg shadow-primary/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Receipt className="w-5 h-5 stroke-[2.5]" />
            <span>Lihat Status Pesanan</span>
          </Link>

          <Link
            to="/"
            className="w-full py-3.5 px-6 rounded-full border border-slate-200 hover:bg-slate-50 text-navy text-xs md:text-sm font-semibold active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
