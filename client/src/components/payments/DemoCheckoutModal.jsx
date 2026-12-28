import { useState } from 'react';
import { toast } from 'sonner';
import { Building2, CheckCircle2, CreditCard, ShieldCheck, Smartphone, X, XCircle } from 'lucide-react';
import { api } from '../../api/axios';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';

const CHANNELS = [
  { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
  { id: 'CARD', label: 'Test Card', icon: CreditCard },
  { id: 'NETBANKING', label: 'Netbanking', icon: Building2 },
];

export function DemoCheckoutModal({ session, onSuccess, onClose }) {
  const [channel, setChannel] = useState('UPI');
  const [upiId, setUpiId] = useState('success@myprints');
  const [bank, setBank] = useState('SBI Sandbox Bank');
  const [processing, setProcessing] = useState(false);

  if (!session?.order || !session?.demoOrder) return null;
  const { order, demoOrder } = session;

  const submitDemoPayment = async (outcome) => {
    setProcessing(true);
    try {
      await api.post('/payments/demo/confirm', {
        orderId: order._id,
        demoOrderId: demoOrder.id,
        channel,
        outcome,
      });
      toast.success(`Payment verified for ${order.orderNumber}!`);
      if (onSuccess) await onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => !processing && onClose?.()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 text-white">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              <span className="text-sm font-bold">My_Prints Secure Sandbox Pay</span>
            </div>
            <p className="text-xs text-violet-100">
              Order {order.orderNumber} · Demo Ref: {demoOrder.id}
            </p>
          </div>
          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            aria-label="Close checkout"
            className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
            <div className="text-xs">
              <p className="font-semibold text-amber-400">TEST MODE SANDBOX</p>
              <p className="text-muted-foreground">Simulated checkout — ₹0 real money charged</p>
            </div>
            <Badge variant="warning">₹{order.totalAmount}</Badge>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {CHANNELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-medium transition-colors ${
                  channel === c.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <c.icon className="h-4 w-4" />
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {channel === 'UPI' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Test UPI ID</label>
              <Input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="success@myprints"
                className="text-xs"
              />
            </div>
          )}

          {channel === 'CARD' && (
            <div className="rounded-xl border border-border bg-muted/20 p-3 text-xs space-y-1">
              <p className="font-semibold">Simulated Test Visa Card</p>
              <p className="text-muted-foreground">4111 •••• •••• 1111 · Exp 12/30 · CVV 123</p>
            </div>
          )}

          {channel === 'NETBANKING' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Select Sandbox Bank</label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs"
              >
                <option>SBI Sandbox Bank</option>
                <option>HDFC Test Bank</option>
                <option>ICICI Demo Netbanking</option>
              </select>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              className="w-full gap-2"
              disabled={processing}
              onClick={() => submitDemoPayment('success')}
            >
              <CheckCircle2 className="h-4 w-4" />
              {processing ? 'Verifying Payment...' : `Pay ₹${order.totalAmount} (Test Success)`}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2 text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
              disabled={processing}
              onClick={() => submitDemoPayment('failed')}
            >
              <XCircle className="h-4 w-4" />
              Simulate Payment Failure
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
