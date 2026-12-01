import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ currentPage, totalPages, onNext, onPrevious }) {
  return (
    <nav className="pagination" aria-label="Páginas do histórico">
      <button type="button" className="button button-secondary" onClick={onPrevious} disabled={currentPage === 1}>
        <ChevronLeft size={18} aria-hidden="true" /> Anterior
      </button>
      <span>Página {currentPage} de {totalPages}</span>
      <button type="button" className="button button-secondary" onClick={onNext} disabled={currentPage === totalPages}>
        Próxima <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}
