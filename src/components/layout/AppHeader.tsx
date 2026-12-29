import { LogOut, Store, Wrench } from 'lucide-react';
import type { AuthSession } from '../../types/models';

interface AppHeaderProps {
  session: AuthSession;
  activeOrderNumber?: string | null;
  isSigningOut?: boolean;
  onNavigateOrders: () => void;
  onLogout: () => void;
}

export function Wordmark() {
  return <span className="wordmark"><span><Wrench size={21} strokeWidth={2.6} aria-hidden /></span>تعمیرینو</span>;
}

export function AppHeader({session, isSigningOut, onNavigateOrders, onLogout}: AppHeaderProps) {
  return (
    <header className="topbar">
      <div className="frame">
        <button aria-label="تعمیرینو، فهرست سفارش‌ها" onClick={onNavigateOrders}><Wordmark /></button>
        <span className="shop"><Store size={17} aria-hidden />{session.workshop.name} · {session.workshop.city}</span>
        <span className="operator">{session.user.full_name}</span>
        <button className="signout" onClick={onLogout} disabled={isSigningOut}>
          <LogOut size={16} aria-hidden />{isSigningOut ? 'خروج…' : 'خروج'}
        </button>
      </div>
    </header>
  );
}
