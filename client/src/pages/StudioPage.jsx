import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CreditCard,
  Flame,
  ImagePlus,
  Minus,
  Plus,
  RotateCw,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sticker,
  Truck,
  Type,
  X,
} from 'lucide-react';
import { api } from '../api/axios';
import { useAuthStore } from '../store/useAuthStore';
import {
  drawFullShirtDesign,
  isLightHex,
  renderShirtPreviewBlob,
  renderShirtPreviewDataUrl,
} from '../utils/shirtTemplates';
import { openRazorpayCheckout } from '../utils/razorpayCheckout';
import { DemoCheckoutModal } from '../components/payments/DemoCheckoutModal';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';

const QUICK_BADGES = [
  { id: 'mv', label: 'MV Fashion', symbol: 'MV', subtitle: 'STUDIO EDITION', color: '#38bdf8' },
  { id: 'star', label: 'Star Emblem', symbol: '★', subtitle: 'LIMITED DROP', color: '#facc15' },
  { id: 'bolt', label: 'Power Bolt', symbol: '⚡', subtitle: 'HIGH VOLTAGE', color: '#a855f7' },
  { id: 'crown', label: 'Royal Crown', symbol: '♛', subtitle: 'MV CLASSICS', color: '#fbbf24' },
  { id: 'code', label: 'Tech Club', symbol: '</>', subtitle: 'BUILD & SHIP', color: '#34d399' },
  { id: 'heart', label: 'Street Love', symbol: '♥', subtitle: 'ORIGINAL FIT', color: '#fb7185' },
];

const TEXT_COLORS = [
  { name: 'White', hex: '#f8fafc' },
  { name: 'Black', hex: '#09090b' },
  { name: 'Neon Cyan', hex: '#22d3ee' },
  { name: 'Gold', hex: '#facc15' },
  { name: 'Violet', hex: '#a855f7' },
];

const createEmptySideState = (defaultText = '', defaultTextColor = '#f8fafc') => ({
  customText: defaultText,
  textColor: defaultTextColor,
  selectedBadge: null,
  localPreviewSrc: '',
  uploadedDesign: null,
  placement: { x: 0, y: -15, scale: 1, rotation: 0 },
});

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function StudioPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const canvasRef = useRef(null);
  const artworkImgMapRef = useRef({ front: null, back: null });
  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });

  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState('Midnight Black');
  const [selectedColorHex, setSelectedColorHex] = useState('#09090b');
  const [selectedSize, setSelectedSize] = useState(searchParams.get('size') || 'M');
  const [quantity, setQuantity] = useState(1);
  const [shirtTemplate, setShirtTemplate] = useState(searchParams.get('template') || 'black');

  const [activeSide, setActiveSide] = useState('front');
  const [designMode, setDesignMode] = useState('upload');
  const [sideDesigns, setSideDesigns] = useState({
    front: createEmptySideState(searchParams.get('text') || '', '#f8fafc'),
    back: createEmptySideState('', '#f8fafc'),
  });
  const [uploadingSide, setUploadingSide] = useState('');
  const [samplePreviewSrc, setSamplePreviewSrc] = useState('');

  const [printInstructions, setPrintInstructions] = useState('');
  const [deliveryOption, setDeliveryOption] = useState('Standard');
  const [isUrgent, setIsUrgent] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({
    razorpayEnabled: false,
    demoPayEnabled: true,
    testMode: true,
    codEnabled: true,
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [demoPaySession, setDemoPaySession] = useState(null);

  const [shipping, setShipping] = useState({
    fullName: user?.address?.fullName || user?.name || '',
    phone: user?.address?.phone || user?.phone || '',
    line1: user?.address?.line1 || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
  });

  const currentDesign = sideDesigns[activeSide];

  const updateCurrentSide = (updater) => {
    setSideDesigns((prev) => {
      const curr = prev[activeSide];
      const next = typeof updater === 'function' ? updater(curr) : { ...curr, ...updater };
      return { ...prev, [activeSide]: next };
    });
  };

  const applyColorChoice = (colorObj, fallbackTemplate = 'black') => {
    if (!colorObj) return;
    setSelectedColor(colorObj.name);
    setSelectedColorHex(colorObj.hex);
    setShirtTemplate(colorObj.templateKey || fallbackTemplate);

    const autoTextHex = isLightHex(colorObj.hex) ? '#09090b' : '#f8fafc';
    setSideDesigns((prev) => ({
      front: {
        ...prev.front,
        textColor:
          prev.front.textColor === '#09090b' || prev.front.textColor === '#f8fafc'
            ? autoTextHex
            : prev.front.textColor,
      },
      back: {
        ...prev.back,
        textColor:
          prev.back.textColor === '#09090b' || prev.back.textColor === '#f8fafc'
            ? autoTextHex
            : prev.back.textColor,
      },
    }));
  };

  useEffect(() => {
    const handleStudioCmd = (e) => {
      const cmd = e.detail || {};
      if (cmd.template && ['black', 'white', 'oversized'].includes(cmd.template)) {
        setShirtTemplate(cmd.template);
        const mapHex =
          cmd.template === 'white'
            ? '#f8fafc'
            : cmd.template === 'oversized'
            ? '#1e293b'
            : '#09090b';
        setSelectedColorHex(mapHex);
      }
      if (cmd.text) {
        setDesignMode('text');
        updateCurrentSide({ customText: String(cmd.text).slice(0, 24) });
      }
      if (cmd.size && ['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(cmd.size.toUpperCase())) {
        setSelectedSize(cmd.size.toUpperCase());
      }
      if (cmd.quantity && Number(cmd.quantity) > 0) {
        setQuantity(Math.min(200, Number(cmd.quantity)));
      }
    };
    window.addEventListener('mv-studio-command', handleStudioCmd);
    return () => window.removeEventListener('mv-studio-command', handleStudioCmd);
  }, [activeSide]);

  useEffect(() => {
    api.get('/products').then((res) => {
      const list = res.data.products || [];
      setProducts(list);
      const paramSlug = searchParams.get('product');
      const initial = list.find((p) => p.slug === paramSlug) || list[0];
      if (initial) {
        setSelectedProduct(initial);
        const paramColor = searchParams.get('color');
        const col =
          initial.availableColors?.find((c) => c.name === paramColor) ||
          initial.availableColors?.[0];
        if (col) {
          applyColorChoice(col, initial.category === 'oversized' ? 'oversized' : 'black');
        }
      }
    });

    api
      .get('/payments/config')
      .then((res) => {
        setPaymentConfig(res.data);
        setPaymentMethod(
          res.data.razorpayEnabled
            ? 'RAZORPAY'
            : res.data.demoPayEnabled
            ? 'DEMO_ONLINE'
            : 'COD'
        );
      })
      .catch(() => {});
  }, [searchParams]);

  useEffect(() => {
    api
      .get(
        `/schedules/estimate?quantity=${quantity}&deliveryOption=${deliveryOption}&isUrgent=${isUrgent}`
      )
      .then((res) => setEstimate(res.data.estimate))
      .catch(() => {});
  }, [quantity, deliveryOption, isUrgent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    drawFullShirtDesign(ctx, canvas.width, canvas.height, {
      shirtTemplate,
      colorHex: selectedColorHex,
      side: activeSide,
      artworkImg: artworkImgMapRef.current[activeSide],
      sideState: sideDesigns[activeSide],
    });
  }, [shirtTemplate, selectedColorHex, activeSide, sideDesigns]);

  const loadPreviewImageForSide = (side, src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        artworkImgMapRef.current[side] = img;
        setSideDesigns((prev) => ({
          ...prev,
          [side]: { ...prev[side], localPreviewSrc: src },
        }));
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const handleFileUpload = async (file, targetSide = activeSide) => {
    if (!file) return;
    const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
    if (!allowedTypes.has(file.type)) {
      toast.error('Only PNG, JPEG, and WEBP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image exceeds 5MB limit. Please choose a smaller file.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    const loadedImg = await loadPreviewImageForSide(targetSide, dataUrl);

    if (!isAuthenticated) {
      toast.info(
        `Preview placed on ${targetSide.toUpperCase()}! Log in to save & checkout.`
      );
      return;
    }

    setUploadingSide(targetSide);
    try {
      const sideState = { ...sideDesigns[targetSide], localPreviewSrc: dataUrl };
      const previewBlob = await renderShirtPreviewBlob({
        shirtTemplate,
        colorHex: selectedColorHex,
        side: targetSide,
        artworkImg: loadedImg,
        sideState,
      });

      const formData = new FormData();
      formData.append('design', file);
      if (previewBlob) {
        formData.append('preview', previewBlob, `${targetSide}-shirt-preview.png`);
      }
      formData.append('shirtTemplate', shirtTemplate);
      formData.append('side', targetSide);
      formData.append('colorHex', selectedColorHex);
      formData.append('x', String(sideState.placement.x));
      formData.append('y', String(sideState.placement.y));
      formData.append('scale', String(sideState.placement.scale));
      formData.append('rotation', String(sideState.placement.rotation));

      const res = await api.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSideDesigns((prev) => ({
        ...prev,
        [targetSide]: { ...prev[targetSide], uploadedDesign: res.data.design },
      }));
      toast.success(
        `${targetSide === 'back' ? 'Backside' : 'Front'} design uploaded to Cloudinary!`
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Cloud upload failed — local canvas preview still active'
      );
    } finally {
      setUploadingSide('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file, activeSide);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleFileUpload(file, activeSide);
          toast.success(`Pasted image onto ${activeSide} view!`);
          break;
        }
      }
    }
  };

  const handlePointerDown = (e) => {
    if (
      !currentDesign.localPreviewSrc &&
      !currentDesign.customText.trim() &&
      !currentDesign.selectedBadge
    ) {
      return;
    }
    draggingRef.current = true;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    updateCurrentSide((curr) => ({
      ...curr,
      placement: {
        ...curr.placement,
        x: Math.max(-75, Math.min(75, curr.placement.x + dx)),
        y: Math.max(-90, Math.min(90, curr.placement.y + dy)),
      },
    }));
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const hasFrontContent = Boolean(
    sideDesigns.front.localPreviewSrc ||
      sideDesigns.front.customText.trim() ||
      sideDesigns.front.selectedBadge
  );
  const hasBackContent = Boolean(
    sideDesigns.back.localPreviewSrc ||
      sideDesigns.back.customText.trim() ||
      sideDesigns.back.selectedBadge
  );

  const subtotal = (selectedProduct?.basePrice || 499) * quantity;
  const deliveryFee =
    deliveryOption === 'Express'
      ? selectedProduct?.expressFee || 149
      : subtotal >= 999
      ? 0
      : 49;
  const totalAmount = subtotal + deliveryFee;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in first to submit your custom order.');
      navigate('/login', { state: { from: '/studio' } });
      return;
    }
    if (!selectedProduct) {
      toast.error('Please select a T-shirt first.');
      return;
    }
    if (
      !shipping.fullName ||
      !shipping.phone ||
      !shipping.line1 ||
      !shipping.city ||
      !shipping.state ||
      !shipping.postalCode
    ) {
      toast.error('Please complete your shipping address.');
      return;
    }

    const printSide =
      hasFrontContent && hasBackContent
        ? 'both'
        : hasBackContent
        ? 'back'
        : 'front';

    const frontSummary = [
      sideDesigns.front.customText.trim()
        ? `Front Text: "${sideDesigns.front.customText.trim()}" (${sideDesigns.front.textColor})`
        : '',
      sideDesigns.front.selectedBadge
        ? `Front Badge: ${sideDesigns.front.selectedBadge.label}`
        : '',
    ]
      .filter(Boolean)
      .join(', ');

    const backSummary = [
      sideDesigns.back.customText.trim()
        ? `Back Text: "${sideDesigns.back.customText.trim()}" (${sideDesigns.back.textColor})`
        : '',
      sideDesigns.back.selectedBadge
        ? `Back Badge: ${sideDesigns.back.selectedBadge.label}`
        : '',
    ]
      .filter(Boolean)
      .join(', ');

    const autoDesignSummary = [frontSummary, backSummary, printInstructions.trim()]
      .filter(Boolean)
      .join(' | ');

    setPlacingOrder(true);
    try {
      const res = await api.post('/orders', {
        items: [
          {
            productId: selectedProduct._id,
            color: selectedColor,
            colorHex: selectedColorHex,
            size: selectedSize,
            quantity: Number(quantity),
            printSide,
            designUploadId: sideDesigns.front.uploadedDesign?._id || null,
            customImageUrl: sideDesigns.front.uploadedDesign?.imageUrl || '',
            overlayPreviewUrl: sideDesigns.front.uploadedDesign?.overlayPreviewUrl || '',
            placementConfig: { shirtTemplate, ...sideDesigns.front.placement },
            backDesignUploadId: sideDesigns.back.uploadedDesign?._id || null,
            backImageUrl: sideDesigns.back.uploadedDesign?.imageUrl || '',
            backOverlayPreviewUrl: sideDesigns.back.uploadedDesign?.overlayPreviewUrl || '',
            backPlacementConfig: { shirtTemplate, ...sideDesigns.back.placement },
            printInstructions: autoDesignSummary,
          },
        ],
        deliveryOption,
        paymentMethod,
        isUrgent,
        shippingAddress: { ...shipping, country: 'India' },
      });

      const order = res.data.order;
      toast.success(`Order ${order.orderNumber} submitted!`);

      if (order.paymentMethod === 'RAZORPAY') {
        try {
          await openRazorpayCheckout({
            order,
            user,
            onVerified: () => navigate('/dashboard'),
            onDismiss: () => navigate('/dashboard'),
          });
          return;
        } catch (rzpErr) {
          toast.error(
            rzpErr.response?.data?.message ||
              'Could not open Razorpay — retry Pay Now from Dashboard'
          );
        }
      }

      if (order.paymentMethod === 'DEMO_ONLINE') {
        try {
          const demoRes = await api.post('/payments/demo/create-order', {
            orderId: order._id,
          });
          setDemoPaySession({ order, demoOrder: demoRes.data.demoOrder });
          return;
        } catch (demoErr) {
          toast.error(
            demoErr.response?.data?.message ||
              'Could not open Test Checkout — retry Pay Now from Dashboard'
          );
        }
      }

      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6"
      onPaste={handlePaste}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge>
            <Sparkles className="h-3.5 w-3.5" />
            MV Fashion Design Studio
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            1. Pick Your Tee Color · 2. Paste Front & Back Design
          </h1>
        </div>
        {estimate && (
          <Badge variant="info" className="py-1.5 px-3">
            <Truck className="h-3.5 w-3.5" />
            Est. Delivery: {new Date(estimate.expectedDeliveryDate).toDateString()} (
            {estimate.dailyCapacity}/day capacity)
          </Badge>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shirt className="h-5 w-5 text-primary" />
            Step 1: Select Your T-Shirt & Color
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-12 items-end">
          <div className="md:col-span-4">
            <label className="text-xs font-medium">MV Fashion T-Shirt</label>
            <select
              value={selectedProduct?._id || ''}
              onChange={(e) => {
                const p = products.find((item) => item._id === e.target.value);
                if (p) {
                  setSelectedProduct(p);
                  const matchingCol =
                    p.availableColors?.find((c) => c.name === selectedColor) ||
                    p.availableColors?.[0];
                  if (matchingCol) {
                    applyColorChoice(
                      matchingCol,
                      p.category === 'oversized' ? 'oversized' : 'black'
                    );
                  }
                }
              }}
              className="mt-1 flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.brand ? `${p.brand} — ` : ''}
                  {p.name} (₹{p.basePrice})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="text-xs font-medium block mb-1.5">
              Choose Color: <span className="text-primary">{selectedColor}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedProduct?.availableColors?.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() =>
                    applyColorChoice(
                      c,
                      selectedProduct.category === 'oversized' ? 'oversized' : 'black'
                    )
                  }
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                    selectedColor === c.name
                      ? 'border-primary bg-primary/15 ring-1 ring-primary'
                      : 'border-border hover:bg-accent'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-border shadow-sm"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 flex items-end gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium">Size</label>
              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {(selectedProduct?.availableSizes || ['XS', 'S', 'M', 'L', 'XL', 'XXL']).map(
                  (sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="w-20">
              <label className="text-xs font-medium">Qty</label>
              <Input
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-6 overflow-hidden">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle>Step 2: Paste Design (Front & Back)</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Switch between Front and Backside to customize both sides
              </p>
            </div>

            <div className="flex rounded-xl border border-border p-1 bg-muted/30">
              {[
                { key: 'front', label: 'Front Side', hasDesign: hasFrontContent },
                { key: 'back', label: 'Back Side', hasDesign: hasBackContent },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveSide(s.key)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeSide === s.key
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{s.label}</span>
                  {s.hasDesign && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="relative flex justify-center rounded-2xl border border-border bg-zinc-950 overflow-hidden"
            >
              <canvas
                ref={canvasRef}
                width={460}
                height={440}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="max-w-full cursor-grab active:cursor-grabbing touch-none"
              />
              <span className="pointer-events-none absolute top-2.5 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white uppercase tracking-wider">
                {activeSide === 'back' ? 'Back View' : 'Front View'} · {selectedColor}
              </span>
              <span className="pointer-events-none absolute bottom-2.5 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-zinc-300">
                Drag design or Ctrl+V paste image
              </span>
            </div>

            <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDesignMode('upload')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-all ${
                    designMode === 'upload'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background hover:bg-accent'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Paste / Upload Art
                </button>
                <button
                  type="button"
                  onClick={() => setDesignMode('text')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-all ${
                    designMode === 'text'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background hover:bg-accent'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  Add Text
                </button>
                <button
                  type="button"
                  onClick={() => setDesignMode('badge')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-all ${
                    designMode === 'badge'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background hover:bg-accent'
                  }`}
                >
                  <Sticker className="h-3.5 w-3.5" />
                  Quick Badges
                </button>
              </div>

              {designMode === 'upload' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-4 py-3 text-xs font-medium cursor-pointer hover:bg-primary/10">
                    <ImagePlus className="h-4 w-4 text-primary" />
                    {uploadingSide === activeSide
                      ? `Uploading ${activeSide} design...`
                      : currentDesign.localPreviewSrc
                      ? `Replace ${activeSide === 'back' ? 'Backside' : 'Front'} Image`
                      : `Upload Image for ${activeSide === 'back' ? 'Back Side' : 'Front Side'} (or Ctrl+V)`}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], activeSide)}
                    />
                  </label>
                  {currentDesign.localPreviewSrc && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        artworkImgMapRef.current[activeSide] = null;
                        updateCurrentSide({ localPreviewSrc: '', uploadedDesign: null });
                      }}
                    >
                      Remove Image
                    </Button>
                  )}
                </div>
              )}

              {designMode === 'text' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input
                      value={currentDesign.customText}
                      onChange={(e) => updateCurrentSide({ customText: e.target.value })}
                      placeholder={`Type ${activeSide} T-shirt text...`}
                      maxLength={24}
                    />
                    {currentDesign.customText && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => updateCurrentSide({ customText: '' })}
                        title="Clear text"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">Text Color:</span>
                    {TEXT_COLORS.map((tc) => (
                      <button
                        key={tc.name}
                        type="button"
                        title={tc.name}
                        onClick={() => updateCurrentSide({ textColor: tc.hex })}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          currentDesign.textColor === tc.hex
                            ? 'border-primary scale-110'
                            : 'border-border'
                        }`}
                        style={{ backgroundColor: tc.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {designMode === 'badge' && (
                <div className="grid grid-cols-3 gap-2">
                  {QUICK_BADGES.map((b) => {
                    const active = currentDesign.selectedBadge?.id === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          updateCurrentSide({ selectedBadge: active ? null : b })
                        }
                        className={`rounded-lg border p-2 text-center text-xs transition-all ${
                          active
                            ? 'border-primary bg-primary/15 text-primary font-semibold'
                            : 'border-border bg-background hover:bg-accent'
                        }`}
                      >
                        <div className="text-base">{b.symbol}</div>
                        <div className="truncate text-[11px] mt-0.5">{b.label}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground mr-1">Size:</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateCurrentSide((curr) => ({
                        ...curr,
                        placement: {
                          ...curr.placement,
                          scale: Math.max(
                            0.5,
                            Number((curr.placement.scale - 0.15).toFixed(2))
                          ),
                        },
                      }))
                    }
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <span className="text-xs font-medium w-10 text-center">
                    {Math.round(currentDesign.placement.scale * 100)}%
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateCurrentSide((curr) => ({
                        ...curr,
                        placement: {
                          ...curr.placement,
                          scale: Math.min(
                            1.8,
                            Number((curr.placement.scale + 0.15).toFixed(2))
                          ),
                        },
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      updateCurrentSide({
                        placement: { x: 0, y: -15, scale: 1, rotation: 0 },
                      })
                    }
                    className="text-xs"
                  >
                    {activeSide === 'back' ? 'Center Back' : 'Center Chest'}
                  </Button>
                  {activeSide === 'front' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        updateCurrentSide({
                          placement: { x: 46, y: -52, scale: 0.55, rotation: 0 },
                        })
                      }
                      className="text-xs"
                    >
                      Left Pocket
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      updateCurrentSide({
                        placement: { x: 0, y: -10, scale: 1.35, rotation: 0 },
                      })
                    }
                    className="text-xs"
                  >
                    Bold Print
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      updateCurrentSide({
                        placement: { x: 0, y: -15, scale: 1, rotation: 0 },
                        selectedBadge: null,
                      })
                    }
                    className="gap-1 text-xs"
                  >
                    <RotateCw className="h-3 w-3" />
                    Reset
                  </Button>
                </div>
              </div>

              {currentDesign.uploadedDesign?.overlayPreviewUrl && (
                <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeSide === 'back' ? 'Backside' : 'Front'} Artwork Saved
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSamplePreviewSrc(
                        renderShirtPreviewDataUrl({
                          shirtTemplate,
                          colorHex: selectedColorHex,
                          side: activeSide,
                          artworkImg: artworkImgMapRef.current[activeSide],
                          sideState: sideDesigns[activeSide],
                        })
                      )
                    }
                    className="text-primary underline"
                  >
                    View Sample
                  </button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleCheckout} className="lg:col-span-6 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Step 3: Print Summary & Instructions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div
                  className={`rounded-xl border p-3 ${
                    hasFrontContent
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-border bg-muted/20'
                  }`}
                >
                  <p className="font-semibold">Front Side</p>
                  <p className="text-muted-foreground mt-0.5">
                    {hasFrontContent ? 'Design Added ✓' : 'Blank (Optional)'}
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    hasBackContent
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-border bg-muted/20'
                  }`}
                >
                  <p className="font-semibold">Back Side</p>
                  <p className="text-muted-foreground mt-0.5">
                    {hasBackContent ? 'Design Added ✓' : 'Blank (Optional)'}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium">Extra Print Notes (optional)</label>
                <Textarea
                  placeholder="E.g., Keep back design centered 3 inches below collar..."
                  value={printInstructions}
                  onChange={(e) => setPrintInstructions(e.target.value)}
                  className="mt-1 min-h-[70px]"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery & Checkout</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {['Standard', 'Express'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDeliveryOption(opt)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      deliveryOption === opt
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:bg-accent'
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt} Delivery</p>
                    <p className="text-xs text-muted-foreground">
                      {opt === 'Express'
                        ? `+₹${selectedProduct?.expressFee || 149} · 1-day dispatch`
                        : subtotal >= 999
                        ? 'FREE · 3-day transit'
                        : '₹49 · 3-day transit'}
                    </p>
                  </button>
                ))}
              </div>

              <label className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-400" />
                  <div>
                    <p className="text-xs font-semibold">Mark as Urgent Priority</p>
                    <p className="text-[11px] text-muted-foreground">
                      Alerts admins immediately & boosts production queue score
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Full Name *"
                  value={shipping.fullName}
                  onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                />
                <Input
                  placeholder="Phone *"
                  value={shipping.phone}
                  onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                />
                <Input
                  className="sm:col-span-2"
                  placeholder="Street Address *"
                  value={shipping.line1}
                  onChange={(e) => setShipping({ ...shipping, line1: e.target.value })}
                />
                <Input
                  placeholder="City *"
                  value={shipping.city}
                  onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="State *"
                    value={shipping.state}
                    onChange={(e) => setShipping({ ...shipping, state: e.target.value })}
                  />
                  <Input
                    placeholder="PIN *"
                    value={shipping.postalCode}
                    onChange={(e) =>
                      setShipping({ ...shipping, postalCode: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 bg-muted/20">
                <div className="flex items-center gap-2 text-xs">
                  <CreditCard className="h-4 w-4 text-primary" />
                  <span>
                    Payment Mode:{' '}
                    <strong>
                      {paymentMethod === 'RAZORPAY'
                        ? paymentConfig.testMode
                          ? 'Razorpay (Test Mode)'
                          : 'Razorpay Online'
                        : paymentMethod === 'DEMO_ONLINE'
                        ? 'Online Pay (Test Mode)'
                        : 'Cash On Delivery (COD)'}
                    </strong>
                  </span>
                </div>
                {(paymentConfig.razorpayEnabled || paymentConfig.demoPayEnabled) && (
                  <div className="flex items-center gap-1.5">
                    {paymentConfig.testMode && (
                      <Badge variant="info" className="text-[10px]">
                        Test Mode
                      </Badge>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        paymentMethod === 'RAZORPAY' || paymentMethod === 'DEMO_ONLINE'
                          ? 'default'
                          : 'outline'
                      }
                      onClick={() =>
                        setPaymentMethod(
                          paymentConfig.razorpayEnabled ? 'RAZORPAY' : 'DEMO_ONLINE'
                        )
                      }
                    >
                      {paymentConfig.razorpayEnabled ? 'Razorpay' : 'Online Pay'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={paymentMethod === 'COD' ? 'default' : 'outline'}
                      onClick={() => setPaymentMethod('COD')}
                    >
                      COD
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">Total Payable</p>
                  <p className="font-display text-2xl font-extrabold">₹{totalAmount}</p>
                </div>
                <Button type="submit" size="lg" className="gap-2" disabled={placingOrder}>
                  <ShoppingBag className="h-4 w-4" />
                  {placingOrder ? 'Submitting Order...' : 'Place Custom Order'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>

      {samplePreviewSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSamplePreviewSrc('')}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold">
                  {activeSide === 'back' ? 'Backside' : 'Front'} T-Shirt Sample Preview
                </h3>
                <p className="text-xs text-muted-foreground">
                  {selectedColor} · {shirtTemplate} fit
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSamplePreviewSrc('')}
                aria-label="Close sample preview"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <img
              src={samplePreviewSrc}
              alt="T-Shirt sample preview"
              className="w-full rounded-xl border border-border object-contain bg-zinc-950"
            />
            <div className="flex justify-end gap-2">
              <a
                href={samplePreviewSrc}
                download={`myprints-${activeSide}-sample.png`}
                className="inline-flex items-center rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                Download PNG
              </a>
              <Button type="button" size="sm" onClick={() => setSamplePreviewSrc('')}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
      <DemoCheckoutModal
        session={demoPaySession}
        onSuccess={() => {
          setDemoPaySession(null);
          navigate('/dashboard');
        }}
        onClose={() => {
          setDemoPaySession(null);
          toast.info('You can complete payment anytime from Dashboard.');
          navigate('/dashboard');
        }}
      />
    </div>
  );
}
