import { getPool, closePool } from '../src/config/database.js';
async function main() {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT filters FROM search_history WHERE filters IS NOT NULL LIMIT 5');
    console.log(JSON.stringify(rows, null, 2));
    await closePool();
}
main();
