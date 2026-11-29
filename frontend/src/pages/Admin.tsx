import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, Category, dateTime, errMsg, money, Order, Page, Product, STATUS, User } from "../api";
import { Msg, Pagination, State, useLoad } from "../components";

export default function Admin() {
  const [tab, setTab] = useState<"products" | "orders" | "users">("products");
  return (
    <>
      <h2>Quản trị</h2>
      <div className="tabs">
        {(["products", "orders", "users"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {{ products: "Sản phẩm", orders: "Đơn hàng", users: "Người dùng" }[t]}
          </button>
        ))}
      </div>
      {tab === "products" && <ProductsTab />}
      {tab === "orders" && <OrdersTab />}
      {tab === "users" && <UsersTab />}
    </>
  );
}

function ProductsTab() {
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Product | "new" | null>(null);
  const [msg, setMsg] = useState({ error: "", ok: "" });
  // Tìm kiếm và bộ lọc
  const [q, setQ] = useState("");
  const [dq, setDq] = useState(""); // từ khóa đã chờ gõ xong
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  useEffect(() => {
    const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const qs = new URLSearchParams({ status, sort, limit: "10", page: String(page) });
  if (dq) qs.set("q", dq);
  if (cat) qs.set("categoryId", cat);

  const cats = useLoad(() => api<Category[]>("/categories"), []);
  const list = useLoad(() => api<Page<Product>>(`/products?${qs.toString()}`), [qs.toString()]);
  const filtered = !!(dq || cat || status !== "all" || sort !== "newest");
  const resetFilters = () => { setQ(""); setDq(""); setCat(""); setStatus("all"); setSort("newest"); setPage(1); };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      categoryId: Number(f.get("categoryId")),
      name: f.get("name"),
      price: Number(f.get("price")),
      stock: Number(f.get("stock")),
    };
    if (f.get("description")) body.description = f.get("description");
    if (f.get("imageUrl")) body.imageUrl = f.get("imageUrl");
    try {
      if (edit === "new") await api("/products", { method: "POST", body });
      else await api(`/products/${(edit as Product).id}`, { method: "PUT", body });
      setEdit(null);
      setMsg({ error: "", ok: "Đã lưu sản phẩm" });
      list.reload();
    } catch (er) {
      setMsg({ error: errMsg(er), ok: "" });
    }
  };

  const toggle = async (p: Product) => {
    try {
      await api(`/products/${p.id}`, { method: "PUT", body: { isActive: !p.is_active } });
      list.reload();
    } catch (er) {
      setMsg({ error: errMsg(er), ok: "" });
    }
  };

  // Xóa hẳn: chỉ được với sản phẩm chưa có trong đơn hàng nào (API kiểm tra)
  const del = async (p: Product) => {
    if (!confirm(`Xóa vĩnh viễn sản phẩm “${p.name}”?\nThao tác này không hoàn tác được. Sản phẩm đã có trong đơn hàng sẽ không xóa được, hãy dùng Ẩn.`)) return;
    try {
      await api(`/products/${p.id}`, { method: "DELETE" });
      setMsg({ error: "", ok: "Đã xóa sản phẩm" });
      if (list.data && list.data.items.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (er) {
      setMsg({ error: errMsg(er), ok: "" });
    }
  };

  const cur = edit && edit !== "new" ? edit : undefined;
  return (
    <>
      <button className="primary" onClick={() => setEdit("new")}>+ Thêm sản phẩm</button>
      <Msg error={msg.error} ok={msg.ok} />
      {edit && (
        <form className="box form" onSubmit={save} key={cur?.id ?? "new"}>
          <input name="name" placeholder="Tên sản phẩm" defaultValue={cur?.name} required minLength={2} />
          <select name="categoryId" defaultValue={cur?.category_id} required>
            {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input name="price" type="number" min="0" placeholder="Giá (₫)" defaultValue={cur?.price} required />
          <input name="stock" type="number" min="0" placeholder="Tồn kho" defaultValue={cur?.stock} required />
          <input name="imageUrl" type="url" placeholder="URL ảnh (https://...)" defaultValue={cur?.image_url} />
          <textarea name="description" placeholder="Mô tả" rows={3} defaultValue={cur?.description} />
          <div className="row"><button className="primary">Lưu</button><button type="button" onClick={() => setEdit(null)}>Hủy</button></div>
        </form>
      )}

      <div className="filters" style={{ marginTop: 14 }}>
        <input placeholder="Tìm theo tên sản phẩm..." value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 240 }} />
        <select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}>
          <option value="">Tất cả danh mục</option>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang bán</option>
          <option value="hidden">Đã ẩn</option>
        </select>
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá tăng dần</option>
          <option value="price_desc">Giá giảm dần</option>
          <option value="bestseller">Bán chạy</option>
        </select>
        {filtered && <button onClick={resetFilters}>Xóa bộ lọc</button>}
      </div>
      {list.data && <p className="muted" style={{ margin: "4px 0" }}>{list.data.total} sản phẩm{filtered ? " phù hợp" : ""}</p>}

      <State loading={list.loading} error={list.error} />
      {list.data && !list.data.items.length && <p className="muted">Không có sản phẩm phù hợp.</p>}
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>Tên</th><th>Danh mục</th><th>Giá</th><th>Kho</th><th>Đã bán</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {list.data?.items.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.category_name}</td><td>{money(p.price)}</td><td>{p.stock}</td>
                <td>{p.sold_count}</td>
                <td>{p.is_active ? "Đang bán" : "Đã ẩn"}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button className="link" onClick={() => { setEdit(p); window.scrollTo(0, 0); }}>Sửa</button>
                  <button className="link" onClick={() => toggle(p)}>{p.is_active ? "Ẩn" : "Hiện"}</button>
                  <button className="link" style={{ color: "#dc2626", marginLeft: 14 }} onClick={() => del(p)}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />}
    </>
  );
}

const thumbStyle = { width: 40, height: 40, objectFit: "cover" as const, borderRadius: 6, border: "1px solid #e5e7eb" };

const NEXT: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["shipping", "cancelled"], shipping: ["delivered"], delivered: [], cancelled: [] };

function OrdersTab() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const list = useLoad(() => api<Page<Order>>(`/admin/orders?page=${page}&limit=10${status ? `&status=${status}` : ""}`), [page, status]);

  const change = async (id: string, next: string) => {
    try {
      await api(`/admin/orders/${id}/status`, { method: "PATCH", body: { status: next } });
      setError("");
    } catch (e) {
      setError(errMsg(e));
    }
    list.reload();
  };

  return (
    <>
      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">Tất cả trạng thái</option>
        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <Msg error={error} />
      <State loading={list.loading} error={list.error} />
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>Mã</th><th>Khách hàng</th><th>Sản phẩm đặt</th><th>Giao đến</th><th>Tổng</th><th>Ngày</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {list.data?.items.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/orders/${o.id}`} style={{ color: "#2563eb", fontWeight: 600 }}>#{o.id.slice(0, 8)}</Link></td>
                <td>{o.user_name}<br /><small className="muted">{o.user_email}</small></td>
                <td>
                  <div className="row" style={{ gap: 6 }}>
                    {(o.preview ?? []).map((p) => (
                      <Link key={p.product_id} to={`/products/${p.product_id}`} title={`${p.name}${p.quantity ? ` × ${p.quantity}` : ""}`}>
                        {p.image_url
                          ? <img src={p.image_url} alt={p.name} style={thumbStyle} loading="lazy" />
                          : <span style={{ ...thumbStyle, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#e0e7ff", color: "#2563eb", fontWeight: 700 }}>{p.name.charAt(0).toUpperCase()}</span>}
                      </Link>
                    ))}
                    {o.item_count > (o.preview?.length ?? 0) && <small className="muted">+{o.item_count - (o.preview?.length ?? 0)}</small>}
                  </div>
                  <small className="muted">{o.item_count} mặt hàng</small>
                </td>
                <td>{o.shipping_name} · {o.shipping_phone}<br /><small className="muted">{o.shipping_address}</small></td>
                <td>{money(o.total_amount)}</td>
                <td>{dateTime(o.created_at)}</td>
                <td>
                  <span className={`tag ${o.status}`}>{STATUS[o.status]}</span>
                  {!!NEXT[o.status].length && (
                    <select value="" onChange={(e) => e.target.value && change(o.id, e.target.value)}>
                      <option value="">Chuyển...</option>
                      {NEXT[o.status].map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />}
    </>
  );
}

function UsersTab() {
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const list = useLoad(() => api<Page<User>>(`/admin/users?page=${page}&limit=10`), [page]);

  const toggle = async (u: User) => {
    try {
      await api(`/admin/users/${u.id}/status`, { method: "PATCH", body: { isActive: !u.is_active } });
      setError("");
    } catch (e) {
      setError(errMsg(e));
    }
    list.reload();
  };

  return (
    <>
      <Msg error={error} />
      <State loading={list.loading} error={list.error} />
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Ngày tạo</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {list.data?.items.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name}</td><td>{u.email}</td><td>{u.role === "admin" ? "Quản trị" : "Khách hàng"}</td>
                <td>{u.created_at && dateTime(u.created_at)}</td>
                <td>
                  {u.is_active ? "Hoạt động" : "Đã khóa"}{" "}
                  {u.role === "customer" && <button className="link" onClick={() => toggle(u)}>{u.is_active ? "Khóa" : "Mở khóa"}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />}
    </>
  );
}
