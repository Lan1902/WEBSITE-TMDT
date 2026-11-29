import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, dateTime, errMsg, money, Order, STATUS } from "../api";
import { Msg, State, Thumb, useLoad } from "../components";
import { useStore } from "../store";

const FLOW = ["pending", "confirmed", "shipping", "delivered"];
const NEXT: Record<string, string[]> = { pending: ["confirmed", "cancelled"], confirmed: ["shipping", "cancelled"], shipping: ["delivered"], delivered: [], cancelled: [] };

// Thanh tiến trình: Chờ xác nhận, Đã xác nhận, Đang giao, Đã giao
function Stepper({ status }: { status: string }) {
  const idx = FLOW.indexOf(status);
  return (
    <div style={{ display: "flex", alignItems: "flex-start", margin: "16px 0 6px" }}>
      {FLOW.map((s, i) => {
        const reached = i <= idx;
        return (
          <div key={s} style={{ flex: 1, textAlign: "center", position: "relative" }}>
            {i > 0 && <div style={{ position: "absolute", top: 13, left: "-50%", width: "100%", height: 3, background: reached ? "#2563eb" : "#e5e7eb" }} />}
            <div style={{ position: "relative", width: 28, height: 28, margin: "0 auto", borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 700, background: reached ? "#2563eb" : "#e5e7eb", color: reached ? "#fff" : "#6b7280", outline: i === idx ? "3px solid #bfdbfe" : "none" }}>
              {reached ? "✓" : i + 1}
            </div>
            <div style={{ fontSize: 13, marginTop: 6, fontWeight: i === idx ? 700 : 400 }}>{STATUS[s]}</div>
          </div>
        );
      })}
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useStore();
  const [error, setError] = useState("");
  const o = useLoad(() => api<Order>(`/orders/${id}`), [id]);
  const isAdmin = user?.role === "admin";

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setError("");
      o.reload();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (!o.data) return <State loading={o.loading} error={o.error} />;
  const x = o.data;
  const cancelled = x.status === "cancelled";

  return (
    <>
      <button className="link" style={{ padding: 0 }} onClick={() => nav(-1)}>← Quay lại</button>
      <h2>Đơn hàng #{x.id.slice(0, 8)}</h2>
      <p className="muted">Đặt lúc {dateTime(x.created_at)} · {x.item_count} mặt hàng</p>
      <Msg error={error} />

      <div className="box">
        <div className="row between">
          <b>Tình trạng đơn hàng</b>
          <span className={`tag ${x.status}`}>{STATUS[x.status]}</span>
        </div>
        {cancelled ? <p className="muted">Đơn hàng đã được hủy, số lượng sản phẩm đã được hoàn lại kho.</p> : <Stepper status={x.status} />}
        {isAdmin && !!NEXT[x.status]?.length && (
          <div className="row" style={{ marginTop: 10 }}>
            <span className="muted">Cập nhật trạng thái:</span>
            <select value="" onChange={(e) => e.target.value && run(() => api(`/admin/orders/${x.id}/status`, { method: "PATCH", body: { status: e.target.value } }))}>
              <option value="">Chọn...</option>
              {NEXT[x.status].map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
            </select>
          </div>
        )}
        {!isAdmin && x.status === "pending" && (
          <button style={{ marginTop: 10 }} onClick={() => confirm("Hủy đơn hàng này?") && run(() => api(`/orders/${x.id}/cancel`, { method: "POST" }))}>Hủy đơn</button>
        )}
      </div>

      <div className="box">
        <b>Sản phẩm trong đơn</b>
        {x.items?.map((i) => (
          <div key={i.product_id} className="line">
            <Link to={`/products/${i.product_id}`}><Thumb src={i.image_url ?? undefined} name={i.name} /></Link>
            <div className="grow">
              <Link to={`/products/${i.product_id}`}><b>{i.name}</b></Link>
              <div className="muted">{money(i.unit_price)} × {i.quantity}</div>
            </div>
            <b>{money(i.line_total)}</b>
          </div>
        ))}
        <p className="total">Tổng cộng: <b className="price big">{money(x.total_amount)}</b></p>
      </div>

      <div className="box">
        <b>Thông tin giao hàng</b>
        <p style={{ margin: "6px 0 0" }}>{x.shipping_name} · {x.shipping_phone}</p>
        <p style={{ margin: "2px 0 0" }}>{x.shipping_address}</p>
        {x.note && <p className="muted" style={{ margin: "6px 0 0" }}>Ghi chú: {x.note}</p>}
        {isAdmin && <p className="muted" style={{ margin: "8px 0 0" }}>Khách hàng: {x.user_name} ({x.user_email})</p>}
      </div>
    </>
  );
}
