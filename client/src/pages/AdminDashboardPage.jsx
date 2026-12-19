import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  IndianRupee,
  MapPin,
  Package,
  Search,
  Send,
  Shirt,
  Upload,
  Users,
} from 'lucide-react';
import { api } from '../api/axios';
import { safeDesignPreviewUrl } from '../utils/shirtTemplates';
import { ORDER_STEPS } from '../components/orders/OrderTimeline';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const ADMIN_TABS = [
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'designs', label: 'Customer Designs', icon: ImageIcon },
  { id: 'payments', label: 'Payment History', icon: CreditCard },
  { id: 'inventory', label: 'MV Fashion Inventory', icon: Boxes },
  { id: 'schedules', label: 'Print Capacity', icon: CalendarClock },
  { id: 'customers', label: 'Customers & Alerts', icon: Users },
];

export function AdminDashboardPage() {
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [payments, setPayments] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [newStockForm, setNewStockForm] = useState({
    productId: '',
    color: 'Midnight Black',
    size: 'M',
    stockCount: 50,
  });

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [collapsedOrders, setCollapsedOrders] = useState({});

  const [mockupNotes, setMockupNotes] = useState({});
  const [uploadingOrderId, setUploadingOrderId] = useState('');
  const [stockDrafts, setStockDrafts] = useState({});

  const [scheduleForm, setScheduleForm] = useState({
    date: new Date().toISOString().split('T')[0],
    dailyCapacity: 50,
    notes: '',
  });

  const [broadcast, setBroadcast] = useState({
    recipientId: '',
    title: '',
    message: '',
  });

  const loadAdminData = useCallback(async () => {
    try {
      const [sRes, oRes, desRes, payRes, iRes, prodRes, schRes, cRes] = await Promise.all([
        api.get('/users/admin/stats'),
        api.get('/orders/admin/all'),
        api.get('/uploads/admin/all'),
        api.get('/payments/admin/all'),
        api.get('/inventory'),
        api.get('/products'),
        api.get('/schedules'),
        api.get('/users/customers'),
      ]);
      setStats(sRes.data.stats);
      setOrders(oRes.data.orders || []);
      setDesigns(desRes.data.designs || []);
      setPayments(payRes.data.payments || []);
      setInventory(iRes.data.inventory || []);
      const prodList = prodRes.data.products || [];
      setProducts(prodList);
      if (prodList.length) {
        setNewStockForm((prev) => ({
          ...prev,
          productId: prev.productId || prodList[0]._id,
        }));
      }
      setSchedules(schRes.data.schedules || []);
      setCustomers(cRes.data.customers || []);
    } catch {
      toast.error('Failed to load admin console data');
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleStatusChange = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      toast.success(`Order status updated to "${status}"`);
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleMockupUpload = async (orderId, file) => {
    if (!file) return;
    setUploadingOrderId(orderId);
    try {
      const formData = new FormData();
      formData.append('mockup', file);
      formData.append('notes', mockupNotes[orderId] || '');
      await api.post(`/orders/${orderId}/mockups`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Mockup uploaded & customer notified!');
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mockup upload failed');
    } finally {
      setUploadingOrderId('');
    }
  };

  const handleStockSave = async (inv) => {
    const draftValue = stockDrafts[inv._id];
    const nextStock = draftValue !== undefined ? Number(draftValue) : inv.stockCount;
    try {
      await api.put('/inventory', {
        productId: inv.product?._id,
        color: inv.color,
        size: inv.size,
        stockCount: nextStock,
      });
      toast.success(`Updated ${inv.product?.name} (${inv.color} / ${inv.size})`);
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Inventory update failed');
    }
  };

  const handleScheduleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/schedules', scheduleForm);
      toast.success('Daily print capacity saved');
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Schedule update failed');
    }
  };

  const handleBroadcastSend = async (e) => {
    e.preventDefault();
    try {
      await api.post('/notifications/broadcast', broadcast);
      toast.success('Notification dispatched!');
      setBroadcast({ recipientId: '', title: '', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send notification');
    }
  };

  const handlePaymentStatusUpdate = async (paymentId, status) => {
    try {
      await api.patch(`/payments/${paymentId}/status`, { status });
      toast.success(`Payment marked as ${status}`);
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update payment status');
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus =
      orderStatusFilter === 'all'
        ? true
        : orderStatusFilter === 'urgent'
        ? o.isUrgent
        : o.status === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.orderNumber?.toLowerCase().includes(q) ||
      o.user?.name?.toLowerCase().includes(q) ||
      o.user?.email?.toLowerCase().includes(q) ||
      o.shippingAddress?.city?.toLowerCase().includes(q) ||
      o.items?.some((it) => it.color?.toLowerCase().includes(q) || it.productName?.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const filteredPayments = payments.filter((p) => {
    const q = paymentSearch.trim().toLowerCase();
    return (
      !q ||
      p.order?.orderNumber?.toLowerCase().includes(q) ||
      p.user?.name?.toLowerCase().includes(q) ||
      p.user?.email?.toLowerCase().includes(q) ||
      p.method?.toLowerCase().includes(q)
    );
  });

  const maxTrendRevenue = Math.max(
    1,
    ...(stats?.dailyTrend?.map((d) => d.revenue) || [1])
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge>Admin Operations Console</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Studio Production & Analytics
          </h1>
        </div>
        {stats?.urgentCount > 0 && (
          <Badge variant="danger" className="px-3 py-1.5">
            <Flame className="h-4 w-4" />
            {stats.urgentCount} Urgent Order(s) in Queue
          </Badge>
        )}
      </div>

      {/* KPI CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Orders', value: stats?.totalOrders ?? 0, icon: Package },
          { label: 'Pending Queue', value: stats?.pendingOrders ?? 0, icon: CalendarClock },
          { label: 'Completed', value: stats?.completedOrders ?? 0, icon: CheckCircle2 },
          {
            label: 'Revenue (₹)',
            value: `₹${stats?.projectedRevenue ?? 0}`,
            icon: IndianRupee,
          },
          { label: 'Customers', value: stats?.customerCount ?? 0, icon: Users },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className="mt-1 font-display text-2xl font-bold">{kpi.value}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <kpi.icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ANALYTICS CHARTS */}
      {stats && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                7-Day Revenue & Order Volume
              </CardTitle>
              <span className="text-xs text-muted-foreground">INR (₹)</span>
            </CardHeader>
            <CardContent>
              <div className="flex h-44 items-end gap-3 pt-4">
                {stats.dailyTrend?.map((d) => {
                  const pct = Math.max(8, Math.round((d.revenue / maxTrendRevenue) * 100));
                  return (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground">
                        ₹{d.revenue}
                      </span>
                      <div className="w-full flex items-end justify-center h-28 bg-muted/30 rounded-lg overflow-hidden p-1">
                        <div
                          className="w-full rounded-md bg-gradient-to-t from-violet-600 to-indigo-400 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {d.date}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Low-Stock & Status Alerts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats.lowStockItems?.length > 0 ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
                  <p className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {stats.lowStockItems.length} Low-Stock Variant(s)
                  </p>
                  {stats.lowStockItems.slice(0, 3).map((item) => (
                    <p key={item._id} className="text-xs text-muted-foreground">
                      • {item.product?.name} ({item.color}/{item.size}):{' '}
                      <strong>{item.stockCount} left</strong>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-400">All inventory levels healthy.</p>
              )}

              <div className="space-y-2 pt-1">
                {stats.statusDistribution?.map((st) => (
                  <div key={st.status} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{st.status}</span>
                    <Badge variant="secondary">{st.count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ADMIN TABS */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
              tab === t.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-card border border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDERS & FULL OWNER INSPECTOR */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search order #, customer, city, color, product..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-xs font-medium"
            >
              <option value="all">All Orders ({orders.length})</option>
              <option value="urgent">Urgent Only</option>
              {ORDER_STEPS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              No orders match your filter.
            </Card>
          ) : (
            filteredOrders.map((order) => {
              const isExpanded = !collapsedOrders[order._id];
              return (
                <Card key={order._id}>
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-base">
                            {order.orderNumber}
                          </span>
                          {order.isUrgent && (
                            <Badge variant="danger">
                              <Flame className="h-3 w-3" /> URGENT (Score {order.priorityScore})
                            </Badge>
                          )}
                          <Badge variant="secondary">{order.deliveryOption}</Badge>
                          <Badge>{order.status}</Badge>
                          <Badge variant={order.paymentStatus === 'paid' ? 'success' : 'warning'}>
                            {order.paymentMethod} · {order.paymentStatus}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Customer: <strong>{order.user?.name}</strong> ({order.user?.email}
                          {order.user?.phone ? ` · ${order.user.phone}` : ''}) · Expected:{' '}
                          {new Date(order.expectedDeliveryDate).toDateString()} · Total:{' '}
                          <strong>₹{order.totalAmount}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order._id, e.target.value)}
                          className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                        >
                          {ORDER_STEPS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setCollapsedOrders((prev) => ({
                              ...prev,
                              [order._id]: !prev[order._id],
                            }))
                          }
                          className="gap-1"
                        >
                          {isExpanded ? (
                            <>
                              Hide Details <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              View Details <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="grid gap-4 lg:grid-cols-12 border-t border-border/60 pt-4">
                        {/* Customer Shipping Address & Payment Breakdown */}
                        <div className="lg:col-span-4 space-y-3">
                          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
                            <p className="text-xs font-semibold flex items-center gap-1.5 text-primary">
                              <MapPin className="h-3.5 w-3.5" />
                              Customer Shipping Address
                            </p>
                            <p className="text-xs font-medium">
                              {order.shippingAddress?.fullName} · {order.shippingAddress?.phone}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {order.shippingAddress?.line1}
                              {order.shippingAddress?.line2
                                ? `, ${order.shippingAddress.line2}`
                                : ''}
                              <br />
                              {order.shippingAddress?.city}, {order.shippingAddress?.state} —{' '}
                              {order.shippingAddress?.postalCode}
                              <br />
                              {order.shippingAddress?.country || 'India'}
                            </p>
                          </div>

                          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1 text-xs">
                            <p className="font-semibold flex items-center gap-1.5 text-primary pb-1">
                              <CreditCard className="h-3.5 w-3.5" />
                              Payment Breakdown
                            </p>
                            <div className="flex justify-between text-muted-foreground">
                              <span>Subtotal</span>
                              <span>₹{order.subtotal}</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>Delivery ({order.deliveryOption})</span>
                              <span>₹{order.deliveryFee}</span>
                            </div>
                            <div className="flex justify-between font-semibold border-t border-border/60 pt-1">
                              <span>Total ({order.paymentMethod})</span>
                              <span>₹{order.totalAmount}</span>
                            </div>
                          </div>
                        </div>

                        {/* Selected Garments, Color, Size, Artwork & Mockup Versions */}
                        <div className="lg:col-span-8 space-y-3">
                          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
                            <p className="text-xs font-semibold flex items-center gap-1.5 text-primary">
                              <Shirt className="h-3.5 w-3.5" />
                              Ordered Garments & Custom Print Specs ({order.items?.length || 0})
                            </p>

                            <div className="space-y-2.5">
                              {order.items?.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border/70 bg-card/70 p-3"
                                >
                                  <div className="flex items-start gap-3">
                                    <div className="flex gap-2 shrink-0">
                                      {item.overlayPreviewUrl || item.customImageUrl ? (
                                        <a
                                          href={safeDesignPreviewUrl(
                                            item.overlayPreviewUrl,
                                            item.customImageUrl
                                          )}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="shrink-0 group relative"
                                          title="Open Front artwork"
                                        >
                                          <img
                                            src={safeDesignPreviewUrl(
                                              item.overlayPreviewUrl,
                                              item.customImageUrl
                                            )}
                                            alt={`${item.productName} front`}
                                            className="h-16 w-16 rounded-lg object-cover border border-border"
                                          />
                                          <span className="absolute top-0.5 left-0.5 rounded bg-black/75 px-1 text-[9px] text-white">
                                            Front
                                          </span>
                                          <ExternalLink className="h-3 w-3 absolute bottom-1 right-1 text-white bg-black/70 rounded p-0.5" />
                                        </a>
                                      ) : (
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted text-[10px] text-muted-foreground">
                                          Front
                                        </div>
                                      )}
                                      {(item.backOverlayPreviewUrl || item.backImageUrl) && (
                                        <a
                                          href={safeDesignPreviewUrl(
                                            item.backOverlayPreviewUrl,
                                            item.backImageUrl
                                          )}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="shrink-0 group relative"
                                          title="Open Backside artwork"
                                        >
                                          <img
                                            src={safeDesignPreviewUrl(
                                              item.backOverlayPreviewUrl,
                                              item.backImageUrl
                                            )}
                                            alt={`${item.productName} back`}
                                            className="h-16 w-16 rounded-lg object-cover border border-primary/60"
                                          />
                                          <span className="absolute top-0.5 left-0.5 rounded bg-primary px-1 text-[9px] text-white">
                                            Back
                                          </span>
                                          <ExternalLink className="h-3 w-3 absolute bottom-1 right-1 text-white bg-black/70 rounded p-0.5" />
                                        </a>
                                      )}
                                    </div>
                                    <div className="space-y-1 text-xs">
                                      <p className="font-semibold text-sm">
                                        {item.productName}{' '}
                                        {item.product?.category && (
                                          <span className="text-[11px] font-normal text-muted-foreground capitalize">
                                            ({item.product.category}
                                            {item.product.fabricWeightGsm
                                              ? ` · ${item.product.fabricWeightGsm} GSM`
                                              : ''}
                                            )
                                          </span>
                                        )}
                                      </p>
                                      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                          {item.colorHex && (
                                            <span
                                              className="h-3 w-3 rounded-full border border-border"
                                              style={{ backgroundColor: item.colorHex }}
                                            />
                                          )}
                                          Color: {item.color}
                                        </span>
                                        <span>·</span>
                                        <span>
                                          Size: <strong>{item.size}</strong>
                                        </span>
                                        <span>·</span>
                                        <span>
                                          Qty: <strong>{item.quantity}</strong>
                                        </span>
                                        <span>·</span>
                                        <span className="uppercase text-primary font-semibold">
                                          Sides: {item.printSide || 'front'}
                                        </span>
                                        <span>·</span>
                                        <span>₹{item.unitPrice}/pc</span>
                                      </div>
                                      {item.placementConfig && (
                                        <p className="text-[11px] text-muted-foreground">
                                          Front Scale: {Math.round((item.placementConfig.scale || 1) * 100)}%
                                          {(item.backImageUrl || item.printSide === 'back' || item.printSide === 'both') &&
                                            item.backPlacementConfig &&
                                            ` · Back Scale: ${Math.round((item.backPlacementConfig.scale || 1) * 100)}%`}
                                        </p>
                                      )}
                                      {item.printInstructions && (
                                        <p className="text-[11px] text-amber-400/90">
                                          Print Note: “{item.printInstructions}”
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-1 shrink-0 text-right">
                                    {item.customImageUrl && (
                                      <a
                                        href={item.customImageUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] text-primary hover:underline"
                                      >
                                        Download Front Art ↗
                                      </a>
                                    )}
                                    {item.backImageUrl && (
                                      <a
                                        href={item.backImageUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] text-primary hover:underline"
                                      >
                                        Download Back Art ↗
                                      </a>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Mockup Version History & Customer Feedback */}
                          {order.mockupVersions?.length > 0 && (
                            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
                              <p className="text-xs font-semibold">
                                Mockup Proofs & Customer Approval Status
                              </p>
                              <div className="grid gap-2 sm:grid-cols-2">
                                {order.mockupVersions.map((m) => (
                                  <div
                                    key={m._id}
                                    className="flex items-center gap-2.5 rounded-lg border border-border bg-card/70 p-2 text-xs"
                                  >
                                    <a href={m.imageUrl} target="_blank" rel="noreferrer">
                                      <img
                                        src={m.imageUrl}
                                        alt={`v${m.version}`}
                                        className="h-12 w-12 rounded object-cover border border-border"
                                      />
                                    </a>
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="font-semibold">v{m.version}</span>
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
                                      {m.customerFeedback && (
                                        <p className="text-[11px] text-muted-foreground truncate">
                                          Feedback: {m.customerFeedback}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Upload Mockup Version */}
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                      <Input
                        placeholder="Mockup proof note (e.g. Adjusted logo 10% larger)..."
                        value={mockupNotes[order._id] || ''}
                        onChange={(e) =>
                          setMockupNotes((prev) => ({
                            ...prev,
                            [order._id]: e.target.value,
                          }))
                        }
                        className="flex-1 min-w-[220px] h-9 text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground cursor-pointer hover:bg-primary/90">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingOrderId === order._id
                          ? 'Uploading Mockup...'
                          : `Upload Mockup v${(order.mockupVersions?.length || 0) + 1}`}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleMockupUpload(order._id, e.target.files?.[0])}
                        />
                      </label>
                      <span className="text-xs text-muted-foreground">
                        Versions: {order.mockupVersions?.length || 0}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: CUSTOMER DESIGNS MONITOR */}
      {tab === 'designs' && (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Customer Designs ({designs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {designs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No customer designs uploaded yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {designs.map((d) => (
                  <div
                    key={d._id}
                    className="rounded-xl border border-border bg-card overflow-hidden flex flex-col justify-between"
                  >
                    <a
                      href={safeDesignPreviewUrl(d.overlayPreviewUrl, d.imageUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="block bg-zinc-950 p-3"
                    >
                      <img
                        src={safeDesignPreviewUrl(d.overlayPreviewUrl, d.imageUrl)}
                        alt={d.originalFilename}
                        className="h-44 w-full object-contain"
                      />
                    </a>
                    <div className="p-3 space-y-1.5 text-xs">
                      <p className="font-semibold truncate">{d.originalFilename}</p>
                      <p className="text-muted-foreground">
                        Customer: <strong>{d.user?.name || 'User'}</strong> ({d.user?.email})
                      </p>
                      <p className="text-muted-foreground capitalize">
                        Template: {d.shirtTemplate} · {d.format?.toUpperCase()}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <a
                          href={d.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          Raw Artwork ↗
                        </a>
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(d.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: ADMIN PAYMENT HISTORY */}
      {tab === 'payments' && (
        <Card>
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <CardTitle>All Customer Payment History ({filteredPayments.length})</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-9 h-9 text-xs"
                placeholder="Search order #, customer, COD..."
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {filteredPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No payment records found.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">Gateway Ref</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((p) => (
                    <tr key={p._id} className="border-b border-border/50">
                      <td className="py-3 pr-4 font-semibold">
                        {p.order?.orderNumber || '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{p.user?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{p.user?.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{p.method}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {p.razorpayPaymentId || p.razorpayOrderId || 'COD Collection'}
                      </td>
                      <td className="py-3 pr-4 font-semibold">₹{p.amount}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            p.status === 'paid'
                              ? 'success'
                              : p.status === 'failed'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {new Date(p.paidAt || p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        {p.status !== 'paid' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePaymentStatusUpdate(p._id, 'paid')}
                          >
                            Mark Paid
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: MV FASHION INVENTORY MANAGER */}
      {tab === 'inventory' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add / Update MV Fashion Stock</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newStockForm.productId) return;
                  try {
                    await api.put('/inventory', {
                      productId: newStockForm.productId,
                      color: newStockForm.color,
                      size: newStockForm.size,
                      stockCount: Number(newStockForm.stockCount),
                    });
                    toast.success('MV Fashion inventory saved!');
                    loadAdminData();
                  } catch (err) {
                    toast.error(err.response?.data?.message || 'Could not save inventory');
                  }
                }}
                className="grid gap-3 sm:grid-cols-5 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium">MV Fashion T-Shirt</label>
                  <select
                    value={newStockForm.productId}
                    onChange={(e) =>
                      setNewStockForm({ ...newStockForm, productId: e.target.value })
                    }
                    className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-xs"
                  >
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.brand || 'MV Fashion'} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium">Color</label>
                  <Input
                    className="mt-1 h-9 text-xs"
                    value={newStockForm.color}
                    onChange={(e) =>
                      setNewStockForm({ ...newStockForm, color: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Size & Qty</label>
                  <div className="mt-1 flex gap-1.5">
                    <select
                      value={newStockForm.size}
                      onChange={(e) =>
                        setNewStockForm({ ...newStockForm, size: e.target.value })
                      }
                      className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                    >
                      {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      min={0}
                      className="h-9 text-xs"
                      value={newStockForm.stockCount}
                      onChange={(e) =>
                        setNewStockForm({ ...newStockForm, stockCount: e.target.value })
                      }
                    />
                  </div>
                </div>
                <Button type="submit" size="sm" className="h-9">
                  Add / Update
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>MV Fashion T-Shirt Inventory Across Colors & Sizes</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4">Brand</th>
                    <th className="py-2 pr-4">T-Shirt Name</th>
                    <th className="py-2 pr-4">Color</th>
                    <th className="py-2 pr-4">Size</th>
                    <th className="py-2 pr-4">Stock Count</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((inv) => {
                    const isLow = inv.stockCount <= inv.lowStockThreshold;
                    return (
                      <tr key={inv._id} className="border-b border-border/50">
                        <td className="py-2.5 pr-4">
                          <Badge variant="info">
                            {inv.product?.brand || 'MV Fashion'}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 font-medium">{inv.product?.name}</td>
                        <td className="py-2.5 pr-4">{inv.color}</td>
                        <td className="py-2.5 pr-4">{inv.size}</td>
                        <td className="py-2.5 pr-4">
                          <Input
                            type="number"
                            min={0}
                            className="h-8 w-24"
                            value={
                              stockDrafts[inv._id] !== undefined
                                ? stockDrafts[inv._id]
                                : inv.stockCount
                            }
                            onChange={(e) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [inv._id]: e.target.value,
                              }))
                            }
                          />
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={isLow ? 'danger' : 'success'}>
                            {isLow ? 'Low Stock' : 'Healthy'}
                          </Badge>
                        </td>
                        <td className="py-2.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStockSave(inv)}
                          >
                            Save
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: PRINT CAPACITY SCHEDULER */}
      {tab === 'schedules' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Set Daily Print Capacity</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleScheduleSave} className="space-y-3">
                <div>
                  <label className="text-xs font-medium">Date</label>
                  <Input
                    type="date"
                    value={scheduleForm.date}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, date: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Daily Capacity (shirts)</label>
                  <Input
                    type="number"
                    min={1}
                    value={scheduleForm.dailyCapacity}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        dailyCapacity: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Shift Notes</label>
                  <Input
                    placeholder="Standard 50/day shift"
                    value={scheduleForm.notes}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, notes: e.target.value })
                    }
                  />
                </div>
                <Button type="submit" className="w-full">
                  Update Schedule
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Upcoming Print Queue Slots</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {schedules.map((s) => {
                const util = Math.min(
                  100,
                  Math.round((s.bookedUnits / s.dailyCapacity) * 100)
                );
                return (
                  <div key={s._id} className="rounded-xl border border-border p-3 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{s.date}</span>
                      <span className="text-xs text-muted-foreground">
                        {s.bookedUnits} / {s.dailyCapacity} shirts booked ({util}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          util > 85 ? 'bg-amber-500' : 'bg-primary'
                        }`}
                        style={{ width: `${util}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: CUSTOMERS & NOTIFICATIONS */}
      {tab === 'customers' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Registered Customers ({customers.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {customers.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between rounded-xl border border-border p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.email} · {c.phone || 'No phone'}
                    </p>
                  </div>
                  <Badge variant="secondary" className="uppercase">
                    {c.preferredLanguage}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Send Customer Notification</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBroadcastSend} className="space-y-3">
                <select
                  value={broadcast.recipientId}
                  onChange={(e) =>
                    setBroadcast({ ...broadcast, recipientId: e.target.value })
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="">All Customers (Broadcast)</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
                <Input
                  placeholder="Notification Title"
                  value={broadcast.title}
                  onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
                />
                <Input
                  placeholder="Message body..."
                  value={broadcast.message}
                  onChange={(e) =>
                    setBroadcast({ ...broadcast, message: e.target.value })
                  }
                />
                <Button type="submit" className="w-full gap-2">
                  <Send className="h-4 w-4" />
                  Send Alert
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
