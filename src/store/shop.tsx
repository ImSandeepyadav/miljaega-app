/**
 * Shop context — streams the signed-in owner's shop (first one) and exposes it
 * to the shop app. `ownerUid` comes from the session. Screens call useShop().
 */
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useSession } from './session';
import { api } from '../api';
import type { ShopDoc } from '../api/types';

interface ShopCtx {
  shop: ShopDoc | null;
  ownerUid: string | null;
  loading: boolean;
}

const Ctx = createContext<ShopCtx>({ shop: null, ownerUid: null, loading: true });

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const ownerUid = useSession(s => s.uid);
  const [shop, setShop] = useState<ShopDoc | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ownerUid) return;
    setLoading(true);
    return api.streamMyShops(ownerUid, shops => {
      setShop(shops[0] ?? null);
      setLoading(false);
    });
  }, [ownerUid]);

  return <Ctx.Provider value={{ shop, ownerUid, loading }}>{children}</Ctx.Provider>;
}

export const useShop = () => useContext(Ctx);
