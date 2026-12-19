import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { api } from '../api/axios';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';

export function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('M');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${slug}`)
      .then((res) => {
        const p = res.data.product;
        setProduct(p);
        setSelectedColor(p.availableColors?.[0]?.name || '');
        setSelectedSize(p.availableSizes?.includes('M') ? 'M' : p.availableSizes?.[0] || 'M');
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-bold">Product not found</h2>
        <Link to="/products">
          <Button variant="outline">Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const currentColorObj =
    product.availableColors?.find((c) => c.name === selectedColor) ||
    product.availableColors?.[0];

  const matchingInv = product.inventory?.find(
    (inv) => inv.color === selectedColor && inv.size === selectedSize
  );
  const stockCount = matchingInv?.stockCount ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="grid gap-10 lg:grid-cols-2 items-start">
        <Card className="flex h-[420px] items-center justify-center bg-muted/30">
          <svg viewBox="0 0 260 240" className="h-72 w-72 drop-shadow-2xl">
            <path
              d={
                product.category === 'oversized'
                  ? 'M95 22 L42 36 L10 96 L38 144 L60 128 L60 222 L200 222 L200 128 L222 144 L250 96 L218 36 L165 22 Q130 48 95 22 Z'
                  : 'M98 22 L54 34 L26 84 L48 124 L66 112 L68 222 L192 222 L194 112 L212 124 L234 84 L206 34 L162 22 Q130 46 98 22 Z'
              }
              fill={currentColorObj?.hex || '#09090b'}
              stroke="#52525b"
              strokeWidth="3"
            />
          </svg>
        </Card>

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="info">{product.brand || 'MV Fashion'}</Badge>
              <Badge className="capitalize">{product.category}</Badge>
              <Badge variant="secondary">{product.fabricWeightGsm} GSM</Badge>
              <Badge variant="secondary">{product.fitType}</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold">{product.name}</h1>
            <p className="font-display text-2xl font-extrabold text-primary">
              ₹{product.basePrice}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                (Express option +₹{product.expressFee})
              </span>
            </p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {product.description}
          </p>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Color: {selectedColor}
            </label>
            <div className="flex flex-wrap gap-3">
              {product.availableColors?.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColor(color.name)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all ${
                    selectedColor === color.name
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:bg-accent'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-border"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span>{color.name}</span>
                  {selectedColor === color.name && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Select Size
              </label>
              <Badge variant={stockCount > 10 ? 'success' : stockCount > 0 ? 'warning' : 'danger'}>
                {stockCount > 0 ? `${stockCount} units available` : 'Out of stock'}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.availableSizes?.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`h-10 min-w-[48px] rounded-xl border px-3 text-sm font-medium transition-all ${
                    selectedSize === size
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border hover:bg-accent'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardContent className="pt-5 flex flex-col sm:flex-row gap-3">
              <Link
                to={`/studio?product=${product.slug}&color=${encodeURIComponent(
                  selectedColor
                )}&size=${selectedSize}`}
                className="flex-1"
              >
                <Button size="lg" className="w-full gap-2" disabled={stockCount === 0}>
                  <Sparkles className="h-4 w-4" />
                  Open in Design Studio
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
