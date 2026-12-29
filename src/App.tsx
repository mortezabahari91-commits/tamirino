import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoginPage } from './components/auth/LoginPage';
import { AppHeader } from './components/layout/AppHeader';
import { OrderDetailsPage } from './components/orders/OrderDetailsPage';
import type { StatusFilterValue } from './components/orders/OrderFiltersBar';
import { OrdersPage } from './components/orders/OrdersPage';
import { authService } from './services/authService';
import { filterOrders, orderService } from './services/orderService';
import type { AuthSession, LoginCredentials, OrderStatus, RepairOrder } from './types/models';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    authService.getStoredSession()
  );
  const [allOrders, setAllOrders] = useState<RepairOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterValue>('همه');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const loadWorkshopOrders = useCallback(async (workshopId: string) => {
    setIsLoadingOrders(true);
    try {
      const data = await orderService.listOrders(workshopId);
      setAllOrders(data);
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!session) {
      setAllOrders([]);
      setSelectedOrderId(null);
      return;
    }
    void loadWorkshopOrders(session.workshop.id);
  }, [session, loadWorkshopOrders]);

  const filteredOrders = useMemo(
    () => filterOrders(allOrders, { searchQuery, status: selectedStatus }),
    [allOrders, searchQuery, selectedStatus]
  );

  const activeOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return allOrders.find((order) => order.id === selectedOrderId) ?? null;
  }, [allOrders, selectedOrderId]);

  const handleLogin = async (credentials: LoginCredentials) => {
    const newSession = await authService.signIn(credentials);
    setSession(newSession);
    setSearchQuery('');
    setSelectedStatus('همه');
    setSelectedOrderId(null);
  };

  const handleLogout = async () => {
    await authService.signOut();
    setSession(null);
    setSelectedOrderId(null);
    setSearchQuery('');
    setSelectedStatus('همه');
  };

  const handleSaveOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    if (!session) return;
    const updatedOrder = await orderService.updateOrderStatus(
      session.workshop.id,
      orderId,
      newStatus
    );

    setAllOrders((prev) =>
      prev.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
    );
  };

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToOrders = () => {
    setSelectedOrderId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedStatus('همه');
  };

  if (!session) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        session={session}
        activeOrderNumber={activeOrder?.order_number ?? null}
        onNavigateOrders={handleBackToOrders}
        onLogout={handleLogout}
      />

      <main>
        {activeOrder ? (
          <OrderDetailsPage
            order={activeOrder}
            onBack={handleBackToOrders}
            onSaveStatus={handleSaveOrderStatus}
          />
        ) : (
          <OrdersPage
            workshop={session.workshop}
            allOrders={allOrders}
            filteredOrders={filteredOrders}
            isLoading={isLoadingOrders}
            searchQuery={searchQuery}
            selectedStatus={selectedStatus}
            onSearchChange={setSearchQuery}
            onStatusChange={setSelectedStatus}
            onResetFilters={handleResetFilters}
            onSelectOrder={handleSelectOrder}
          />
        )}
      </main>
    </div>
  );
}
