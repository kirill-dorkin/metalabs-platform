// Статистика за сегодня — только для администратора
import { STATUS_TITLES, type OrderStatus } from "../api";
import { money } from "../format";
import { useStats } from "../hooks";

export default function StatsPage() {
  const stats = useStats();

  if (stats.isPending) return <p className="status">Считаем…</p>;
  if (stats.isError) return <p className="error">{stats.error.message}</p>;

  const s = stats.data;
  const max = Math.max(1, ...s.top.map((t) => t.qty));

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Сегодня</h1>
        <div className="tabs">
          {(Object.keys(s.byStatus) as OrderStatus[]).map((k) => (
            <span key={k} className="chip">
              {STATUS_TITLES[k]}: {s.byStatus[k]}
            </span>
          ))}
        </div>
      </div>
      <div className="kpis">
        <div className="kpi">
          <div className="kpi__value">{s.orders}</div>
          <div className="kpi__label">заказов</div>
        </div>
        <div className="kpi">
          <div className="kpi__value">{money(s.revenue)}</div>
          <div className="kpi__label">выручка</div>
        </div>
        <div className="kpi">
          <div className="kpi__value">{money(s.avgCheck)}</div>
          <div className="kpi__label">средний чек</div>
        </div>
      </div>
      <section className="panel">
        <h2>Топ-5 позиций</h2>
        {s.top.length === 0 ? (
          <p className="empty">Сегодня ещё ничего не продали</p>
        ) : (
          <ul className="bars">
            {s.top.map((t) => (
              <li className="bar" key={t.title}>
                <span>{t.title}</span>
                <span className="bar__track">
                  <span className="bar__fill" style={{ display: "block", width: `${(t.qty / max) * 100}%` }} />
                </span>
                <span className="bar__value">{t.qty}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
