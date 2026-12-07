import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { buildWhatsAppOrderMessage, whatsappLink } from "@/lib/notify";
import { STATUS_LABEL, STATUS_STYLE, OrderStatus } from "@/lib/orderStatus";

type OrderRow = {
  id: string;
  customer_name?: string;
  customer_phone?: string;
  status: string;
  total_inr: number;
  subtotal_inr: number;
  delivery_fee_inr: number;
  delivery_address: string;
  delivery_distance_km: number;
  upi_reference: string | null;
  created_at: string;
  order_items: {
    product_name: string;
    quantity: number;
    line_total_inr: number;
    variant?: string;
    pack_items?: string[];
  }[];
};

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    (async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, customer_name, customer_phone, status, total_inr, subtotal_inr, delivery_fee_inr, delivery_address, delivery_distance_km, upi_reference, created_at, order_items(product_name, quantity, line_total_inr, variant, pack_items)")
        .eq("user_id", user.id)
        .neq("status", "pending_payment")
        .order("created_at", { ascending: false });
      if (!error && data) {
        setOrders(
          data
            .filter((o: any) => o.status !== "pending_payment")
            .map((o: any) => ({
              ...o,
              total_inr: Number(o.total_inr),
              subtotal_inr: Number(o.subtotal_inr),
              delivery_fee_inr: Number(o.delivery_fee_inr),
              delivery_distance_km: Number(o.delivery_distance_km),
              order_items: (o.order_items ?? []).map((it: any) => ({
                ...it,
                line_total_inr: Number(it.line_total_inr),
                pack_items: Array.isArray(it.pack_items) ? it.pack_items : [],
              })),
            }))
        );
      }
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-32 pb-16 section-container">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-5xl md:text-6xl mb-8"
        >
          Order <span className="text-gradient">History</span>
        </motion.h1>

        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : orders.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-6">No orders yet.</p>
            <Button variant="hero" asChild>
              <Link to="/#products">Start Shopping</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <motion.div
                key={o.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-border/50 rounded-2xl p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Order #{o.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(o.created_at), "PPp")}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${
                      STATUS_STYLE[(o.status as OrderStatus)] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {STATUS_LABEL[(o.status as OrderStatus)] ?? o.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="space-y-1 mb-4 text-sm">
                  {o.order_items.map((it, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{it.product_name} × {it.quantity}</span>
                        <span>
                          {it.line_total_inr === 0 ? (
                            <>
                              <span className="line-through text-xs text-muted-foreground mr-1.5 font-normal">₹300.00</span>
                              <span className="text-primary font-bold">FREE</span>
                            </>
                          ) : (
                            `₹${it.line_total_inr.toFixed(2)}`
                          )}
                        </span>
                      </div>
                      {it.pack_items && it.pack_items.length > 0 && (
                        <p className="text-xs text-primary/80 pl-2 mt-0.5">
                          ↳ Includes: {it.pack_items.join(", ")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <div className="border-t border-border/50 pt-3 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery to ({o.delivery_distance_km.toFixed(2)} km)</span>
                    <span>₹{o.delivery_fee_inr.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.delivery_address}</p>
                  <div className="flex justify-between font-display text-lg pt-2">
                    <span>Total</span>
                    <span className="text-gradient">₹{o.total_inr.toFixed(2)}</span>
                  </div>
                  {o.upi_reference && (
                    o.upi_reference.startsWith("pay_") ? (
                      <p className="text-xs text-muted-foreground font-semibold text-primary">Razorpay ID: {o.upi_reference}</p>
                    ) : o.upi_reference.startsWith("COUPON-") ? (
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Confirmed via 100% Off Coupon: {o.upi_reference.replace("COUPON-", "")}
                      </p>
                    ) : o.upi_reference.startsWith("data:image/") ? (
                      <p className="text-xs text-muted-foreground">Payment Screenshot Uploaded</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">UPI Ref: {o.upi_reference}</p>
                    )
                  )}
                </div>
                <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-border/50">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-[#25D366]/40 hover:bg-[#25D366]/10 text-foreground flex items-center gap-1.5"
                    onClick={() => {
                      const msg = buildWhatsAppOrderMessage({
                        orderId: o.id,
                        customerName: o.customer_name || (user?.email ? user.email.split("@")[0] : "Customer"),
                        customerPhone: o.customer_phone || "",
                        address: o.delivery_address,
                        distanceKm: o.delivery_distance_km,
                        subtotal: o.subtotal_inr,
                        deliveryFee: o.delivery_fee_inr,
                        total: o.total_inr,
                        paymentStatus: o.status,
                        upiReference: o.upi_reference,
                        createdAt: o.created_at,
                        items: o.order_items.map((it) => ({
                          name: it.product_name,
                          quantity: it.quantity,
                          lineTotal: it.line_total_inr,
                        })),
                      });
                      window.open(whatsappLink(msg), "_blank", "noopener");
                    }}
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                    WhatsApp Receipt
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
