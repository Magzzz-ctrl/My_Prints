import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Flame,
  Image as ImageIcon,
  MessageSquareWarning,
  Package,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../api/axios';
import { useNotificationStore } from '../store/useNotificationStore';
import { safeDesignPreviewUrl } from '../utils/shirtTemplates';
import { OrderTimeline } from '../components/orders/OrderTimeline';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Textarea } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';

const TABS = [
  { id: 'orders', label: 'Orders & Mockup Approvals', icon: Package },
  { id: 'designs', label: 'Uploaded Designs', icon: ImageIcon },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export function CustomerDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'orders';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [orders, setOrders] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMap, setFeedbackMap] = useState({});

  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllRead } =
    useNotificationStore();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, dRes, pRes] = await Promise.all([
        api.get('/orders/my'),
        api.get('/uploads'),
        api.get('/payments/my'),
      ]);
      setOrders(oRes.data.orders || []);
      setDesigns(dRes.data.designs || []);
      setPayments(pRes.data.payments || []);
      fetchNotifications();
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleMockupDecision = async (orderId, versionId, decision) => {
    const feedback = feedbackMap[versionId] || '';
    if (decision !== 'approved' && !feedback.trim()) {
      toast.error('Please enter feedback explaining requested changes or rejection.');
      return;
    }

    try {
      await api.patch(`/orders/${orderId}/mockups/${versionId}/respond`, {
        decision,
        feedback,
      });
      toast.success(`Mockup ${decision.replace('_', ' ')}!`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit response');
    }
  };

  const handleMarkUrgent = async (orderId) => {
    try {
      await api.post(`/orders/${orderId}/urgent`);
      toast.success('Order marked URGENT! Admins have been notified.');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to escalate');
    }
  };

  const handlePayWithRazorpay = async (order) => {
    try {
      const res = await api.post('/payments/razorpay/create-order', {
        orderId: order._id,
      });
      const { razorpayOrder, keyId } = res.data;

      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay({
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: 'MyPrints Studio',
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrder.id,
        handler: async (response) => {
          await api.post('/payments/razorpay/verify', {
            orderId: order._id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          toast.success('Payment verified!');
          loadAll();
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Razorpay checkout unavailable');
    }
  };

  const handleDeleteDesign = async (id) => {
    try {
      await api.delete(`/uploads/${id}`);
      setDesigns((prev) => prev.filter((d) => d._id !== id));
      toast.success('Design removed');
    } catch {
      toast.error('Could not delete design');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Customer Studio Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your 8-step order pipeline, compare & approve mockups, and manage uploads.
          </p>
        </div>
        <Link to="/studio">
          <Button>Create New Custom Order</Button>
        </Link>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTab(t.id);
              setSearchParams(t.id === 'orders' ? {} : { tab: t.id });
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
              activeTab === t.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <t.icon className="h-4 w-4" />
            <span>{t.label}</span>
            {t.id === 'notifications' && unreadCount > 0 && (
              <Badge variant="danger" className="ml-1">
                {unreadCount}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <>
          {/* ORDERS & MOCKUP APPROVALS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              {orders.length === 0 ? (
                <Card className="p-10 text-center space-y-3">
                  <p className="text-muted-foreground">You haven’t placed any orders yet.</p>
                  <Link to="/studio">
                    <Button>Design Your First T-Shirt</Button>
                  </Link>
                </Card>
              ) : (
                orders.map((order) => (
                  <Card key={order._id} className="overflow-hidden">
                    <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3 border-b border-border/60 bg-muted/20">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle>{order.orderNumber}</CardTitle>
                          <Badge>{order.status}</Badge>
                          {order.isUrgent && (
                            <Badge variant="danger">
                              <Flame className="h-3 w-3" /> URGENT
                            </Badge>
                          )}
                          <Badge variant="secondary">{order.deliveryOption}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Expected Delivery:{' '}
                          <strong>
                            {new Date(order.expectedDeliveryDate).toDateString()}
                          </strong>{' '}
                          · Total: <strong>₹{order.totalAmount}</strong> ({order.paymentMethod} ·{' '}
                          {order.paymentStatus})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {order.paymentMethod === 'RAZORPAY' &&
                          order.paymentStatus === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handlePayWithRazorpay(order)}
                              className="gap-1.5"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Pay Now
                            </Button>
                          )}
                        {!order.isUrgent && order.status !== 'Delivered' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleMarkUrgent(order._id)}
                            className="gap-1.5 border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                          >
                            <Flame className="h-3.5 w-3.5" />
                            Escalate Urgent
                          </Button>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="pt-6 space-y-6">
                      {/* 8-Step Visual Timeline */}
                      <OrderTimeline currentStatus={order.status} />

                      {/* Order Items Summary */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {order.items?.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 rounded-xl border border-border p-3 bg-muted/10"
                          >
                            <div className="flex gap-2 shrink-0">
                              {item.overlayPreviewUrl || item.customImageUrl ? (
                                <img
                                  src={safeDesignPreviewUrl(
                                    item.overlayPreviewUrl,
                                    item.customImageUrl
                                  )}
                                  alt={`${item.productName} front`}
                                  title="Front Design"
                                  className="h-16 w-16 rounded-lg object-cover border border-border"
                                />
                              ) : (
                                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted text-[11px] text-muted-foreground">
                                  Front
                                </div>
                              )}
                              {(item.backOverlayPreviewUrl || item.backImageUrl) && (
                                <img
                                  src={safeDesignPreviewUrl(
                                    item.backOverlayPreviewUrl,
                                    item.backImageUrl
                                  )}
                                  alt={`${item.productName} back`}
                                  title="Backside Design"
                                  className="h-16 w-16 rounded-lg object-cover border border-primary/50"
                                />
                              )}
                            </div>
                            <div className="text-xs space-y-1">
                              <p className="font-semibold text-sm">{item.productName}</p>
                              <p className="text-muted-foreground flex flex-wrap items-center gap-1.5">
                                {item.colorHex && (
                                  <span
                                    className="inline-block h-3 w-3 rounded-full border border-border"
                                    style={{ backgroundColor: item.colorHex }}
                                  />
                                )}
                                <span>{item.color}</span>
                                <span>· Size {item.size}</span>
                                <span>· Qty {item.quantity}</span>
                                {item.printSide && (
                                  <span className="uppercase text-[10px] font-semibold text-primary">
                                    ({item.printSide} print)
                                  </span>
                                )}
                              </p>
                              {item.printInstructions && (
                                <p className="text-muted-foreground italic">
                                  “{item.printInstructions}”
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Mockup Version Comparison & Approval Workflow */}
                      <div className="space-y-3 border-t border-border/60 pt-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-semibold">
                            Studio Design Mockups ({order.mockupVersions?.length || 0})
                          </h4>
                          <span className="text-xs text-muted-foreground">
                            Compare versions and approve before printing begins
                          </span>
                        </div>

                        {!order.mockupVersions?.length ? (
                          <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border p-4">
                            Our studio designer is preparing your v1 mockup proof. You will get a notification as soon as it is ready.
                          </p>
                        ) : (
                          <div className="grid gap-4 md:grid-cols-2">
                            {order.mockupVersions.map((m) => (
                              <div
                                key={m._id}
                                className="rounded-xl border border-border p-4 space-y-3 bg-card"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-semibold">
                                    Mockup Version v{m.version}
                                  </span>
                                  <Badge
                                    variant={
                                      m.status === 'approved'
                                        ? 'success'
                                        : m.status === 'rejected'
                                        ? 'danger'
                                        : m.status === 'changes_requested'
                                        ? 'warning'
                                        : 'info'
                                    }
                                  >
                                    {m.status.replace('_', ' ')}
                                  </Badge>
                                </div>

                                <img
                                  src={m.imageUrl}
                                  alt={`Mockup v${m.version}`}
                                  className="h-52 w-full rounded-lg object-contain bg-zinc-950 border border-border"
                                />

                                {m.notes && (
                                  <p className="text-xs text-muted-foreground">
                                    Studio note: {m.notes}
                                  </p>
                                )}

                                {m.customerFeedback && (
                                  <p className="text-xs rounded-lg bg-muted/40 p-2">
                                    Your feedback: {m.customerFeedback}
                                  </p>
                                )}

                                {m.status === 'pending' && (
                                  <div className="space-y-2 pt-1">
                                    <Textarea
                                      placeholder="Optional notes (required if rejecting or requesting modifications)..."
                                      value={feedbackMap[m._id] || ''}
                                      onChange={(e) =>
                                        setFeedbackMap((prev) => ({
                                          ...prev,
                                          [m._id]: e.target.value,
                                        }))
                                      }
                                      className="min-h-[64px] text-xs"
                                    />
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        size="sm"
                                        variant="emerald"
                                        onClick={() =>
                                          handleMockupDecision(order._id, m._id, 'approved')
                                        }
                                        className="gap-1 flex-1"
                                      >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Approve Design
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          handleMockupDecision(
                                            order._id,
                                            m._id,
                                            'changes_requested'
                                          )
                                        }
                                        className="gap-1 flex-1"
                                      >
                                        <MessageSquareWarning className="h-3.5 w-3.5" />
                                        Request Changes
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() =>
                                          handleMockupDecision(order._id, m._id, 'rejected')
                                        }
                                        className="gap-1"
                                      >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Reject
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* UPLOADED DESIGNS GALLERY */}
          {activeTab === 'designs' && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {designs.length === 0 ? (
                <Card className="sm:col-span-2 lg:col-span-4 p-10 text-center text-muted-foreground">
                  No uploaded artwork yet. Upload your first design in the Design Studio.
                </Card>
              ) : (
                designs.map((d) => (
                  <Card key={d._id} className="overflow-hidden">
                    <img
                      src={d.imageUrl}
                      alt={d.originalFilename}
                      className="h-44 w-full object-contain bg-zinc-950 p-3"
                    />
                    <CardContent className="pt-4 space-y-2">
                      <p className="text-sm font-medium truncate">{d.originalFilename}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        Template: {d.shirtTemplate} · {d.format?.toUpperCase()}
                      </p>
                      <div className="flex justify-between items-center pt-1">
                        <a
                          href={safeDesignPreviewUrl(d.overlayPreviewUrl, d.imageUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          View Preview
                        </a>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteDesign(d._id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-400" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}

          {/* PAYMENT HISTORY */}
          {activeTab === 'payments' && (
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                          <th className="py-2 pr-4">Order</th>
                          <th className="py-2 pr-4">Method</th>
                          <th className="py-2 pr-4">Amount</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((p) => (
                          <tr key={p._id} className="border-b border-border/50">
                            <td className="py-3 pr-4 font-medium">
                              {p.order?.orderNumber || '—'}
                            </td>
                            <td className="py-3 pr-4">{p.method}</td>
                            <td className="py-3 pr-4 font-semibold">₹{p.amount}</td>
                            <td className="py-3 pr-4">
                              <Badge variant={p.status === 'paid' ? 'success' : 'warning'}>
                                {p.status}
                              </Badge>
                            </td>
                            <td className="py-3 text-xs text-muted-foreground">
                              {new Date(p.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Real-Time Notifications</CardTitle>
                {unreadCount > 0 && (
                  <Button variant="outline" size="sm" onClick={markAllRead}>
                    Mark all read
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">You are all caught up.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n._id}
                      onClick={() => !n.isRead && markAsRead(n._id)}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                        n.isRead ? 'border-border/60 opacity-75' : 'border-primary/40 bg-primary/5'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={n.type === 'URGENT' ? 'danger' : 'info'}>
                            {n.type}
                          </Badge>
                          <p className="text-sm font-semibold">{n.title}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">{n.message}</p>
                      </div>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
