import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCartItems, removeFromCart, type CartItem } from '@/lib/cart';

export default function CartPage() {
  const [, navigate] = useLocation();
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(getCartItems());
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price || 0), 0),
    [items]
  );

  const handleRemove = (listingId: string) => {
    removeFromCart(listingId);
    setItems(getCartItems());
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="pt-24 pb-16 max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Your Cart</h1>
            <p className="text-muted-foreground mt-1">{items.length} item{items.length === 1 ? '' : 's'} ready for checkout</p>
          </div>
          <Badge variant="secondary" className="text-sm">Subtotal: Rs. {subtotal.toLocaleString()}</Badge>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
              <p className="text-muted-foreground mb-6">Browse approved listings and add your favorites.</p>
              <Link href="/categories">
                <Button>Browse Listings</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <Card key={item.listingId}>
                  <CardContent className="p-4 md:p-5 flex gap-4 items-center">
                    <img
                      src={item.image || ''}
                      alt={item.title}
                      className="w-20 h-24 md:w-24 md:h-28 rounded-lg object-cover border"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold line-clamp-1">{item.title}</p>
                      <p className="text-sm text-muted-foreground">{item.category || 'Fashion Item'} • {item.city || '-'}</p>
                      <p className="text-lg font-bold mt-1">Rs. {Number(item.price).toLocaleString()}</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button variant="outline" size="sm" onClick={() => navigate(`/item/${item.listingId}`)}>
                        View
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleRemove(item.listingId)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="h-fit">
              <CardContent className="p-5 space-y-4">
                <h3 className="font-semibold text-lg">Order Summary</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Items</span>
                  <span>{items.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>Free</span>
                </div>
                <div className="border-t pt-3 flex justify-between font-semibold">
                  <span>Total</span>
                  <span>Rs. {subtotal.toLocaleString()}</span>
                </div>
                <Button className="w-full gap-2" onClick={() => navigate('/checkout')}>
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
