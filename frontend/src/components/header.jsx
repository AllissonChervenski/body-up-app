import { BarChart3, Dumbbell, Folder, List } from 'lucide-react';

export function Header({ screen }) {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <a className="wordmark" href="#inicio" aria-label="Body Up, início">
          <span className="brand-icon"><Dumbbell size={23} strokeWidth={2.5} aria-hidden="true" /></span>
          <span>Body <span className="wordmark-accent">Up</span></span>
        </a>
        <nav aria-label="Navegação principal">
          <a className="nav-link" aria-current={screen === 'home' ? 'page' : undefined} href="#historico"><List size={18} aria-hidden="true" /> Histórico</a>
          <a className="nav-link" aria-current={screen === 'library' ? 'page' : undefined} href="#meus-treinos"><Folder size={18} aria-hidden="true" /> Meus treinos</a>
          <a className="nav-link" aria-current={screen === 'evolution' ? 'page' : undefined} href="#evolucao"><BarChart3 size={18} aria-hidden="true" /> Evolução</a>
        </nav>
      </div>
    </header>
  );
}
