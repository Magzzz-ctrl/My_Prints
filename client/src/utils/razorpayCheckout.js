import { toast } from 'sonner';
import { api } from '../api/axios';

let razorpayScriptPromise = null;

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Failed to load Razorpay Checkout'));
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export async function openRazorpayCheckout({
  order,
  user = null,
  onVerified,
  onDismiss,
}) {
  const res = await api.post('/payments/razorpay/create-order', {
    orderId: order._id,
  });
  const { razorpayOrder, keyId } = res.data;

  await loadRazorpayScript();

  const rzp = new window.Razorpay({
    key: keyId,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    name: 'My_Prints Studio',
    description: `Order ${order.orderNumber}`,
    order_id: razorpayOrder.id,
    prefill: {
      name: order.shippingAddress?.fullName || user?.name || '',
      email: user?.email || '',
      contact: order.shippingAddress?.phone || user?.phone || '',
    },
    theme: { color: '#7c3aed' },
    handler: async (response) => {
      try {
        await api.post('/payments/razorpay/verify', {
          orderId: order._id,
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });
        toast.success(`Payment verified for ${order.orderNumber}!`);
        if (onVerified) await onVerified();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Payment verification failed');
        if (onDismiss) onDismiss();
      }
    },
    modal: {
      ondismiss: () => {
        toast.info('Payment window closed — you can complete payment from Dashboard.');
        if (onDismiss) onDismiss();
      },
    },
  });

  rzp.on('payment.failed', (resp) => {
    toast.error(resp?.error?.description || 'Payment failed in Razorpay');
  });

  rzp.open();
}
