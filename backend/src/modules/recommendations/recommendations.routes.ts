import { Router } from "express";
import { z } from "zod";
import { optionalAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { query } from "../../db/pool";
import { asyncHandler } from "../../utils/httpError";

const router = Router();

const schema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
  productId: z.string().uuid().optional(), // có: gợi ý "sản phẩm tương tự"
});

const SELECT_COLS = `p.id, p.name, p.price::float AS price, p.image_url, p.category_id, c.name AS category_name,
  p.stock, (SELECT ROUND(AVG(r.rating)::numeric, 1)::float FROM reviews r WHERE r.product_id = p.id) AS avg_rating`;

/*
 * Gợi ý sản phẩm theo luật đơn giản, dựa trên ba yếu tố của đề tài:
 *
 *   Đã đăng nhập và có lịch sử xem:
 *     Bước 1 (lịch sử xem): tìm danh mục mà người dùng xem nhiều nhất trong 10 sản phẩm xem gần nhất.
 *     Bước 2 (danh mục + mức độ phổ biến): hiện trước các sản phẩm thuộc danh mục đó, sau đó đến các
 *             sản phẩm còn lại; trong mỗi nhóm xếp theo số lượng đã bán (bán chạy) từ cao xuống thấp.
 *             Bỏ qua các sản phẩm người dùng vừa xem.
 *   Chưa đăng nhập hoặc chưa có lịch sử xem: hiện các sản phẩm bán chạy nhất.
 *   Ở trang chi tiết sản phẩm (?productId=): hiện sản phẩm cùng danh mục, bán chạy nhất.
 *
 * "Đã bán" là số lượng của các đơn hàng đã giao (cột sold_count).
 */
router.get(
  "/",
  optionalAuth,
  validate(schema, "query"),
  asyncHandler(async (req, res) => {
    const { limit, productId } = req.query as unknown as z.infer<typeof schema>;

    // Sản phẩm tương tự: cùng danh mục, bán chạy nhất
    if (productId) {
      const items = await query(
        `SELECT ${SELECT_COLS}
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.is_active AND p.stock > 0 AND p.id <> $1
           AND p.category_id = (SELECT category_id FROM products WHERE id = $1)
         ORDER BY p.sold_count DESC, p.created_at DESC
         LIMIT $2`,
        [productId, limit]
      );
      return res.json({ type: "similar", items });
    }

    if (req.user) {
      // Bước 1: danh mục xem nhiều nhất trong 10 lượt xem gần nhất
      const fav = await query<{ category_id: number }>(
        `SELECT p.category_id
         FROM (SELECT product_id, viewed_at FROM product_views
               WHERE user_id = $1 ORDER BY viewed_at DESC LIMIT 10) v
         JOIN products p ON p.id = v.product_id
         GROUP BY p.category_id
         ORDER BY COUNT(*) DESC, MAX(v.viewed_at) DESC
         LIMIT 1`,
        [req.user.id]
      );

      if (fav.length) {
        // Bước 2: danh mục ưa thích đứng trước, sau đó xếp theo bán chạy
        const items = await query(
          `SELECT ${SELECT_COLS}
           FROM products p JOIN categories c ON c.id = p.category_id
           WHERE p.is_active AND p.stock > 0
             AND p.id NOT IN (SELECT product_id FROM product_views
                              WHERE user_id = $1 ORDER BY viewed_at DESC LIMIT 10)
           ORDER BY (p.category_id = $2) DESC, p.sold_count DESC, p.created_at DESC
           LIMIT $3`,
          [req.user.id, fav[0].category_id, limit]
        );
        return res.json({ type: "personalized", items });
      }
    }

    // Chưa đăng nhập hoặc chưa có lịch sử xem: sản phẩm bán chạy nhất
    const items = await query(
      `SELECT ${SELECT_COLS}
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.is_active AND p.stock > 0
       ORDER BY p.sold_count DESC, p.created_at DESC
       LIMIT $1`,
      [limit]
    );
    res.json({ type: "popular", items });
  })
);

export default router;
