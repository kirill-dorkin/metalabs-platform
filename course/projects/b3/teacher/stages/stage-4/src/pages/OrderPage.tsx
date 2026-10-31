// Страница одного заказа: /orders/:id
import { Link, useParams } from "react-router-dom";
import { NEXT_STATUS, STATUS_ONE } from "../api";
import { clock, money, timeAgo } from "../format";
import { useOrder, useSetStatus } from "../hooks";

export default function OrderPage() {
  const id = Number(useParams().id); // из адреса приходит строка
  const order = useOrder(id);
  const setStatus = useSetStatus();

  if (order.isPending) return <p className="status">Загружаем заказ…</p>;
  if (order.isError)
    return (
      <>
        <Link className="back-link" to="/">← Все заказы</Link>
        <p className="error">{order.error.message}</p>
      </>
    );

  const o = order.data;
  const next = NEXT_STATUS[o.status];
  const canCancel = o.status === "new" || o.status === "cooking";

  function cancel() {
    if (confirm(`Отменить заказ №${o.number}?`)) setStatus.mutate({ id: o.id, status: "canceled" });
  }

  return (
    <>
      <Link className="back-link" to="/">← Все заказы</Link>
      <div className="page-head">
        <h1 className="page-title">Заказ №{o.number}</h1>
        <span className="chip">{STATUS_ONE[o.status]}</span>
      </div>
      <div className="detail">
        <section className="panel">
          <h2>Состав</h2>
          <table className="lines">
            <tbody>
              {o.items.map((i) => (
                <tr key={i.productId}>
                  <td>{i.title}</td>
                  <td>{i.qty} × {money(i.price)}</td>
                  <td>{money(i.qty * i.price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Итого</td>
                <td>{money(o.total)}</td>
              </tr>
            </tfoot>
          </table>
          <div className="actions">
            {next && (
              <button className="button" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: o.id, status: next.to })}>
                {next.action}
              </button>
            )}
            {canCancel && (
              <button className="button button--danger" disabled={setStatus.isPending} onClick={cancel}>
                Отменить заказ
              </button>
            )}
          </div>
          {setStatus.isError && <p className="error">{setStatus.error.message}</p>}
        </section>
        <section className="panel">
          <h2>Гость</h2>
          <dl className="facts">
            <dt>Имя</dt>
            <dd>{o.customer.name}</dd>
            <dt>Телефон</dt>
            <dd><a href={`tel:${o.customer.phone.replace(/[^+\d]/g, "")}`}>{o.customer.phone}</a></dd>
            <dt>Получение</dt>
            <dd>{o.delivery === "delivery" ? `доставка: ${o.address}` : "заберёт сам"}</dd>
            <dt>Заказан</dt>
            <dd>{clock(o.createdAt)} · {timeAgo(o.createdAt)}</dd>
            {o.comment && (
              <>
                <dt>Комментарий</dt>
                <dd>{o.comment}</dd>
              </>
            )}
          </dl>
        </section>
      </div>
    </>
  );
}
