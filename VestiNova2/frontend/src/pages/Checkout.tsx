import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, CreditCard, ShieldCheck, Truck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth';
import { listingAPI, orderAPI } from '@/lib/api';
import { clearCart, getCartItems, removeFromCart, type CartItem } from '@/lib/cart';

export default function CheckoutPage() {
  const [, navigate] = useLocation();
  const { isAuthenticated, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bank' | 'wallet' | 'cod'>('card');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
    orderNote: '',
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    bankRef: '',
    walletNumber: '',
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.name || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || user?.phone || '',
      city: prev.city || user?.location || '',
    }));

    const params = new URLSearchParams(window.location.search);
    const buyNowId = params.get('buyNow');

    const loadItems = async () => {
      if (buyNowId) {
        const response = await listingAPI.getListingById(buyNowId);
        if (response.success && response.listing) {
          const listing = response.listing as any;
          const checkoutItems = [
            {
              listingId: String(listing.id || listing._id),
              title: listing.title,
              price: Number(listing.price || 0),
              originalPrice: listing.originalPrice,
              image: listing.images?.[0]?.url ? `http://localhost:5000${listing.images[0].url}` : '',
              category: listing.category,
              city: listing.city,
              sellerName: listing.sellerSnapshot?.name || 'Seller',
              availableQuantity: Number(listing.availableQuantity || 0),
              quantity: 1,
            },
          ];
          setItems(checkoutItems);
          setQuantities({ [checkoutItems[0].listingId]: 1 });
        } else {
          alert('Selected item is not available for checkout.');
          navigate('/categories');
        }
        return;
      }

      const cartItems = getCartItems();
      const refreshedItems = await Promise.all(
        cartItems.map(async (item) => {
          try {
            const response = await listingAPI.getListingById(item.listingId);
            if (response.success && response.listing) {
              const listing = response.listing as any;
              return {
                ...item,
                availableQuantity: Number(listing.availableQuantity || 0),
                price: Number(listing.price || item.price || 0),
              };
            }
          } catch {
            // Keep cart item fallback if listing fetch fails
          }
          return item;
        })
      );

      setItems(refreshedItems);
      setQuantities(
        refreshedItems.reduce((acc, item) => {
          const maxStock = Math.max(0, Number(item.availableQuantity ?? 1));
          const requested = Number(item.quantity || 1);
          acc[item.listingId] = maxStock > 0 ? Math.min(Math.max(requested, 1), maxStock) : 0;
          return acc;
        }, {} as Record<string, number>)
      );
      if (cartItems.length === 0) {
        navigate('/cart');
      }
    };

    loadItems();
  }, [isAuthenticated, navigate, user]);

  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        const qty = Math.max(1, Number(quantities[item.listingId] || 1));
        return sum + Number(item.price || 0) * qty;
      }, 0),
    [items, quantities]
  );

  const validateCheckout = () => {
    if (!form.fullName || !form.email || !form.phone || !form.addressLine1 || !form.city) {
      return 'Please complete your shipping credentials.';
    }

    if (paymentMethod === 'card' && (!form.cardName || !form.cardNumber || !form.expiry || !form.cvv)) {
      return 'Please complete your card payment credentials.';
    }

    if (paymentMethod === 'bank' && !form.bankRef) {
      return 'Please enter your bank transfer reference.';
    }

    if (paymentMethod === 'wallet' && !form.walletNumber) {
      return 'Please enter your wallet number.';
    }

    return '';
  };

  const handlePlaceOrder = async () => {
    const validationMessage = validateCheckout();
    if (validationMessage) {
      alert(validationMessage);
      return;
    }

    if (items.length === 0) {
      alert('No items selected for checkout.');
      return;
    }

    if (items.some((item) => Number(item.availableQuantity ?? 0) < 1)) {
      alert('One or more items are out of stock. Please remove them and try again.');
      return;
    }

    try {
      setSubmitting(true);
      const deliveryAddress = [
        form.fullName,
        form.phone,
        form.addressLine1,
        form.addressLine2,
        `${form.city}${form.postalCode ? ` - ${form.postalCode}` : ''}`,
      ]
        .filter(Boolean)
        .join(', ');

      const paymentNotes =
        paymentMethod === 'card'
          ? `Payment: Card ending ${form.cardNumber.slice(-4)}`
          : paymentMethod === 'bank'
            ? `Payment: Bank transfer ref ${form.bankRef}`
            : paymentMethod === 'wallet'
              ? `Payment: Wallet ${form.walletNumber}`
              : 'Payment: Cash on delivery';

      for (const item of items) {
        const selectedQty = Math.max(1, Number(quantities[item.listingId] || 1));
        if (selectedQty > Number(item.availableQuantity ?? 0)) {
          throw new Error(`Requested quantity for ${item.title} exceeds available stock.`);
        }
        const response = await orderAPI.createOrder({
          listingId: item.listingId,
          quantity: selectedQty,
          deliveryAddress,
          notes: `${paymentNotes}${form.orderNote ? ` | Note: ${form.orderNote}` : ''}`,
        });

        if (!response.success) {
          throw new Error(response.message || `Failed to place order for ${item.title}`);
        }

        removeFromCart(item.listingId);
      }

      clearCart();
      alert('Order placed successfully. Thank you for shopping with VestiNova.');
      navigate('/dashboard');
    } catch (error: any) {
      alert(error.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 md:px-6">
        <div className="mb-6">
          <Link href="/cart">
            <Button variant="ghost" className="gap-2 -ml-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold mt-2">Secure Checkout</h1>
          <p className="text-muted-foreground">Enter shipping credentials and payment details to place your order.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Truck className="h-5 w-5" /> Shipping Credentials</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>City</Label>
                    <Input value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Address Line 1</Label>
                  <Input value={form.addressLine1} onChange={(e) => setForm((p) => ({ ...p, addressLine1: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Address Line 2 (Optional)</Label>
                  <Input value={form.addressLine2} onChange={(e) => setForm((p) => ({ ...p, addressLine2: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Postal Code (Optional)</Label>
                  <Input value={form.postalCode} onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as 'card' | 'bank' | 'wallet' | 'cod')}>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="card" id="card" /><Label htmlFor="card">Credit/Debit Card (Mock)</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="bank" id="bank" /><Label htmlFor="bank">Bank Transfer (Mock)</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="wallet" id="wallet" /><Label htmlFor="wallet">Wallet / EasyPaisa / JazzCash (Mock)</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="cod" id="cod" /><Label htmlFor="cod">Cash on Delivery</Label></div>
                </RadioGroup>

                {paymentMethod === 'card' && (
                  <div className="grid md:grid-cols-2 gap-4 border rounded-lg p-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label>Cardholder Name</Label>
                      <Input value={form.cardName} onChange={(e) => setForm((p) => ({ ...p, cardName: e.target.value }))} placeholder="Name on card" />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Card Number</Label>
                      <Input value={form.cardNumber} onChange={(e) => setForm((p) => ({ ...p, cardNumber: e.target.value }))} placeholder="4242 4242 4242 4242" />
                    </div>
                    <div className="space-y-2">
                      <Label>Expiry</Label>
                      <Input value={form.expiry} onChange={(e) => setForm((p) => ({ ...p, expiry: e.target.value }))} placeholder="MM/YY" />
                    </div>
                    <div className="space-y-2">
                      <Label>CVV</Label>
                      <Input value={form.cvv} onChange={(e) => setForm((p) => ({ ...p, cvv: e.target.value }))} placeholder="123" />
                    </div>
                  </div>
                )}

                {paymentMethod === 'bank' && (
                  <div className="space-y-2 border rounded-lg p-4">
                    <Label>Bank Transfer Reference</Label>
                    <Input value={form.bankRef} onChange={(e) => setForm((p) => ({ ...p, bankRef: e.target.value }))} placeholder="Enter transfer reference" />
                  </div>
                )}

                {paymentMethod === 'wallet' && (
                  <div className="space-y-2 border rounded-lg p-4">
                    <Label>Wallet Number</Label>
                    <Input value={form.walletNumber} onChange={(e) => setForm((p) => ({ ...p, walletNumber: e.target.value }))} placeholder="03XX XXXXXXX" />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Order Note (Optional)</Label>
                  <Textarea value={form.orderNote} onChange={(e) => setForm((p) => ({ ...p, orderNote: e.target.value }))} placeholder="Any delivery instructions..." />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 max-h-72 overflow-auto pr-1">
                {items.map((item) => (
                  <div key={item.listingId} className="flex gap-3">
                    <img src={item.image || ''} alt={item.title} className="w-14 h-16 rounded object-cover border" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium line-clamp-2">{item.title}</p>
                      <p className="text-xs text-muted-foreground">Rs. {Number(item.price).toLocaleString()}</p>
                      <p className="text-[11px] text-muted-foreground">Stock: {Number(item.availableQuantity ?? 0)}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-xs">Qty</span>
                        <Input
                          type="number"
                          min={0}
                          max={Math.max(0, Number(item.availableQuantity ?? 0))}
                          value={quantities[item.listingId] ?? 0}
                          disabled={Number(item.availableQuantity ?? 0) < 1}
                          onChange={(e) => {
                            const raw = Number(e.target.value || 0);
                            const maxStock = Math.max(0, Number(item.availableQuantity ?? 0));
                            const clamped = maxStock > 0 ? Math.min(Math.max(1, raw), maxStock) : 0;
                            setQuantities((prev) => ({ ...prev, [item.listingId]: clamped }));
                          }}
                          className="h-8 w-20"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-3 flex justify-between font-semibold">
                <span>Total</span>
                <span>Rs. {total.toLocaleString()}</span>
              </div>
              <Button className="w-full gap-2" onClick={handlePlaceOrder} disabled={submitting || items.length === 0}>
                <ShieldCheck className="h-4 w-4" />
                {submitting ? 'Placing Order...' : 'Place Order'}
              </Button>
              <p className="text-xs text-muted-foreground">
                This is a mock payment flow for now. After entering credentials, orders are placed automatically.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}
