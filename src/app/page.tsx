"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { Category, Product, ProductVariant, CartItem, CustomOrder } from "@/types";
import CategoryTabs from "@/components/pos/CategoryTabs";
import ProductGrid from "@/components/pos/ProductGrid";
import SearchBar from "@/components/pos/SearchBar";
import VariantModal from "@/components/pos/VariantModal";
import ManualEntryModal from "@/components/pos/ManualEntryModal";
import Cart from "@/components/pos/Cart";
import PaymentModal from "@/components/pos/PaymentModal";
import DailySummaryModal from "@/components/pos/DailySummaryModal";
import ReceiptModal from "@/components/receipt/ReceiptModal";
import CustomOrderModal from "@/components/pos/CustomOrderModal";
import BalancePaymentModal from "@/components/pos/BalancePaymentModal";
import { useAuth } from "@/components/AuthProvider";
import BarcodeScanner from "@/components/barcode/BarcodeScanner";
import Link from "next/link";

type ReadyOrder = CustomOrder & { customer: { name: string; phone: string | null } };

export default function POSPage() {
  const { profile, logout } = useAuth();

  // Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Cart
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Modals
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showDailySummary, setShowDailySummary] = useState(false);
  const [showCustomOrder, setShowCustomOrder] = useState(false);
  const [balanceOrder, setBalanceOrder] = useState<ReadyOrder | null>(null);

  // Ready custom orders (status = 'ready')
  const [readyOrders, setReadyOrders] = useState<ReadyOrder[]>([]);
  const [loadingReady, setLoadingReady] = useState(true);

  const [receiptData, setReceiptData] = useState<{
    orderId: string;
    items: CartItem[];
    total: number;
    paymentMethod: "cash" | "transfer";
    date: string;
  } | null>(null);

  // Fetch ready custom orders
  const fetchReadyOrders = useCallback(async () => {
    setLoadingReady(true);
    const { data } = await supabase
      .from("custom_orders")
      .select("*, customer:customers(name, phone)")
      .eq("status", "ready")
      .order("due_date");
    if (data) setReadyOrders(data as ReadyOrder[]);
    setLoadingReady(false);
  }, []);

  useEffect(() => {
    fetchReadyOrders();
  }, [fetchReadyOrders]);

  // Fetch data from Supabase
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [catRes, prodRes] = await Promise.all([
        supabase.from("categories").select("*").order("name"),
        supabase
          .from("products")
          .select("*, variants:product_variants(*)")
          .order("name"),
      ]);

      if (catRes.data) setCategories(catRes.data);
      if (prodRes.data) {
        setProducts(
          prodRes.data.map((p: Record<string, unknown>) => ({
            ...p,
            variants: p.variants as ProductVariant[],
          })) as Product[]
        );
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  // Filter products
  const filteredProducts = useMemo(() => {
    let result = products;

    if (selectedCategory) {
      result = result.filter((p) => p.category_id === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.variants?.some((v) => v.sku.toLowerCase().includes(q))
      );
    }

    return result;
  }, [products, selectedCategory, searchQuery]);

  // Handle product click
  const handleProductClick = useCallback((product: Product) => {
    const variants = product.variants || [];

    if (variants.length === 0) return;

    if (variants.length === 1) {
      addVariantToCart(product, variants[0]);
    } else {
      setVariantProduct(product);
    }
  }, []);

  // Add variant to cart
  const addVariantToCart = useCallback(
    (product: Product, variant: ProductVariant) => {
      setCartItems((prev) => {
        const existing = prev.find((item) => item.variant_id === variant.id);
        if (existing) {
          return prev.map((item) =>
            item.variant_id === variant.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }

        const label = [variant.size, variant.color].filter(Boolean).join(" / ");
        return [
          ...prev,
          {
            id: crypto.randomUUID(),
            variant_id: variant.id,
            product_name: product.name,
            variant_label: label || null,
            price: variant.price,
            quantity: 1,
            is_manual: false,
          },
        ];
      });
      setVariantProduct(null);
    },
    []
  );

  // Handle barcode scan
  const handleBarcodeScan = useCallback(
    (code: string) => {
      setShowScanner(false);
      // Find variant by SKU
      for (const product of products) {
        const variant = product.variants?.find(
          (v) => v.sku.toLowerCase() === code.toLowerCase()
        );
        if (variant) {
          addVariantToCart(product, variant);
          return;
        }
      }
      // If not found, put it in the search bar
      setSearchQuery(code);
    },
    [products]
  );

  // Add manual item
  const addManualItem = useCallback((name: string, price: number) => {
    setCartItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        variant_id: null,
        product_name: name,
        variant_label: null,
        price,
        quantity: 1,
        is_manual: true,
      },
    ]);
  }, []);

  // Update quantity
  const updateQuantity = useCallback((id: string, qty: number) => {
    if (qty <= 0) {
      setCartItems((prev) => prev.filter((item) => item.id !== id));
    } else {
      setCartItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity: qty } : item))
      );
    }
  }, []);

  // Remove item
  const removeItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Checkout
  const handleCheckout = useCallback(
    async (method: "cash" | "transfer") => {
      const total = cartItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({ total, payment_method: method })
        .select()
        .single();

      if (orderError || !order) {
        alert("เกิดข้อผิดพลาดในการบันทึกออเดอร์");
        return;
      }

      // Create order items
      const orderItems = cartItems.map((item) => ({
        order_id: order.id,
        variant_id: item.variant_id,
        product_name: item.product_name,
        variant_label: item.variant_label,
        price: item.price,
        quantity: item.quantity,
        is_manual: item.is_manual,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) {
        alert("เกิดข้อผิดพลาดในการบันทึกรายการสินค้า");
        return;
      }

      // Deduct stock for non-manual items
      for (const item of cartItems) {
        if (item.variant_id) {
          const { error: stockErr } = await supabase.rpc("decrement_stock", {
            vid: item.variant_id,
            qty: item.quantity,
          });
          if (stockErr) {
            console.error("Stock deduction error:", stockErr);
          }
        }
      }

      // Show receipt
      setReceiptData({
        orderId: order.id,
        items: [...cartItems],
        total,
        paymentMethod: method,
        date: order.created_at,
      });

      // Clear cart
      setCartItems([]);
      setShowPayment(false);
    },
    [cartItems]
  );

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div className="flex h-screen">
      {/* Left Panel - Product Selection */}
      <div className="flex flex-[3] flex-col overflow-hidden border-r border-gray-200 bg-gray-50">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">JRPOS</h1>
            <p className="text-xs text-gray-500">ระบบขายหน้าร้าน</p>
          </div>
          <div className="flex items-center gap-3">
            {profile && (
              <span className="text-xs text-gray-500">{profile.display_name}</span>
            )}
            <button
              onClick={() => setShowCustomOrder(true)}
              className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-600 hover:bg-purple-100"
            >
              ✂️ สั่งตัด
            </button>
            {profile?.role === "admin" && (
              <button
                onClick={() => setShowDailySummary(true)}
                className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-100"
              >
                ปิดยอด
              </button>
            )}
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
              >
                จัดการ
              </Link>
            )}
            <button
              onClick={logout}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50"
            >
              ออก
            </button>
          </div>
        </div>

        {/* Search & Manual Entry */}
        <div className="border-b border-gray-200 bg-white px-4 py-3">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onManualEntry={() => setShowManualEntry(true)}
            onScan={() => setShowScanner(true)}
          />
        </div>

        {/* Category Tabs */}
        <div className="border-b border-gray-200 bg-white px-4 py-3">
          <CategoryTabs
            categories={categories}
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center text-gray-400">
              กำลังโหลดสินค้า...
            </div>
          ) : (
            <ProductGrid
              products={filteredProducts}
              onSelect={handleProductClick}
            />
          )}
        </div>

        {/* รับงานตัด — Ready custom orders */}
        <div className="border-t border-gray-200 bg-white">
          <div className="px-4 py-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">รับงานตัด</h2>
            {readyOrders.length > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                {readyOrders.length} รายการ
              </span>
            )}
          </div>
          {loadingReady ? (
            <p className="px-4 pb-3 text-xs text-gray-400">กำลังโหลด...</p>
          ) : readyOrders.length === 0 ? (
            <p className="px-4 pb-3 text-xs text-gray-400">ไม่มีงานที่รอรับ</p>
          ) : (
            <ul className="max-h-40 overflow-y-auto divide-y divide-gray-100 pb-1">
              {readyOrders.map((order) => {
                const balance = order.total_price - order.deposit;
                return (
                  <li
                    key={order.id}
                    className="flex items-center justify-between px-4 py-2 hover:bg-amber-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {order.customer.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.customer.phone ?? "—"}
                        {" · "}
                        ครบ{" "}
                        {new Date(order.due_date).toLocaleDateString("th-TH", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                    </div>
                    <div className="ml-3 flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-amber-700">
                        ฿{balance.toLocaleString()}
                      </span>
                      <button
                        onClick={() => setBalanceOrder(order)}
                        className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                      >
                        รับเงิน
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Right Panel - Cart */}
      <div className="flex w-[380px] shrink-0 flex-col bg-white">
        <Cart
          items={cartItems}
          onUpdateQty={updateQuantity}
          onRemove={removeItem}
          onCheckout={() => setShowPayment(true)}
        />
      </div>

      {/* Modals */}
      {variantProduct && (
        <VariantModal
          product={variantProduct}
          onSelect={(v) => addVariantToCart(variantProduct, v)}
          onClose={() => setVariantProduct(null)}
        />
      )}

      {showManualEntry && (
        <ManualEntryModal
          onAdd={addManualItem}
          onClose={() => setShowManualEntry(false)}
        />
      )}

      {showPayment && (
        <PaymentModal
          total={cartTotal}
          onConfirm={handleCheckout}
          onClose={() => setShowPayment(false)}
        />
      )}

      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScan}
          onClose={() => setShowScanner(false)}
        />
      )}

      {showDailySummary && (
        <DailySummaryModal onClose={() => setShowDailySummary(false)} />
      )}

      {showCustomOrder && (
        <CustomOrderModal
          onClose={() => setShowCustomOrder(false)}
          onSuccess={() => setShowCustomOrder(false)}
        />
      )}

      {balanceOrder && (
        <BalancePaymentModal
          order={balanceOrder}
          onConfirm={(orderId) => {
            setReadyOrders((prev) => prev.filter((o) => o.id !== orderId));
            setBalanceOrder(null);
          }}
          onClose={() => setBalanceOrder(null)}
        />
      )}

      {receiptData && (
        <ReceiptModal
          orderId={receiptData.orderId}
          items={receiptData.items}
          total={receiptData.total}
          paymentMethod={receiptData.paymentMethod}
          date={receiptData.date}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}
