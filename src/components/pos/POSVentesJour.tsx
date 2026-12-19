import React, { useEffect } from 'react';
import { X, RefreshCw, Receipt, AlertCircle, Printer } from 'lucide-react';
import { usePosFactures } from '../../hooks/usePosFactures';
import type { PosStatistiquesJour } from '../../services/posService';

interface POSVentesJourProps {
  isOpen: boolean;
  onClose: () => void;
}

const fmt = (value: number) =>
  (value ?? 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 });

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Ticket Z (clôture de caisse) — imprimante thermique 80 mm, via iframe masquée. */
function imprimerTicketZ(stats: PosStatistiquesJour, devise: string) {
  const d = esc(devise);
  const now = new Date();
  const row = (label: string, value: string, bold = false) =>
    `<div class="row${bold ? ' b' : ''}"><span>${label}</span><span>${value}</span></div>`;
  const money = (n: number) => `${esc(fmt(n))} ${d}`;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ticket Z</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 4mm; width: 80mm; font-family: 'Courier New', Courier, monospace; font-size: 12px; color: #000; }
  .c { text-align: center; }
  .title { font-size: 16px; font-weight: bold; letter-spacing: 2px; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; gap: 8px; padding: 1px 0; }
  .b { font-weight: bold; font-size: 14px; }
  .small { font-size: 10px; }
</style></head><body>
  <div class="c title">TICKET Z</div>
  <div class="c">Clôture de caisse</div>
  <div class="sep"></div>
  ${row('Date', esc(new Date(stats.dateStatistique || now).toLocaleDateString('fr-FR')))}
  ${row('Édité à', esc(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })))}
  <div class="sep"></div>
  ${row('Nb. de ventes', String(stats.nombreVentes ?? 0))}
  ${row('Panier moyen', money(stats.panierMoyen ?? 0))}
  <div class="sep"></div>
  ${row('Sous-total HT', money(stats.sousTotal ?? 0))}
  ${row('TVA', money(stats.totalTVA ?? 0))}
  ${row('Remises', '- ' + money(stats.totalRemises ?? 0))}
  <div class="sep"></div>
  ${row('TOTAL CA', money(stats.chiffreAffaires ?? 0), true)}
  <div class="sep"></div>
  <div class="c small">Fin du ticket Z</div>
  <br/>
</body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc || !iframe.contentWindow) { iframe.remove(); return; }
  doc.open(); doc.write(html); doc.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  }, 300);
}

const POSVentesJour: React.FC<POSVentesJourProps> = ({ isOpen, onClose }) => {
  const { statistiquesJour: stats, loading, error, fetchStatistiquesJour } = usePosFactures();

  useEffect(() => {
    if (isOpen) fetchStatistiquesJour();
  }, [isOpen, fetchStatistiquesJour]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const devise = stats?.monnaie || 'F';
  const dateLabel = new Date(stats?.dateStatistique || Date.now()).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const lignes = [
    { label: 'Sous-total HT', value: stats?.sousTotal ?? 0 },
    { label: 'TVA', value: stats?.totalTVA ?? 0 },
    { label: 'Remises accordées', value: -(stats?.totalRemises ?? 0), muted: true },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-black/40"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <aside className="w-full max-w-md h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* En-tête */}
        <header className="flex items-start justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-base font-bold text-gray-900">Ventes du jour</h3>
            <p className="text-xs text-gray-400 mt-0.5 capitalize">{dateLabel}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => stats && imprimerTicketZ(stats, devise)}
              disabled={!stats || loading}
              title="Imprimer le ticket Z (80 mm)"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-40"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={fetchStatistiquesJour}
              disabled={loading}
              title="Actualiser"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              title="Fermer"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-100 text-sm text-red-600">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !stats ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 rounded-xl bg-gray-100" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 rounded-xl bg-gray-100" />
                <div className="h-20 rounded-xl bg-gray-100" />
              </div>
            </div>
          ) : (
            <>
              {/* Chiffre d'affaires */}
              <section className="rounded-xl bg-gray-900 text-white px-5 py-5">
                <p className="text-xs uppercase tracking-wider text-gray-400">Chiffre d'affaires</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {fmt(stats?.chiffreAffaires ?? 0)}
                  <span className="ml-2 text-base font-medium text-gray-400">{devise}</span>
                </p>
              </section>

              {/* Indicateurs */}
              <section className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-200 px-4 py-4">
                  <p className="text-xs text-gray-400">Ventes</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">
                    {stats?.nombreVentes ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 px-4 py-4">
                  <p className="text-xs text-gray-400">Panier moyen</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">
                    {fmt(stats?.panierMoyen ?? 0)}
                    <span className="ml-1 text-xs font-medium text-gray-400">{devise}</span>
                  </p>
                </div>
              </section>

              {/* Détail */}
              <section>
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Détail</h4>
                <dl className="divide-y divide-gray-100 border-y border-gray-100">
                  {lignes.map(l => (
                    <div key={l.label} className="flex items-center justify-between py-3 text-sm">
                      <dt className="text-gray-600">{l.label}</dt>
                      <dd className={`tabular-nums font-medium ${l.muted ? 'text-gray-400' : 'text-gray-900'}`}>
                        {l.value < 0 ? '− ' : ''}{fmt(Math.abs(l.value))} {devise}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-3 text-sm">
                    <dt className="font-semibold text-gray-900">Total encaissé</dt>
                    <dd className="tabular-nums font-bold text-gray-900">
                      {fmt(stats?.chiffreAffaires ?? 0)} {devise}
                    </dd>
                  </div>
                </dl>
              </section>

              {(stats?.nombreVentes ?? 0) === 0 && !error && (
                <div className="flex flex-col items-center gap-2 py-6 text-gray-400">
                  <Receipt className="w-8 h-8" />
                  <p className="text-sm">Aucune vente enregistrée aujourd'hui</p>
                </div>
              )}

              {stats?.messages?.length ? (
                <ul className="space-y-1 text-xs text-gray-400">
                  {stats.messages.map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              ) : null}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};

export default POSVentesJour;
