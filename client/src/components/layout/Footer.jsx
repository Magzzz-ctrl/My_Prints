import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export function Footer() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  return (
    <footer className="border-t border-border/70 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {!isAdmin && (
          <div className="grid gap-8 md:grid-cols-4 pb-8">
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg"
                  alt="My_Prints Logo"
                  className="h-8 w-11 rounded-md object-contain bg-white px-1 py-0.5 border border-border/60"
                />
                <span className="font-display text-lg font-bold">My_Prints</span>
              </div>
              <p className="max-w-md text-sm text-muted-foreground leading-relaxed">
                Premium custom T-shirt printing crafted by MV Fashion. Design online,
                approve your sample proof before printing, and enjoy reliable pan-India delivery.
              </p>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-semibold">Explore</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/products" className="hover:text-foreground">T-Shirt Catalog</Link></li>
                <li><Link to="/studio" className="hover:text-foreground">Design Studio</Link></li>
                <li><Link to="/dashboard" className="hover:text-foreground">Order Tracking</Link></li>
                <li><Link to="/studio" className="hover:text-foreground">Cash on Delivery (COD) & Online Pay</Link></li>
                <li><Link to="/admin/login" className="hover:text-foreground text-primary/90">Admin Portal</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-semibold">Customer Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>support@myprints.in</li>
                <li>Mon – Sat · 9:00 AM – 7:00 PM</li>
                <li>English · ಕನ್ನಡ · हिन्दी · తెలుగు · தமிழ் · മലയാളം</li>
              </ul>
            </div>
          </div>
        )}

        <div className="flex items-center justify-center border-t border-border/60 pt-6 text-xs text-muted-foreground">
          <p>© 2026 My_Prints</p>
        </div>
      </div>
    </footer>
  );
}
