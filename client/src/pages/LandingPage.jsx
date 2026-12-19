import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Truck,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/axios';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';
import { Accordion } from '../components/ui/Accordion';

const FAQS = [
  {
    q: 'Which languages does the My_Prints AI Assistant support?',
    a: 'Our Groq-powered assistant fluently understands and responds in English, Kannada (ಕನ್ನಡ), Hindi (हिन्दी), Telugu (తెలుగు), Tamil (தமிழ்), and Malayalam (മലയാളം).',
  },
  {
    q: 'How does the Design Approval Workflow work?',
    a: 'After you upload your artwork in the AI Studio and place an order, our print team uploads a studio proof mockup. You can compare versions and click Approve Design, Reject, or Request Modifications directly from your dashboard.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'My_Prints supports Razorpay (UPI, Cards, Netbanking) when configured, and automatically includes zero-friction Cash On Delivery (COD) for every order.',
  },
  {
    q: 'How is the Expected Delivery Date calculated?',
    a: 'Our Scheduling Engine checks live print queue units against our daily production capacity (50 shirts/day) and factors in Standard (3-day transit) or Express (1-day transit) delivery.',
  },
];

export function LandingPage() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  useEffect(() => {
    api
      .get('/products?featured=true')
      .then((res) => setFeaturedProducts(res.data.products || []))
      .catch(() => {});
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast.error('Please fill in all contact fields.');
      return;
    }
    toast.success('Message received! Our studio team will reply shortly.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border/60 gradient-grid">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-600/12 via-cyan-500/5 to-background" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[520px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-3xl" />

        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:py-28 lg:px-8 relative z-10 space-y-8">
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-[64px] leading-[1.06]">
            <span className="block">Craft Custom Apparel</span>
            <span className="block bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              Built to Impress
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            Create bespoke T-shirts in our easy studio, check your real sample picture
            before printing starts, and get quick help from MV_Assistant in 6 languages.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
            <Link to="/studio">
              <Button size="lg" className="gap-2 shadow-lg shadow-primary/25">
                <Wand2 className="h-4 w-4" />
                Start Designing
              </Button>
            </Link>
            <Link to="/products">
              <Button size="lg" variant="outline" className="gap-2">
                View T-Shirts
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {/* Simple 3-Step Highlights */}
          <div className="mx-auto grid max-w-4xl gap-4 pt-6 sm:grid-cols-3 text-left">
            {[
              {
                step: '01',
                title: 'Pick & Design',
                desc: 'Choose a T-shirt color and add your own image, badge, or custom text.',
              },
              {
                step: '02',
                title: 'Approve Your Sample',
                desc: 'We share a real mockup image first so you can say Yes before we print.',
              },
              {
                step: '03',
                title: 'Fast Delivery',
                desc: 'Follow your order step by step until it arrives at your door.',
              },
            ].map((item) => (
              <Card key={item.step} className="bg-card/75 backdrop-blur-md">
                <CardContent className="pt-5 space-y-1.5">
                  <span className="text-[11px] font-bold tracking-widest text-primary uppercase">
                    Step {item.step}
                  </span>
                  <h3 className="font-display text-sm font-semibold">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* HOW MY_PRINTS WORKS (SIMPLE ENGLISH) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <Badge variant="info">How My_Prints Works</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight">
            Simple Steps From Idea to T-Shirt
          </h2>
          <p className="text-muted-foreground">
            No design skills needed. Follow four easy steps to get custom T-shirts made just for you.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Layers,
              title: '1. Easy T-Shirt Designer',
              desc: 'Pick a Black, White, Blue, Red, or Brown shirt. Upload a photo, add text, or pick a ready-made badge.',
            },
            {
              icon: ShieldCheck,
              title: '2. Check Before Printing',
              desc: 'Our team sends a sample picture of your shirt. Click Approve or ask for changes anytime.',
            },
            {
              icon: Bot,
              title: '3. MV_Assistant Voice & Chat',
              desc: 'Speak or type in English, Kannada, Hindi, Telugu, Tamil, or Malayalam to get instant help.',
            },
            {
              icon: Truck,
              title: '4. Easy Order Tracking',
              desc: 'See every step clearly from design review to printing, packing, and delivery.',
            },
          ].map((s) => (
            <Card key={s.title} className="bg-card/60 hover:border-primary/40 transition-colors">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <s.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{s.desc}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* PRODUCT SHOWCASE */}
      <section className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge>Featured Blanks</Badge>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Studio-Grade T-Shirts Ready to Print
              </h2>
            </div>
            <Link to="/products">
              <Button variant="outline" className="gap-2">
                View All Products
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {(featuredProducts.length
              ? featuredProducts.slice(0, 3)
              : [
                  {
                    _id: '1',
                    slug: 'classic-essential-crewneck-tee',
                    name: 'Classic Essential Crewneck Tee',
                    category: 'classic',
                    fabricWeightGsm: 180,
                    basePrice: 499,
                    description: '180 GSM combed cotton built for crisp everyday prints.',
                  },
                  {
                    _id: '2',
                    slug: 'heavyweight-oversized-tee',
                    name: 'Heavyweight Drop-Shoulder Oversized Tee',
                    category: 'oversized',
                    fabricWeightGsm: 240,
                    basePrice: 699,
                    description: '240 GSM French Terry boxy streetwear silhouette.',
                  },
                  {
                    _id: '3',
                    slug: 'supima-ultra-soft-studio-tee',
                    name: 'Supima Ultra-Soft Studio Tee',
                    category: 'premium',
                    fabricWeightGsm: 200,
                    basePrice: 799,
                    description: '200 GSM Supima cotton with ultra-vibrant ink retention.',
                  },
                ]
            ).map((p) => (
              <Card key={p._id} className="flex flex-col justify-between overflow-hidden">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="capitalize">
                      {p.category} · {p.fabricWeightGsm} GSM
                    </Badge>
                    <span className="font-display text-lg font-bold text-primary">
                      ₹{p.basePrice}
                    </span>
                  </div>
                  <CardTitle className="pt-2">{p.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {p.description}
                  </p>
                  <div className="flex gap-2">
                    <Link to={`/products/${p.slug}`} className="flex-1">
                      <Button variant="outline" className="w-full" size="sm">
                        Details
                      </Button>
                    </Link>
                    <Link to={`/studio?product=${p.slug}`} className="flex-1">
                      <Button className="w-full" size="sm">
                        Customize
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING TIERS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <Badge>Transparent Pricing</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight">
            Zero Setup Fees. Pay Only Per Print.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              tier: 'Single Custom Tee',
              price: '₹499',
              desc: 'Perfect for personal gifts and custom 1-off drops.',
              features: [
                '180 GSM Combed Cotton',
                'Interactive Canvas + Cloudinary Proof',
                'Admin Mockup Approval Included',
                'COD or Razorpay Checkout',
              ],
              highlight: false,
            },
            {
              tier: 'Oversized Creator Drop',
              price: '₹699',
              desc: 'Heavyweight 240 GSM drop-shoulder fit for brands.',
              features: [
                '240 GSM French Terry Oversized',
                'Multi-Version Mockup Comparisons',
                'Priority Express Option (+₹149)',
                '6-Language AI Order Concierge',
              ],
              highlight: true,
            },
            {
              tier: 'Campus / Team Bulk (10+)',
              price: '₹399',
              desc: 'Engineered for college fests, clubs, and hackathons.',
              features: [
                'Dedicated Print Capacity Slot',
                'Urgent Escalation Support',
                'Mixed Sizes XS–XXL',
                'Free Standard Pan-India Delivery',
              ],
              highlight: false,
            },
          ].map((plan) => (
            <Card
              key={plan.tier}
              className={
                plan.highlight
                  ? 'border-primary/60 bg-gradient-to-b from-primary/10 to-card shadow-lg shadow-primary/10'
                  : ''
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.tier}</CardTitle>
                  {plan.highlight && <Badge>Popular</Badge>}
                </div>
                <div className="pt-3 font-display text-3xl font-extrabold">
                  {plan.price}
                  <span className="text-sm font-normal text-muted-foreground"> / shirt</span>
                </div>
                <p className="text-sm text-muted-foreground">{plan.desc}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/studio" className="block">
                  <Button
                    variant={plan.highlight ? 'default' : 'outline'}
                    className="w-full"
                  >
                    Start This Design
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS & FAQ */}
      <section className="border-t border-border/60 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-2">
          <div className="space-y-6">
            <div>
              <Badge variant="success">Creator Reviews</Badge>
              <h2 className="mt-2 font-display text-2xl font-bold">
                Trusted by Campus Clubs & Indie Labels
              </h2>
            </div>
            <div className="space-y-4">
              {[
                {
                  name: 'Karthik Gowda · Bengaluru',
                  quote:
                    'Asked the chatbot in Kannada when our 30 hackathon tees would arrive—it checked live print slots and gave the exact date!',
                },
                {
                  name: 'Ananya Sharma · Mumbai',
                  quote:
                    'Being able to inspect the admin mockup v1, request a slight scale bump, and approve v2 saved our merch launch.',
                },
              ].map((t) => (
                <Card key={t.name}>
                  <CardContent className="pt-6 space-y-2">
                    <p className="text-sm leading-relaxed">“{t.quote}”</p>
                    <p className="text-xs font-semibold text-primary">{t.name}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <Badge>FAQ</Badge>
              <h2 className="mt-2 font-display text-2xl font-bold">
                Frequently Asked Questions
              </h2>
            </div>
            <Accordion items={FAQS} />
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Need Custom Bulk Quotes?</CardTitle>
            <p className="text-sm text-muted-foreground">
              Send us a message or use the floating multilingual AI assistant anytime.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleContactSubmit} className="grid gap-4 sm:grid-cols-2">
              <Input
                placeholder="Your Name"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              />
              <Input
                type="email"
                placeholder="Email Address"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Textarea
                  placeholder="Tell us about quantity, sizes, or print deadline..."
                  value={contactForm.message}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, message: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Send Inquiry</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
