import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, X } from 'lucide-react';
import { usePosFactures } from '../../hooks/usePosFactures';

interface DetailFacturePanelProps {
  idFacture: string;
  numeroFacture: string;
  date: string;
  onClose: () => void;
}

const formatNombre = (num: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(num);

const DetailFacturePanel: React.FC<DetailFacturePanelProps> = ({
  idFacture,
  numeroFacture,
  date,
  onClose,
}) => {
  const { factureActive: facture, error, getFactureById } = usePosFactures();
  const [chargement, setChargement] = useState(true);
  const closeRef = useRef<HTMLButtonElement>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      await getFactureById(idFacture);
    } catch {
      // Le message est déjà exposé par `error` du hook
    } finally {
      setChargement(false);
    }
  }, [getFactureById, idFacture]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Focus sur le panneau, blocage du défilement, puis retour à la ligne d'origine
  useEffect(() => {
    const elementPrecedent = document.activeElement as HTMLElement | null;
    const overflowPrecedent = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrecedent;
      elementPrecedent?.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const articles = facture?.details ?? [];
  const total = facture?.total_final ?? facture?.montant;

  // Portail : le panneau n'hérite pas de la mise en page du rapport
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-facture-titre"
        className="relative flex h-full w-full sm:max-w-md flex-col bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id="detail-facture-titre" className="truncate text-lg font-semibold text-gray-900">
              {numeroFacture}
            </h2>
            <p className="text-sm text-gray-500">
              {new Date(date).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5">
          {chargement ? (
            <div className="flex justify-center py-12 text-gray-400">
              <RefreshCw className="h-6 w-6 animate-spin" aria-label="Chargement" />
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={charger}
                className="mt-3 text-sm font-medium text-gray-700 underline"
              >
                Réessayer
              </button>
            </div>
          ) : articles.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-500">Aucun article à afficher.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {articles.map((article, idx) => {
                const quantite = article.quantite ?? 1;
                const prixUnitaire = article.prixVente ?? article.prixUnitaireTTC ?? 0;
                // `||` et non `??` : l'API renvoie sousTotal = 0 sur les lignes
                const montant = article.prixTotal || article.sousTotal || prixUnitaire * quantite;
                return (
                  <li key={article.id ?? idx} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-gray-900">
                        {article.designation || '—'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatNombre(quantite)} × {formatNombre(prixUnitaire)} FCFA
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-sm font-semibold text-gray-900">
                      {formatNombre(montant)} FCFA
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!chargement && !error && total !== undefined && (
          <footer className="flex items-center justify-between gap-4 border-t border-gray-200 bg-gray-50 px-5 py-4">
            <span className="text-sm font-medium text-gray-600">Total</span>
            <span className="text-xl font-bold text-gray-900">{formatNombre(total)} FCFA</span>
          </footer>
        )}
      </aside>
    </div>,
    document.body
  );
};

export default DetailFacturePanel;
