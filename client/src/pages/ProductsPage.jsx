import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import { api } from '../api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';

const CATEGORIES = ['all', 'classic', 'oversized', 'premium'];

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());

    api
      .get(`/products?${params.toString()}`)
      .then((res) => setProducts(res.data.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge>Print-Ready Blanks</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            T-Shirt Catalog
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Filter by silhouette, inspect live inventory across XS–XXL, and customize in our Design Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search tees, GSM..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1.5 rounded-xl border border-border p-1 bg-card">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  category === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-80 w-full" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No matching T-shirts found.</p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Card key={product._id} className="flex flex-col justify-between overflow-hidden hover:border-primary/40 transition-colors">
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="capitalize">
                    {product.category} · {product.fabricWeightGsm} GSM
                  </Badge>
                  <Badge variant={product.totalStock > 20 ? 'success' : 'warning'}>
                    {product.totalStock > 0 ? `${product.totalStock} in stock` : 'Out of stock'}
                  </Badge>
                </div>

                {/* Minimal Garment Visual */}
                <div className="flex h-44 items-center justify-center rounded-xl bg-muted/40 border border-border/50">
                  <svg viewBox="0 0 260 240" className="h-36 w-36">
                    <path
                      d={
                        product.category === 'oversized'
                          ? 'M95 22 L42 36 L10 96 L38 144 L60 128 L60 222 L200 222 L200 128 L222 144 L250 96 L218 36 L165 22 Q130 48 95 22 Z'
                          : 'M98 22 L54 34 L26 84 L48 124 L66 112 L68 222 L192 222 L194 112 L212 124 L234 84 L206 34 L162 22 Q130 46 98 22 Z'
                      }
                      fill={product.availableColors?.[0]?.hex || '#09090b'}
                      stroke="#52525b"
                      strokeWidth="3"
                    />
                  </svg>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg">{product.name}</CardTitle>
                  <span className="font-display text-lg font-bold text-primary shrink-0">
                    ₹{product.basePrice}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {product.description}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {product.availableColors?.map((c) => (
                      <span
                        key={c.name}
                        title={c.name}
                        className="h-5 w-5 rounded-full border border-border shadow-sm"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Sizes: {product.availableSizes?.join(' · ')}
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <Link to={`/products/${product.slug}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      View Details
                    </Button>
                  </Link>
                  <Link to={`/studio?product=${product.slug}`} className="flex-1">
                    <Button size="sm" className="w-full gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Customize
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
