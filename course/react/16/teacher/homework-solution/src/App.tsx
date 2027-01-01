// React #16 · Домашнее задание · Добавление и удаление: решение
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createProduct, deleteProduct, getProducts, getStats, updatePrice, type Product } from "./server";

export default function App() {
  const queryClient = useQueryClient();
  const products = useQuery({ queryKey: ["products"], queryFn: getProducts });
  const stats = useQuery({ queryKey: ["stats"], queryFn: getStats });
  const [title, setTitle] = useState("");
  const [priceText, setPriceText] = useState("");
  const [removed, setRemoved] = useState<Product | null>(null);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["stats"] });
  };

  const create = useMutation({ mutationFn: createProduct, onSuccess: invalidateAll });

  const price = useMutation({
    mutationFn: updatePrice,
    onSuccess: (updated) => {
      queryClient.setQueryData<Product[]>(["products"], (old) => old?.map((p) => (p.id === updated.id ? updated : p)));
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const remove = useMutation({
    mutationFn: deleteProduct,
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: ["products"] });
      const prev = queryClient.getQueryData<Product[]>(["products"]);
      queryClient.setQueryData<Product[]>(["products"], (old) => old?.filter((p) => p.id !== id));
      return { prev };
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(["products"], context?.prev);
      console.log("Откат: " + error.message);
    },
    onSettled: invalidateAll,
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(
      { title, price: Number(priceText) },
      {
        onSuccess: () => {
          setTitle("");
          setPriceText("");
        },
      }
    );
  }

  function restore(product: Product) {
    create.mutate({ title: product.title, price: product.price }, { onSuccess: () => setRemoved(null) });
  }

  return (
    <main>
      <h1>Админка <SavingBadge /></h1>
      {removed && (
        <p className="row">
          Удалён товар: {removed.title}
          <button disabled={create.isPending} onClick={() => restore(removed)}>Вернуть</button>
        </p>
      )}
      {stats.data && <p>Товаров: {stats.data.count}, на сумму {stats.data.total} сом</p>}
      <form className="row" onSubmit={submit}>
        <input placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input placeholder="Цена" type="number" value={priceText} onChange={(e) => setPriceText(e.target.value)} />
        <button disabled={create.isPending}>Добавить</button>
      </form>
      {create.isError && <p className="error">{create.error.message}</p>}
      {remove.isError && <p className="error">{remove.error.message}</p>}
      {products.isPending && <p>Загрузка…</p>}
      <ul>
        {products.data?.map((p) => {
          const saving = price.isPending && price.variables.id === p.id;
          return (
            <li key={p.id} className={saving ? "saving" : ""}>
              <span>{p.title}: {p.price} сом</span>
              <div className="row">
                <button disabled={saving} onClick={() => price.mutate({ id: p.id, price: Math.round(p.price * 0.9) })}>−10%</button>
                <button disabled={saving} onClick={() => remove.mutate(p.id, { onSuccess: () => setRemoved(p) })}>✕</button>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

// ── БОНУС · ЗНАЧОК «СОХРАНЯЕМ» ──
function SavingBadge() {
  const count = useIsMutating();
  return count > 0 ? <span className="badge">сохраняем: {count}</span> : null;
}
