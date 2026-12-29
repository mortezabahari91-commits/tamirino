import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, RotateCcw } from 'lucide-react';
import { AccountStateScreen } from './components/auth/AccountStateScreen';
import { LoginPage } from './components/auth/LoginPage';
import { ConfigErrorScreen } from './components/common/ConfigErrorScreen';
import { AppHeader } from './components/layout/AppHeader';
import { OrderDetailsPage } from './components/orders/OrderDetailsPage';
import type { SortKey, StatusFilterValue } from './components/orders/OrderFiltersBar';
import { OrdersPage } from './components/orders/OrdersPage';
import { supabaseConfigValidation } from './lib/supabaseClient';
import { authService, type AuthIdentity } from './services/authService';
import { filterOrders, orderService } from './services/orderService';
import type { AuthSession, LoginCredentials, OrderStatus, RepairOrder } from './types/models';

type ProfileResolutionStatus = 'idle' | 'loading' | 'ready' | 'unassigned' | 'error';

export default function App() {
  const [isAuthInitializing, setIsAuthInitializing] = useState(
    supabaseConfigValidation.isValid
  );
  const [authIdentity, setAuthIdentity] = useState<AuthIdentity | null>(null);
  const [workshopSession, setWorkshopSession] = useState<AuthSession | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileResolutionStatus>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRetryCounter, setProfileRetryCounter] = useState(0);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [allOrders, setAllOrders] = useState<RepairOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [sort, setSort] = useState<SortKey>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterValue>('همه');

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<RepairOrder | null>(null);
  const [isLoadingOrderDetail, setIsLoadingOrderDetail] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState<string | null>(null);

  // Track active user ID and monotonically increasing request sequence numbers
  // so stale async responses from previous accounts/sessions are always ignored.
  const activeUserIdRef = useRef<string | null>(null);
  const profileRequestIdRef = useRef(0);
  const ordersRequestIdRef = useRef(0);
  const orderDetailRequestIdRef = useRef(0);

  const clearTenantState = useCallback((nextUserId: string | null) => {
    activeUserIdRef.current = nextUserId;
    profileRequestIdRef.current += 1;
    ordersRequestIdRef.current += 1;
    orderDetailRequestIdRef.current += 1;

    setWorkshopSession(null);
    setProfileStatus(nextUserId ? 'loading' : 'idle');
    setProfileError(null);

    setAllOrders([]);
    setSort('new');
    setIsLoadingOrders(false);
    setOrdersError(null);

    setSearchQuery('');
    setSelectedStatus('همه');

    setSelectedOrderId(null);
    setSelectedOrderDetail(null);
    setIsLoadingOrderDetail(false);
    setOrderDetailError(null);
  }, []);

  const syncAuthIdentity = useCallback(
    (nextIdentity: AuthIdentity | null) => {
      const nextUserId = nextIdentity?.id ?? null;
      const prevUserId = activeUserIdRef.current;

      if (prevUserId !== nextUserId) {
        clearTenantState(nextUserId);
      }

      setAuthIdentity(nextIdentity);
    },
    [clearTenantState]
  );

  // 1. Restore session on page refresh and subscribe synchronously to auth changes
  useEffect(() => {
    if (!supabaseConfigValidation.isValid) {
      return;
    }

    let isMounted = true;

    const unsubscribe = authService.onAuthStateChange((_event, identity) => {
      if (!isMounted) return;
      syncAuthIdentity(identity);
      setIsAuthInitializing(false);
    });

    void authService
      .getCurrentAuthIdentity()
      .then((identity) => {
        if (!isMounted) return;
        syncAuthIdentity(identity);
      })
      .catch(() => {
        if (!isMounted) return;
        syncAuthIdentity(null);
      })
      .finally(() => {
        if (!isMounted) return;
        setIsAuthInitializing(false);
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [syncAuthIdentity]);

  // 2. Asynchronously resolve profile & workshop separately from auth event callback
  useEffect(() => {
    if (!supabaseConfigValidation.isValid || !authIdentity) {
      return;
    }

    const requestId = ++profileRequestIdRef.current;
    const expectedUserId = authIdentity.id;

    setProfileStatus('loading');
    setProfileError(null);

    void authService
      .resolveWorkshopSession(authIdentity)
      .then((resolution) => {
        if (
          requestId !== profileRequestIdRef.current ||
          activeUserIdRef.current !== expectedUserId
        ) {
          return;
        }

        if (resolution.status === 'ready') {
          setWorkshopSession(resolution.session);
          setProfileStatus('ready');
          setProfileError(null);
          return;
        }

        if (resolution.status === 'unassigned') {
          setWorkshopSession(null);
          setProfileStatus('unassigned');
          setProfileError(null);
          return;
        }

        setWorkshopSession(null);
        setProfileStatus('error');
        setProfileError(resolution.errorMessage);
      })
      .catch(() => {
        if (
          requestId !== profileRequestIdRef.current ||
          activeUserIdRef.current !== expectedUserId
        ) {
          return;
        }
        setWorkshopSession(null);
        setProfileStatus('error');
        setProfileError('دریافت اطلاعات تعمیرگاه با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
      });
  }, [authIdentity?.id, authIdentity?.email, profileRetryCounter]);

  // 3. Load live workshop orders via RLS once workshop session is resolved
  const loadOrders = useCallback(async (expectedUserId: string) => {
    const requestId = ++ordersRequestIdRef.current;
    setIsLoadingOrders(true);
    setOrdersError(null);

    try {
      const data = await orderService.listOrders();
      if (
        requestId !== ordersRequestIdRef.current ||
        activeUserIdRef.current !== expectedUserId
      ) {
        return;
      }
      setAllOrders(data);
    } catch (error) {
      if (
        requestId !== ordersRequestIdRef.current ||
        activeUserIdRef.current !== expectedUserId
      ) {
        return;
      }
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'دریافت فهرست سفارش‌ها با خطا مواجه شد.';
      setOrdersError(message);
    } finally {
      if (
        requestId === ordersRequestIdRef.current &&
        activeUserIdRef.current === expectedUserId
      ) {
        setIsLoadingOrders(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!workshopSession || profileStatus !== 'ready') {
      return;
    }
    void loadOrders(workshopSession.user.id);
  }, [workshopSession, profileStatus, loadOrders]);

  // 4. Fetch live individual order details when an order is opened
  const fetchOrderDetail = useCallback(async (orderId: string, expectedUserId: string) => {
    const requestId = ++orderDetailRequestIdRef.current;
    setIsLoadingOrderDetail(true);
    setOrderDetailError(null);

    try {
      const freshOrder = await orderService.getOrderById(orderId);
      if (
        requestId !== orderDetailRequestIdRef.current ||
        activeUserIdRef.current !== expectedUserId
      ) {
        return;
      }

      if (!freshOrder) {
        setSelectedOrderDetail(null);
        setOrderDetailError('سفارش مورد نظر یافت نشد یا دسترسی به آن مجاز نیست.');
        return;
      }

      setSelectedOrderDetail(freshOrder);
      setAllOrders((prev) =>
        prev.map((item) => (item.id === freshOrder.id ? freshOrder : item))
      );
    } catch (error) {
      if (
        requestId !== orderDetailRequestIdRef.current ||
        activeUserIdRef.current !== expectedUserId
      ) {
        return;
      }
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'دریافت جزئیات سفارش با خطا مواجه شد.';
      setOrderDetailError(message);
    } finally {
      if (
        requestId === orderDetailRequestIdRef.current &&
        activeUserIdRef.current === expectedUserId
      ) {
        setIsLoadingOrderDetail(false);
      }
    }
  }, []);

  const filteredOrders = useMemo(
    () => filterOrders(allOrders, { searchQuery, status: selectedStatus }),
    [allOrders, searchQuery, selectedStatus]
  );

  const handleLogin = async (credentials: LoginCredentials) => {
    const identity = await authService.signIn(credentials);
    syncAuthIdentity(identity);
  };

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);

    // Clear all tenant state synchronously first so previous workshop data
    // never flashes during sign-out or account switching.
    syncAuthIdentity(null);

    try {
      await authService.signOut();
    } catch {
      // Even if signOut returns an error, local state stays cleared.
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSelectOrder = (orderId: string) => {
    if (!workshopSession) return;

    const existing = allOrders.find((order) => order.id === orderId) ?? null;
    setSelectedOrderId(orderId);
    setSelectedOrderDetail(existing);
    setOrderDetailError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    void fetchOrderDetail(orderId, workshopSession.user.id);
  };

  const handleBackToOrders = () => {
    orderDetailRequestIdRef.current += 1;
    setSelectedOrderId(null);
    setSelectedOrderDetail(null);
    setOrderDetailError(null);
    setIsLoadingOrderDetail(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    const expectedUserId = activeUserIdRef.current;
    if (!expectedUserId) {
      throw new Error('نشست کاربری معتبر نیست. لطفاً دوباره وارد شوید.');
    }

    const updatedOrder = await orderService.updateOrderStatus(orderId, newStatus);

    if (activeUserIdRef.current !== expectedUserId) {
      return;
    }

    setSelectedOrderDetail(updatedOrder);
    setAllOrders((prev) =>
      prev.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
    );
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedStatus('همه');
  };

  if (!supabaseConfigValidation.isValid) {
    return <ConfigErrorScreen validation={supabaseConfigValidation} />;
  }

  if (isAuthInitializing) {
    return (
      <AccountStateScreen
        mode="loading"
        message="در حال بررسی نشست کاربری..."
      />
    );
  }

  if (!authIdentity) {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (profileStatus === 'loading' || profileStatus === 'idle') {
    return (
      <AccountStateScreen
        mode="loading"
        message="در حال بارگذاری اطلاعات تعمیرگاه..."
      />
    );
  }

  if (profileStatus === 'unassigned') {
    return (
      <AccountStateScreen
        mode="unassigned"
        userEmail={authIdentity.email}
        isSigningOut={isSigningOut}
        onLogout={handleLogout}
      />
    );
  }

  if (profileStatus === 'error' || !workshopSession || workshopSession.user.id !== authIdentity.id) {
    return (
      <AccountStateScreen
        mode="error"
        message={profileError ?? undefined}
        isSigningOut={isSigningOut}
        onRetry={() => setProfileRetryCounter((count) => count + 1)}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        session={workshopSession}
        activeOrderNumber={selectedOrderDetail?.order_number ?? null}
        isSigningOut={isSigningOut}
        onNavigateOrders={handleBackToOrders}
        onLogout={handleLogout}
      />

      <main>
        {selectedOrderId ? (
          selectedOrderDetail ? (
            <OrderDetailsPage
              order={selectedOrderDetail}
              onBack={handleBackToOrders}
              onSaveStatus={handleSaveOrderStatus}
            />
          ) : isLoadingOrderDetail ? (
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-sky-700" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-slate-600">
                  در حال دریافت جزئیات سفارش...
                </p>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
              <div
                role="alert"
                className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center"
              >
                <p className="text-base font-semibold text-slate-900">
                  {orderDetailError ?? 'سفارش مورد نظر یافت نشد.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleBackToOrders}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    <span>بازگشت به فهرست سفارش‌ها</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void fetchOrderDetail(selectedOrderId, workshopSession.user.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>تلاش مجدد</span>
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          <OrdersPage
            sort={sort}
            onSort={setSort}
            workshop={workshopSession.workshop}
            allOrders={allOrders}
            filteredOrders={filteredOrders}
            isLoading={isLoadingOrders}
            errorMessage={ordersError}
            searchQuery={searchQuery}
            selectedStatus={selectedStatus}
            onSearchChange={setSearchQuery}
            onStatusChange={setSelectedStatus}
            onResetFilters={handleResetFilters}
            onRetry={() => void loadOrders(workshopSession.user.id)}
            onSelectOrder={handleSelectOrder}
          />
        )}
      </main>
    </div>
  );
}
