/**
 * Seed tài khoản admin (cần đã chạy migration 002: cột role).
 * Chạy: npm run seed:admin
 *
 * Email: admin@nexustalent.com
 * Mật khẩu mặc định: Admin@123456 — đổi ngay trên môi trường thật.
 */

import type { RowDataPacket } from 'mysql2/promise';
import { getPool, closePool } from '../config/database.js';

const ADMIN_EMAIL = 'admin@nexustalent.com';
/** bcrypt cost 10 for password Admin@123456 */
const ADMIN_PASSWORD_HASH =
  '$2b$10$lTDqr4WO3pB1ss9Kt0FDZu/bqnWz00I9hi6Ots42dJ1dZM4iuH0hG';

async function main(): Promise<void> {
  const pool = getPool();

  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
    [ADMIN_EMAIL]
  );

  if (rows.length > 0) {
    console.log(`Admin đã tồn tại (${ADMIN_EMAIL}), bỏ qua seed.`);
    await closePool();
    return;
  }

  await pool.execute(
    `INSERT INTO users (email, password_hash, name, phone, status, role, company_name)
     VALUES (?, ?, 'Administrator', NULL, 'active', 'admin', NULL)`,
    [ADMIN_EMAIL, ADMIN_PASSWORD_HASH]
  );

  console.log('Đã tạo admin:');
  console.log(`  Email:    ${ADMIN_EMAIL}`);
  console.log('  Mật khẩu: Admin@123456');
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
