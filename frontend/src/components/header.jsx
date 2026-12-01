import { Dumbbell, List } from 'lucide-react';

export function Header() {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <a className="wordmark" href="#inicio" aria-label="Body Up, início">
          <span className="brand-icon"><Dumbbell size={23} strokeWidth={2.5} aria-hidden="true" /></span>
          <span>BODY<span className="wordmark-accent">UP</span></span>
        </a>
        <nav aria-label="Navegação principal">
          <a className="nav-link" href="#historico"><List size={18} aria-hidden="true" /> Histórico</a>
        </nav>
      </div>
    </header>
  );
}
