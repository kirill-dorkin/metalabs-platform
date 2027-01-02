import Finish from "./Finish";
import OrderForm from "./OrderForm";
import { readOrders } from "./store";

export default async function Home() {
  const orders = await readOrders();
  return (
    <>
      <h1>Ремонт телефонов</h1>
      <OrderForm />
      <ul>
        {orders.map((order) => (
          <li key={order.id}>
            <b>{order.model}</b>
            <p>{order.problem}</p>
            {order.ready ? "можно забирать" : <Finish id={order.id} />}
          </li>
        ))}
      </ul>
    </>
  );
}
