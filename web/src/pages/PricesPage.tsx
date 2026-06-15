import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { categoryLabel, formatMoney } from '../lib/status';
import type { PriceItem } from '../lib/types';

export function PricesPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<PriceItem[]>([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    api<PriceItem[]>('/prices', {}, token).then(setItems);
  }, [token]);

  const categories = [...new Set(items.map((i) => i.category))];
  const filtered = filter ? items.filter((i) => i.category === filter) : items;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Lista de precios</h1>
        <p className="text-sm text-ink/50">{items.length} prendas · igual para todos los clientes</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('')}
          className={`rounded-full px-3 py-1 text-sm font-medium ${!filter ? 'bg-brand text-white' : 'bg-white border border-black/10 text-ink/60'}`}
        >
          Todas
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${filter === cat ? 'bg-brand text-white' : 'bg-white border border-black/10 text-ink/60'}`}
          >
            {categoryLabel(cat)}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-left text-ink/50">
            <tr>
              <th className="px-5 py-3 font-medium">Prenda</th>
              <th className="px-5 py-3 font-medium">Especificación</th>
              <th className="px-5 py-3 font-medium text-right">Precio</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className="border-t border-black/[0.06]">
                <td className="px-5 py-3">
                  {item.name}
                  {item.requiresLeonPlant && (
                    <span className="ml-2 text-xs text-status-special-text">León</span>
                  )}
                </td>
                <td className="px-5 py-3 text-ink/50">{item.specification ?? '—'}</td>
                <td className="px-5 py-3 text-right font-medium">{formatMoney(item.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
