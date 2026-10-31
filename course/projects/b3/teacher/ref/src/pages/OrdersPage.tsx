// ═══ ДО 2
// Доска заказов появится на этапе 2
export default function OrdersPage() {
  return <h1 className="page-title">Заказы</h1>;
}
// ═══ /ДО 2
// ═══ ЭТАП 2 · ДОСКА ЗАКАЗОВ
// Доска: три колонки по статусам. Данные — из useOrders (опрос каждые 5 секунд).
import { STATUS_TITLES, type OrderStatus } from "../api";
import OrderCard from "../components/OrderCard";
import { useOrders } from "../hooks";

const COLUMNS: OrderStatus[] = ["new", "cooking", "ready"];

export default function OrdersPage() {
  const orders = useOrders();

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Заказы</h1>
        <span className="chip chip--live">обновляется каждые 5 с</span>
      </div>
      {orders.isPending && <p className="status">Загружаем заказы…</p>}
      {orders.isError && <p className="error">Не удалось загрузить заказы: {orders.error.message}</p>}
      {orders.data && (
        <div className="board">
          {COLUMNS.map((status) => {
            // старые сверху: кто раньше заказал, тот раньше получит
            const list = orders.data
              .filter((o) => o.status === status)
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            return (
              <section className="column" key={status}>
                <h2 className="column__head">
                  {STATUS_TITLES[status]} <span className="column__count">{list.length}</span>
                </h2>
                {list.length === 0 ? (
                  <p className="empty">Пусто</p>
                ) : (
                  <ul className="column__list">
                    {list.map((o) => (
                      <OrderCard key={o.id} order={o} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
// ═══ /2
