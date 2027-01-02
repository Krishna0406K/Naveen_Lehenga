"use client";

import Link from "next/link";
import Image from "next/image";
import { Lock, CheckCircle2, Copy, Check, MessageSquare, ArrowRight, CreditCard, Banknote, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";
import { orderApi, paymentQrApi } from "@/lib/api";
import { defaultPaymentQr, type PaymentQr } from "@/lib/paymentQr";
import QRCode from "qrcode";

const merchantUpiId = process.env.NEXT_PUBLIC_MERCHANT_UPI_ID?.trim() || "";
const merchantQrUrl = process.env.NEXT_PUBLIC_MERCHANT_UPI_QR_URL?.trim() || "";
const upiIdPattern = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z0-9][a-z0-9.-]{1,63}$/i;
const pendingUpiKey = "naveen_pending_upi_order";

type CompletedOrder = {
  id: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  paymentMethod: "COD" | "ONLINE";
  paymentStatus: "Pending (Due on Delivery)" | "Awaiting payment confirmation";
  payerUpiId?: string;
  subtotal: number;
  shipping: number;
  total: number;
  date: string;
  timestamp?: number;
  status?: string;
  items: Array<{
    id: string | number;
    name: string;
    price: number;
    quantity: number;
    color?: string;
    size?: string;
    blouseOption?: string;
    image: string;
  }>;
};

type PendingUpiPayment = { order: CompletedOrder; qr?: PaymentQr };

export default function CheckoutPage() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [pendingUpiPayment, setPendingUpiPayment] = useState<PendingUpiPayment | null>(null);
  const [merchantQr, setMerchantQr] = useState<PaymentQr | null>(null);
  const [paymentQr, setPaymentQr] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [onlineUpiId, setOnlineUpiId] = useState("");
  const pendingUpiOrder = pendingUpiPayment?.order;
  const upiAvailable = Boolean(merchantQr);

  useEffect(() => {
    let active = true;
    paymentQrApi.get().then(
      ({ qr }) => { if (active) setMerchantQr(qr ?? defaultPaymentQr); },
      () => { if (active) setMerchantQr(null); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setIsMounted(true);
    try {
      const activeOrderStr = sessionStorage.getItem("naveen_active_order") || localStorage.getItem("naveen_active_order");
      if (activeOrderStr) {
        const parsed = JSON.parse(activeOrderStr);
        if (parsed && parsed.id && parsed.items && parsed.items.length > 0) {
          setCompletedOrder(parsed);
          setOrderPlaced(true);
          return;
        }
      }

      const pending = sessionStorage.getItem(pendingUpiKey);
      if (pending) {
        const parsed = JSON.parse(pending) as CompletedOrder | PendingUpiPayment;
        const payment = "order" in parsed ? parsed : { order: parsed };
        if (payment.order.id && payment.order.paymentMethod === "ONLINE" && payment.order.payerUpiId) {
          setPendingUpiPayment(payment);
          setShowOnlineModal(true);
          return;
        }
      }

      // Check if user has items in cart right now
      let hasItemsInCart = false;
      try {
        const rawCart = localStorage.getItem("eutopia_cart");
        if (rawCart) {
          const parsedCart = JSON.parse(rawCart);
          if (Array.isArray(parsedCart) && parsedCart.length > 0) {
            hasItemsInCart = true;
          }
        }
      } catch (e) {}

      // Fallback: If user cart is empty and user recently placed an order, restore it so refreshing preserves order confirmation
      if (!hasItemsInCart) {
        const userOrdersStr = localStorage.getItem("user_orders");
        if (userOrdersStr) {
          const userOrders = JSON.parse(userOrdersStr);
          if (Array.isArray(userOrders) && userOrders.length > 0) {
            const latest = userOrders[0];
            const dismissedOrder = sessionStorage.getItem("naveen_dismissed_order");
            if (latest && latest.id && latest.items && latest.items.length > 0 && dismissedOrder !== latest.id) {
              setCompletedOrder(latest);
              setOrderPlaced(true);
            }
          }
        }
      }
    } catch (e) {
      console.error("Failed to restore active order:", e);
    }
  }, []);

  useEffect(() => {
    if (!pendingUpiPayment) return;
    const { order, qr } = pendingUpiPayment;
    if (qr) {
      setPaymentQr(qr.imageUrl);
      return;
    }
    // Resume checkouts created before payment QR uploads were supported.
    if (merchantQrUrl) {
      setPaymentQr(merchantQrUrl);
      return;
    }
    if (!upiIdPattern.test(merchantUpiId)) {
      setPaymentError("The store’s payment QR is unavailable. Please contact Naveen Lehenga about your order.");
      return;
    }

    const params = new URLSearchParams({
      pa: merchantUpiId,
      pn: "Naveen Lehenga, Suit and Sarees",
      am: order.total.toFixed(2),
      cu: "INR",
      tr: order.id,
      tn: `Order ${order.id}`,
    });
    let active = true;
    QRCode.toDataURL(`upi://pay?${params}`, { width: 256, margin: 4 }).then(
      (qr) => { if (active) setPaymentQr(qr); },
      () => { if (active) setPaymentError("The payment QR could not load. Refresh this page to try again."); },
    );
    return () => { active = false; };
  }, [pendingUpiPayment]);

  const handleResetForNewOrder = () => {
    try {
      if (completedOrder?.id) {
        sessionStorage.setItem("naveen_dismissed_order", completedOrder.id);
      }
      sessionStorage.removeItem("naveen_active_order");
      localStorage.removeItem("naveen_active_order");
    } catch (e) {}
    setCompletedOrder(null);
    setOrderPlaced(false);
  };

  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    address: "",
    apartment: "",
    city: "",
    state: "Delhi",
    pinCode: "",
    phone: "",
    payment: "COD" as "COD" | "ONLINE"
  });

  useEffect(() => {
    if (user) {
      const parts = (user.name || "").split(" ");
      setFormData(prev => ({
        ...prev,
        email: user.email || "",
        firstName: parts[0] || "",
        lastName: parts.slice(1).join(" ") || "",
        phone: user.phone || "",
        address: user.address || "",
      }));
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const shipping: number = cartTotal > 9999 || cartTotal === 0 ? 0 : 99;
  const total = cartTotal + shipping;

  const validateForm = () => {
    if (cartItems.length === 0) {
      alert("Your cart is empty!");
      return false;
    }
    if (!formData.firstName.trim() || !formData.phone.trim() || !formData.address.trim()) {
      alert("Please fill in your name, phone number, and delivery address.");
      return false;
    }
    if (formData.phone.replace(/\D/g, '').length < 10) {
      alert("Please enter a valid 10-digit mobile number.");
      return false;
    }
    return true;
  };

  // Build the detailed, polite WhatsApp message
  const buildWhatsAppMessage = (order: CompletedOrder) => {
    const online = order.paymentMethod === "ONLINE";
    let msg = `Namaste Naveen Lehenga, Suit & Sarees,\n\n`;
    msg += online
      ? "I’ve made a UPI payment for my website order. Please check whether you received it.\n\n"
      : "I have placed an order on your shop website!\n\n";
    msg += `📋 *ORDER DETAILS:*\n`;
    msg += `• *Order ID:* ${order.id}\n`;
    msg += `• *Customer Name:* ${order.customerName}\n`;
    msg += `• *Phone Number:* ${order.phone}\n`;
    if (order.email) msg += `• *Email:* ${order.email}\n`;
    msg += `• *Delivery Address:* ${order.address}\n`;
    msg += `• *Payment Option:* ${online ? 'Online Payment (UPI)' : 'Cash on Delivery (COD)'}\n`;
    if (online && order.payerUpiId) msg += `• *Payer UPI ID:* ${order.payerUpiId}\n`;
    msg += `• *Payment Status:* ${online ? "Awaiting merchant confirmation" : order.paymentStatus}\n\n`;

    msg += `🛍️ *ORDERED PRODUCTS:*\n`;
    order.items.forEach((item, index) => {
      const details = [item.size, item.color, item.blouseOption].filter(Boolean).join(", ");
      msg += `${index + 1}. *${item.name}* (Qty: ${item.quantity}) - ₹${(item.price * item.quantity).toLocaleString('en-IN')}\n`;
      msg += `   [Product ID: ${item.id}${details ? ` | ${details}` : ''}]\n`;
    });

    msg += `\nSubtotal: ₹${order.subtotal.toLocaleString('en-IN')}\n`;
    msg += `Shipping: ${order.shipping === 0 ? 'Free' : '₹' + order.shipping}\n`;
    msg += `💵 *Grand Total: ₹${order.total.toLocaleString('en-IN')}*\n\n`;
    msg += online
      ? "Please confirm receipt of the online payment and let me know when my order will be dispatched. Thank you!"
      : "Please confirm my order and share the dispatch and tracking details. Thank you!";

    return msg;
  };

  const prepareOrder = async (paymentType: "COD" | "ONLINE", payerUpiId?: string) => {
    setIsSubmittingOrder(true);
    setPaymentError("");
    let newOrderId = `ORD-${Date.now().toString().slice(-6)}-${1000 + Math.floor(Math.random() * 9000)}`;
    let subtotal = cartTotal;
    let shippingFee = shipping;
    let payableTotal = total;
    const fullAddress = [
      formData.address,
      formData.apartment,
      formData.city,
      formData.state,
      formData.pinCode
    ].filter(Boolean).join(", ");

    const now = new Date();
    const formattedDate = now.toLocaleString("en-IN", {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    const orderTimestamp = now.getTime();

    const cleanPhone = formData.phone.trim();

    try {
      const payloadItems = cartItems.map(item => ({
        productId: String(item.id),
        title: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity) || 1,
        size: item.size || "Free Size",
        blouseOption: item.blouseOption || "unstitched",
        image: item.image || "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg"
      }));

      const res = await orderApi.createOrder({
        items: payloadItems,
        shippingAddress: {
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          phone: cleanPhone,
          street: formData.address || "Main Market",
          city: formData.city || "Patiala",
          state: formData.state || "Punjab",
          pincode: (formData.pinCode || "147001").replace(/[^0-9]/g, "").padStart(6, "0").slice(0, 6)
        },
        paymentMethod: paymentType === "COD" ? "cod" : "online",
        customerNotes: paymentType === "ONLINE" ? "UPI payment awaiting merchant confirmation" : "Payment: COD"
      });

      if (res?.order?.order_number) {
        newOrderId = res.order.order_number;
      } else if (res?.order?.id) {
        newOrderId = res.order.id;
      }
      if (paymentType === "ONLINE") {
        subtotal = Number(res?.order?.subtotal);
        shippingFee = Number(res?.order?.shipping_fee);
        payableTotal = Number(res?.order?.total_amount);
        if (!(res?.order?.order_number || res?.order?.id) || !Number.isFinite(subtotal)
          || !Number.isFinite(shippingFee) || !Number.isFinite(payableTotal) || payableTotal <= 0) {
          throw new Error("The order service did not return a valid payable amount.");
        }
      }
    } catch (error) {
      console.warn("Backend order creation warning:", error);
      if (paymentType === "ONLINE") {
        setPaymentError("We couldn’t prepare your order. Please try again before making a payment.");
        return null;
      }
    } finally {
      setIsSubmittingOrder(false);
    }

    const order: CompletedOrder = {
      id: newOrderId,
      customerName: `${formData.firstName} ${formData.lastName}`.trim(),
      phone: formData.phone,
      email: formData.email,
      address: fullAddress,
      paymentMethod: paymentType,
      paymentStatus: paymentType === "COD" ? "Pending (Due on Delivery)" : "Awaiting payment confirmation",
      payerUpiId,
      subtotal,
      shipping: shippingFee,
      total: payableTotal,
      date: formattedDate,
      timestamp: orderTimestamp,
      status: "Pending",
      items: [...cartItems]
    };
    return order;
  };

  const completeOrder = (orderData: CompletedOrder) => {
    const { id: newOrderId, date: formattedDate, timestamp: orderTimestamp, items, total, paymentMethod } = orderData;

    // 2. Persist in user orders so profile page shows it
    try {
      const userOrders = JSON.parse(localStorage.getItem("user_orders") || "[]");
      localStorage.setItem("user_orders", JSON.stringify([orderData, ...userOrders.filter((o: any) => o.id !== newOrderId)]));
    } catch (e) {}

    // 3. Save to Admin Panel in localStorage as immediate fallback
    try {
      const adminOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");
      const adminOrderRecord = {
        id: newOrderId,
        customer: orderData.customerName,
        product: items[0]?.name + (items.length > 1 ? ` +${items.length - 1} more` : ""),
        amount: total,
        status: "Pending",
        date: formattedDate,
        timestamp: orderTimestamp,
        phone: orderData.phone,
        email: orderData.email,
        address: orderData.address,
        paymentMethod,
        items: items.map(it => ({
          id: it.id,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          size: it.size,
          color: it.color,
          blouseOption: it.blouseOption
        }))
      };
      localStorage.setItem("admin_orders", JSON.stringify([adminOrderRecord, ...adminOrders.filter((o: any) => o.id !== newOrderId)]));
    } catch (e) {}

    // 4. Update Admin Customers directory
    try {
      const adminCustomers = JSON.parse(localStorage.getItem("admin_customers") || "[]");
      const existingIndex = adminCustomers.findIndex((c: any) => c.phone === orderData.phone);
      if (existingIndex >= 0) {
        adminCustomers[existingIndex].orders += 1;
        adminCustomers[existingIndex].spent += total;
        adminCustomers[existingIndex].lastOrder = formattedDate;
        adminCustomers[existingIndex].address = orderData.address;
      } else {
        adminCustomers.unshift({
          id: `C${100 + Math.floor(Math.random() * 900)}`,
          name: orderData.customerName,
          email: orderData.email || "customer@example.com",
          phone: orderData.phone,
          address: orderData.address,
          orders: 1,
          spent: total,
          lastOrder: formattedDate
        });
      }
      localStorage.setItem("admin_customers", JSON.stringify(adminCustomers));
    } catch (e) {}

    // 5. Update UI to Order Confirmation screen & clear cart
    setCompletedOrder(orderData);
    setOrderPlaced(true);
    try {
      sessionStorage.removeItem("naveen_dismissed_order");
      sessionStorage.setItem("naveen_active_order", JSON.stringify(orderData));
      sessionStorage.removeItem(pendingUpiKey);
      localStorage.setItem("naveen_active_order", JSON.stringify(orderData));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("naveen_order_updated", {
          detail: { orderId: newOrderId }
        }));
      }
    } catch (e) {}
    clearCart();
  };

  const handlePlaceOrderClick = async () => {
    if (!validateForm() || isSubmittingOrder) return;

    if (formData.payment === "ONLINE") {
      if (!upiAvailable) return;
      setPaymentError("");
      setShowOnlineModal(true);
    } else {
      const order = await prepareOrder("COD");
      if (order) completeOrder(order);
    }
  };

  const handleShowPaymentQr = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!upiAvailable || isSubmittingOrder || pendingUpiOrder) return;
    const payerUpiId = onlineUpiId.trim();
    if (!upiIdPattern.test(payerUpiId)) {
      setPaymentError("Enter a valid UPI ID, such as yourname@bank.");
      return;
    }

    setIsSubmittingOrder(true);
    setPaymentError("");
    try {
      const { qr } = await paymentQrApi.get();
      const currentQr = qr ?? defaultPaymentQr;
      const order = await prepareOrder("ONLINE", payerUpiId);
      if (!order) return;
      const payment = { order, qr: currentQr };
      setPendingUpiPayment(payment);
      try {
        sessionStorage.setItem(pendingUpiKey, JSON.stringify(payment));
      } catch (error) {
        console.warn("Could not save the pending UPI order in this tab:", error);
      }
    } catch (error) {
      console.warn("Could not load the current payment QR:", error);
      setPaymentError("The store’s payment QR is temporarily unavailable. Please try again before paying.");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleDonePayment = () => {
    if (!pendingUpiOrder || !paymentQr) return;
    completeOrder(pendingUpiOrder);
    setShowOnlineModal(false);
    setPendingUpiPayment(null);
    setPaymentQr("");
    setOnlineUpiId("");
  };

  const copyMessageToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isMounted) {
    return (
      <div className="container mx-auto px-4 md:px-8 py-16 min-h-[60vh] flex items-center justify-center text-gray-200">
        <div className="text-brand-gold font-serif text-sm tracking-widest uppercase animate-pulse">
          Loading Checkout...
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 min-h-[60vh] text-gray-200 relative">
      {/* Brand Header */}
      <div className="text-center mb-8 pb-8 border-b border-brand-gold/20 flex flex-col items-center">
        <Link href="/">
          <div className="text-brand-gold mb-1 flex justify-center hover:scale-105 transition-transform">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L12 2Z" />
            </svg>
          </div>
          <h1 className="text-3xl font-serif tracking-widest text-brand-gold">NAVEEN LEHENGAS</h1>
          <p className="text-xs uppercase tracking-widest text-gray-400 mt-1">Suit, Sarees & Bridal Collection</p>
        </Link>
      </div>

      {/* Online Payment Modal */}
      {showOnlineModal && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="upi-payment-title" className="bg-brand-dark border border-brand-gold/40 rounded-2xl max-w-md w-full max-h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-brand-gold/20 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-brand-gold" />
                <h3 id="upi-payment-title" className="font-serif text-lg text-white font-medium">Pay with UPI</h3>
              </div>
            </div>

            <div className="bg-brand-light p-4 rounded-xl border border-brand-gold/10 mb-5">
              <div className="flex justify-between items-center text-sm mb-1 text-gray-300">
                <span>Payable Amount:</span>
                <span className="font-bold text-brand-gold text-lg">₹{(pendingUpiOrder?.total ?? total).toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[11px] text-gray-400">Merchant: Naveen Lehenga, Suit and Sarees</p>
              {pendingUpiPayment?.qr && (
                <p className="mt-1 text-xs text-gray-300">UPI recipient: {pendingUpiPayment.qr.payeeName}</p>
              )}
            </div>

            {paymentError && <p role="alert" className="mb-4 text-sm text-red-300">{paymentError}</p>}

            {pendingUpiOrder ? (
              <div className="space-y-4 text-center">
                {paymentQr ? (
                  <>
                    <Image
                      src={paymentQr}
                      alt="Naveen Lehenga UPI payment QR"
                      width={256}
                      height={256}
                      unoptimized
                      onError={() => {
                        setPaymentQr("");
                        setPaymentError("The payment QR could not load. Refresh this page to try again.");
                      }}
                      className="mx-auto h-auto w-56 rounded-lg bg-white"
                    />
                    <p className="text-sm text-gray-300">
                      Scan with your UPI app and enter exactly ₹{pendingUpiOrder.total.toLocaleString("en-IN")}. Check the recipient before paying. After you pay, tap Done Payment to send your order details for confirmation.
                    </p>
                  </>
                ) : !paymentError && <p role="status" className="text-sm">Loading payment QR…</p>}
                <button
                  type="button"
                  onClick={handleDonePayment}
                  disabled={!paymentQr}
                  className="w-full py-3 bg-brand-gold hover:bg-brand-gold-light text-brand-dark rounded-lg text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  Done Payment
                </button>
              </div>
            ) : (
              <form onSubmit={handleShowPaymentQr} className="space-y-4">
                <div>
                  <label htmlFor="payer-upi-id" className="block text-xs uppercase tracking-wider text-gray-400 mb-1">
                    Your UPI ID
                  </label>
                  <input
                    id="payer-upi-id"
                    type="text"
                    placeholder="e.g. yourname@okhdfcbank"
                    value={onlineUpiId}
                    required
                    disabled={isSubmittingOrder}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setOnlineUpiId(e.target.value)}
                    className="w-full bg-brand-dark border border-brand-gold/30 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowOnlineModal(false)}
                    disabled={isSubmittingOrder}
                    className="w-1/3 py-3 border border-gray-600 rounded-lg text-xs font-semibold uppercase tracking-wider text-gray-300 hover:bg-gray-800 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="w-2/3 py-3 bg-brand-gold hover:bg-brand-gold-light text-brand-dark rounded-lg text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    {isSubmittingOrder ? "Preparing order…" : "Show Payment QR"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {orderPlaced && completedOrder ? (
        /* ========================================================================= */
        /* 🌟 STANDALONE ORDER CONFIRMATION SCREEN (Centered & Full Details)          */
        /* ========================================================================= */
        <div className="max-w-3xl mx-auto w-full animate-in fade-in duration-500">
          <div className="border border-brand-gold/40 bg-brand-light p-6 md:p-10 rounded-2xl shadow-2xl">
            {/* Success Badge */}
            <div className="text-center mb-8 flex flex-col items-center">
              <div className="w-20 h-20 bg-brand-gold rounded-full flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(212,175,55,0.4)]">
                <CheckCircle2 className="w-12 h-12 text-brand-dark stroke-[2.5]" />
              </div>
              <h2 className="text-2xl md:text-3xl font-serif tracking-widest text-brand-gold uppercase">
                {completedOrder.paymentMethod === 'ONLINE' ? 'Payment Confirmation Pending' : 'Order Placed Successfully!'}
              </h2>
              <p className="text-gray-300 text-sm mt-1">
                Thank you, <span className="text-white font-medium">{completedOrder.customerName}</span>. Your order has been recorded in our system.
              </p>
              <div className="mt-3 inline-block bg-brand-dark border border-brand-gold/30 px-4 py-1.5 rounded-full text-xs font-mono text-brand-gold-light">
                Order ID: <span className="font-bold text-white">{completedOrder.id}</span>
              </div>
            </div>

            {/* WHATSAPP ACTION CARD */}
            <div className="bg-gradient-to-br from-emerald-950/80 to-emerald-900/40 border-2 border-emerald-500/60 p-6 rounded-2xl mb-8 shadow-xl">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30">
                  <MessageSquare className="w-6 h-6 fill-current" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-white tracking-wide">
                    {completedOrder.paymentMethod === "ONLINE" ? "Request Payment Confirmation" : "Send Order to Naveen Lehenga on WhatsApp"}
                  </h3>
                  <p className="text-xs text-emerald-200/90 mt-1 leading-relaxed">
                    {completedOrder.paymentMethod === "ONLINE"
                      ? "Open WhatsApp with your order and UPI details filled in. Send the message to ask Naveen Lehenga to verify receipt of your payment."
                      : "Message Naveen Lehenga on WhatsApp with your products, order ID, and delivery address to confirm your order."}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <a
                  href={`https://wa.me/918005719979?text=${encodeURIComponent(buildWhatsAppMessage(completedOrder))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366] hover:bg-[#20ba5a] text-white py-4 px-6 rounded-xl font-bold text-sm tracking-wide uppercase shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-3 transition-transform active:scale-95"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.53 7.33C9.33 7.33 9.04 7.4 8.79 7.68C8.54 7.95 7.83 8.62 7.83 9.97C7.83 11.32 8.81 12.63 8.95 12.82C9.09 13 11 15.95 13.91 17.21C14.6 17.5 15.13 17.69 15.55 17.82C16.24 18.04 16.87 18.01 17.37 17.94C17.92 17.85 19.07 17.24 19.31 16.56C19.56 15.89 19.56 15.31 19.48 15.19C19.41 15.07 19.21 15 18.91 14.85C18.62 14.71 17.17 14 16.9 13.9C16.63 13.8 16.43 13.76 16.24 14.05C16.04 14.34 15.48 15.02 15.31 15.22C15.14 15.41 14.96 15.44 14.67 15.29C14.38 15.14 13.43 14.83 12.31 13.83C11.44 13.05 10.85 12.09 10.71 11.85C10.56 11.6 10.69 11.47 10.84 11.32C10.97 11.19 11.13 10.98 11.28 10.81C11.42 10.64 11.47 10.52 11.57 10.32C11.67 10.13 11.62 9.96 11.54 9.81C11.47 9.67 10.88 8.21 10.63 7.62C10.39 7.05 10.15 7.13 9.97 7.12C9.8 7.12 9.6 7.11 9.4 7.11L9.53 7.33Z" />
                  </svg>
                  {completedOrder.paymentMethod === "ONLINE" ? "Send Payment Confirmation Request on WhatsApp" : "Send Order on WhatsApp to Naveen Lehenga"}
                </a>

                <button
                  onClick={() => copyMessageToClipboard(buildWhatsAppMessage(completedOrder))}
                  className="w-full bg-brand-dark/80 hover:bg-brand-dark border border-emerald-500/40 text-emerald-300 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      Copied Message to Clipboard!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Order Message Text
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Order Breakdown Details */}
            <div className="bg-brand-dark border border-brand-gold/20 rounded-xl p-6 mb-8 text-sm">
              <h4 className="font-serif text-brand-gold text-base tracking-wider uppercase mb-4 pb-2 border-b border-brand-gold/20">
                Order Summary
              </h4>

              <div className="space-y-3 mb-6 pb-6 border-b border-brand-gold/10">
                {completedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-12 rounded bg-brand-light border border-brand-gold/20 overflow-hidden relative shrink-0">
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      </div>
                      <div>
                        <p className="font-medium text-white line-clamp-1">{item.name}</p>
                        <p className="text-[10px] text-gray-400">
                          ID: {item.id} {item.size ? `• Size: ${item.size}` : ''} {item.blouseOption ? `• Blouse: ${item.blouseOption}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-gray-400">{item.quantity} × </span>
                      <span className="font-bold text-brand-gold">₹{item.price.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-300">
                <div>
                  <span className="text-gray-500 block">Customer:</span>
                  <span className="text-white font-medium">{completedOrder.customerName}</span>
                  <span className="text-gray-400 block mt-0.5">{completedOrder.phone}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Payment Method:</span>
                  <span className="text-brand-gold font-medium">
                    {completedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment (UPI)'}
                  </span>
                  <span className="text-[11px] text-gray-400 block">
                    {completedOrder.paymentMethod === "ONLINE" ? "Awaiting payment confirmation" : completedOrder.paymentStatus}
                  </span>
                </div>
                <div className="md:col-span-2">
                  <span className="text-gray-500 block">Shipping Address:</span>
                  <span className="text-gray-200">{completedOrder.address}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-brand-gold/20 flex justify-between items-center text-sm">
                <span className="font-serif tracking-widest text-white uppercase">Grand Total:</span>
                <span className="font-bold text-xl text-brand-gold">₹{completedOrder.total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
              <Link
                href="/shop"
                onClick={handleResetForNewOrder}
                className="w-full sm:w-auto bg-brand-gold text-brand-dark px-8 py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-all text-center rounded-lg shadow-md"
              >
                Continue Shopping
              </Link>
              <div className="flex gap-3 w-full sm:w-auto">
                <button
                  onClick={handleResetForNewOrder}
                  className="w-full sm:w-auto border border-brand-gold/40 text-brand-gold hover:bg-brand-gold/10 px-6 py-3.5 text-xs font-bold uppercase tracking-widest transition-all text-center rounded-lg"
                >
                  Place Another Order
                </button>
                <Link
                  href="/profile"
                  className="w-full sm:w-auto border border-brand-gold/40 text-brand-gold hover:bg-brand-gold/10 px-6 py-3.5 text-xs font-bold uppercase tracking-widest transition-all text-center rounded-lg flex items-center justify-center gap-2"
                >
                  View My Orders
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : cartItems.length === 0 ? (
        /* ========================================================================= */
        /* 🛍️ EMPTY CART NOTICE (When no order placed & cart is empty)              */
        /* ========================================================================= */
        <div className="max-w-md mx-auto text-center py-16 px-4">
          <div className="w-20 h-20 bg-brand-gold/10 border border-brand-gold/30 rounded-full flex items-center justify-center mx-auto mb-6 text-brand-gold">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-serif text-white tracking-wider uppercase mb-3">Your Cart is Empty</h2>
          <p className="text-gray-400 text-sm mb-8">
            You don't have any items in your shopping bag. Explore our exclusive collection of sarees and lehengas.
          </p>
          <Link
            href="/shop"
            className="inline-block bg-brand-gold text-brand-dark px-8 py-3.5 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-all shadow-lg shadow-brand-gold/20"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        /* ========================================================================= */
        /* 📝 CHECKOUT 2-COLUMN GRID (When cart has items)                           */
        /* ========================================================================= */
        <div className="flex flex-col-reverse lg:flex-row gap-12">
          <div className="w-full lg:w-3/5">
            {/* Contact Information */}
            <section className="mb-10">
              <div className="flex justify-between items-end mb-4">
                <h2 className="text-lg font-serif tracking-widest text-brand-gold">CONTACT INFORMATION</h2>
                {!user && (
                  <span className="text-xs text-gray-400">
                    Already have an account? <Link href="/login" className="text-brand-gold hover:text-white transition-colors">Log in</Link>
                  </span>
                )}
              </div>
              <input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email address (optional, for receipt)" 
                className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg"
              />
            </section>

            {/* Shipping Address */}
            <section className="mb-10">
              <h2 className="text-lg font-serif tracking-widest text-brand-gold mb-4">SHIPPING ADDRESS</h2>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    name="firstName" 
                    value={formData.firstName} 
                    onChange={handleChange} 
                    placeholder="First name *" 
                    className="w-1/2 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                    required 
                  />
                  <input 
                    type="text" 
                    name="lastName" 
                    value={formData.lastName} 
                    onChange={handleChange} 
                    placeholder="Last name" 
                    className="w-1/2 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                  />
                </div>
                <input 
                  type="tel" 
                  name="phone" 
                  value={formData.phone} 
                  onChange={handleChange} 
                  placeholder="10-digit Phone Number (e.g. 9876543210) *" 
                  className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                  required 
                />
                <input 
                  type="text" 
                  name="address" 
                  value={formData.address} 
                  onChange={handleChange} 
                  placeholder="Street Address, House/Flat No. *" 
                  className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                  required 
                />
                <input 
                  type="text" 
                  name="apartment" 
                  value={formData.apartment} 
                  onChange={handleChange} 
                  placeholder="Apartment, suite, landmark (optional)" 
                  className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                />
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    name="city" 
                    value={formData.city} 
                    onChange={handleChange} 
                    placeholder="City" 
                    className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                  />
                  <select 
                    name="state" 
                    value={formData.state} 
                    onChange={handleChange} 
                    className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white rounded-lg"
                  >
                    <option value="Delhi">Delhi</option>
                    <option value="Rajasthan">Rajasthan</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="Haryana">Haryana</option>
                    <option value="Punjab">Punjab</option>
                    <option value="Gujarat">Gujarat</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="West Bengal">West Bengal</option>
                    <option value="Madhya Pradesh">Madhya Pradesh</option>
                    <option value="Bihar">Bihar</option>
                    <option value="Uttarakhand">Uttarakhand</option>
                    <option value="Other">Other State</option>
                  </select>
                  <input 
                    type="text" 
                    name="pinCode" 
                    value={formData.pinCode} 
                    onChange={handleChange} 
                    placeholder="PIN code" 
                    className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-lg" 
                  />
                </div>
              </div>
            </section>

            {/* Payment Methods */}
            <section className="mb-10">
              <h2 className="text-lg font-serif tracking-widest text-brand-gold mb-1">SELECT PAYMENT METHOD</h2>
              <p className="text-xs text-gray-400 mb-4 flex items-center gap-1 font-light">
                <Lock className="w-3.5 h-3.5 text-brand-gold" /> Encrypted & secure order placement.
              </p>

              <div className="space-y-3">
                {/* Cash on Delivery option */}
                <label 
                  className={`block border rounded-xl p-4 cursor-pointer transition-all ${
                    formData.payment === "COD" 
                      ? "border-brand-gold bg-brand-gold/10 shadow-md" 
                      : "border-brand-gold/20 bg-brand-light hover:border-brand-gold/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input 
                        type="radio" 
                        name="payment" 
                        value="COD" 
                        checked={formData.payment === "COD"} 
                        onChange={handleChange} 
                        className="w-4 h-4 accent-brand-gold" 
                      />
                      <div className="flex items-center gap-2">
                        <Banknote className="w-5 h-5 text-brand-gold" />
                        <span className="text-sm font-semibold text-white">Cash on Delivery (COD)</span>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Pay on delivery
                    </span>
                  </div>
                  {formData.payment === "COD" && (
                    <p className="mt-2 text-xs text-gray-300 pl-7 font-light">
                      Pay with cash or UPI directly to the courier executive upon receiving your package at your doorstep.
                    </p>
                  )}
                </label>

                {/* Online Payment option */}
                <label 
                  className={`block border rounded-xl p-4 cursor-pointer transition-all ${
                    formData.payment === "ONLINE" 
                      ? "border-brand-gold bg-brand-gold/10 shadow-md" 
                      : "border-brand-gold/20 bg-brand-light hover:border-brand-gold/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input 
                        type="radio" 
                        name="payment" 
                        value="ONLINE" 
                        disabled={!upiAvailable}
                        checked={formData.payment === "ONLINE"} 
                        onChange={handleChange} 
                        className="w-4 h-4 accent-brand-gold" 
                      />
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-brand-gold" />
                        <span className="text-sm font-semibold text-white">Online Payment (UPI)</span>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {upiAvailable ? "Scan & pay" : "Unavailable"}
                    </span>
                  </div>
                  {(!upiAvailable || formData.payment === "ONLINE") && (
                    <p className="mt-2 text-xs text-gray-300 pl-7 font-light">
                      {upiAvailable
                        ? "Scan the store’s QR with your UPI app, then request payment confirmation on WhatsApp."
                        : "UPI payments are currently unavailable. Cash on Delivery is available."}
                    </p>
                  )}
                </label>
              </div>
            </section>

            {/* Action Buttons */}
            <div className="flex justify-between items-center pt-6 border-t border-brand-gold/20">
              <Link href="/cart" className="text-xs uppercase tracking-wider text-gray-400 hover:text-brand-gold transition-colors">
                &lt; Return to cart
              </Link>
              <button 
                onClick={handlePlaceOrderClick}
                disabled={isSubmittingOrder}
                className="bg-brand-gold text-brand-dark px-8 md:px-12 py-4 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-all rounded-lg shadow-xl shadow-brand-gold/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingOrder ? (
                  "Processing Order..."
                ) : formData.payment === "COD" ? (
                  `Place Order (COD) • ₹${total.toLocaleString('en-IN')}`
                ) : (
                  `Continue to UPI Payment • ₹${total.toLocaleString('en-IN')}`
                )}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Order Items Summary Sidebar */}
          <div className="w-full lg:w-2/5 bg-brand-light border border-brand-gold/20 rounded-2xl p-6 md:p-8 h-fit shadow-xl">
            <h3 className="font-serif text-brand-gold tracking-wider text-base uppercase mb-4 pb-2 border-b border-brand-gold/20">
              Cart Summary ({cartItems.reduce((acc, item) => acc + item.quantity, 0)} Items)
            </h3>

            <div className="mb-6 border-b border-brand-gold/20 pb-6 space-y-4 max-h-[360px] overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center gap-4 text-sm">
                  <div className="relative shrink-0">
                    <div className="w-16 h-20 bg-brand-dark border border-brand-gold/20 rounded-md overflow-hidden flex items-center justify-center">
                      <Image src={item.image} alt={item.name} width={64} height={80} className="object-cover w-full h-full" />
                    </div>
                    <span className="absolute -top-2 -right-2 bg-brand-gold text-brand-dark w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-serif text-white mb-0.5 line-clamp-1">{item.name}</h4>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider">
                      {[item.color, item.size, item.blouseOption].filter(Boolean).join(" / ")}
                    </p>
                    <p className="text-[10px] text-brand-gold-light font-mono">ID: {item.id}</p>
                  </div>
                  <div className="text-sm font-bold text-brand-gold shrink-0">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}
              {cartItems.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">Your cart is empty.</p>
              )}
            </div>

            <div className="space-y-3 mb-6 border-b border-brand-gold/20 pb-6 text-sm">
              <div className="flex justify-between text-gray-300">
                <span>Subtotal</span>
                <span className="font-medium text-white">₹{cartTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Shipping Fee</span>
                <span className="font-medium text-white">
                  {shipping === 0 ? <span className="text-emerald-400">FREE</span> : `₹${shipping}`}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center text-lg">
              <span className="font-serif tracking-widest text-white uppercase">Total</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider">INR</span>
                <span className="font-bold text-2xl text-brand-gold">₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
