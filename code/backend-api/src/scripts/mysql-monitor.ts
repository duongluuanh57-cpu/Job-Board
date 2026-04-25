import { getReader, closePool } from '../config/database.js';

async function analyzePerformance() {
    console.log('--- Phase 5: MySQL Performance Monitoring ---');
    const reader = getReader();

    try {
        // 1. Top 10 Slowest Queries from Performance Schema
        console.log('\n[Top 10 Slowest Queries]');
        const [slowQueries] = await reader.execute(`
            SELECT
                LEFT(digest_text, 100) as query_digest,
                count_star as exec_count,
                ROUND(avg_timer_wait / 1000000000000, 4) as avg_sec,
                ROUND(sum_timer_wait / 1000000000000, 2) as total_sec,
                sum_rows_examined as rows_examined,
                sum_rows_sent as rows_sent
            FROM performance_schema.events_statements_summary_by_digest
            WHERE digest_text NOT LIKE 'SELECT 1%'
            ORDER BY avg_timer_wait DESC
            LIMIT 10
        `);
        console.table(slowQueries);

        // 2. Index Usage Efficiency
        console.log('\n[Index Usage Analysis]');
        const [indexUsage] = await reader.execute(`
            SELECT
                object_schema as db,
                object_name as table_name,
                index_name,
                count_read,
                count_fetch,
                count_insert,
                count_update,
                count_delete
            FROM performance_schema.table_io_waits_summary_by_index_usage
            WHERE object_schema = DATABASE()
            ORDER BY count_read DESC
            LIMIT 10
        `);
        console.table(indexUsage);

        // 3. Database Size Summary
        console.log('\n[Database Size Summary]');
        const [dbSize] = await reader.execute(`
            SELECT 
                table_name,
                ROUND((data_length + index_length) / 1024 / 1024, 2) AS size_mb,
                table_rows
            FROM information_schema.tables
            WHERE table_schema = DATABASE()
            ORDER BY (data_length + index_length) DESC
        `);
        console.table(dbSize);

    } catch (error: any) {
        if (error.code === 'ER_TABLEACCESS_DENIED_ERROR') {
            console.warn('⚠️ Performance Schema access denied. Ensure the DB user has SELECT privileges on performance_schema.');
        } else {
            console.error('Performance analysis failed:', error.message);
        }
    } finally {
        await closePool();
    }
}

analyzePerformance();
