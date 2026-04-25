/**
 * EXPLAIN Query Script - Phase 1, Task 1.2
 *
 * Interactive script to run EXPLAIN on a SQL query.
 * Usage:
 *   npm run analyze:explain
 *
 * Or programmatically:
 *   import { queryAnalyzer } from '../utils/query-analyzer.js';
 *   await queryAnalyzer.analyzeQuery('My Query', 'SELECT * FROM jobs WHERE status = ?', ['published']);
 */

import { queryAnalyzer } from '../utils/query-analyzer.js';
import { closePool } from '../config/database.js';
import { logger } from '../utils/logger.js';

async function main(): Promise<void> {
  // Example queries to analyze (replace with your own)
  const queries = [
    {
      label: 'Published Jobs List',
      sql: `
        SELECT j.*, c.name as company_name, c.logo_url as company_logo
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        WHERE j.status = ? AND j.deleted_at IS NULL
        ORDER BY j.published_at DESC
        LIMIT 20
      `,
      params: ['published'],
    },
    {
      label: 'User Search History',
      sql: `
        SELECT id, search_query, search_type, results_count, created_at
        FROM search_history
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 20
      `,
      params: [1],
    },
    {
      label: 'Full-text Search',
      sql: `
        SELECT j.id, j.title, j.location,
               MATCH(j.title, j.description, j.location) AGAINST(? IN NATURAL LANGUAGE MODE) as relevance_score
        FROM jobs j
        WHERE j.status = 'published'
          AND j.deleted_at IS NULL
          AND MATCH(j.title, j.description, j.location) AGAINST(? IN NATURAL LANGUAGE MODE)
        ORDER BY relevance_score DESC
        LIMIT 20
      `,
      params: ['nodejs developer', 'nodejs developer'],
    },
  ];

  logger.info('Running EXPLAIN analysis on sample queries...\n');

  for (const { label, sql, params } of queries) {
    logger.info(`\n${'='.repeat(60)}`);
    logger.info(`Query: ${label}`);
    logger.info(`${'='.repeat(60)}`);

    const analysis = await queryAnalyzer.analyzeQuery(label, sql, params);

    if (analysis.warnings.length > 0) {
      logger.warn(`Warnings (${analysis.warnings.length}):`, { warnings: analysis.warnings });
    }

    if (analysis.suggestions.length > 0) {
      logger.info(`Suggestions (${analysis.suggestions.length}):`, { suggestions: analysis.suggestions });
    }

    logger.info(`Score: ${analysis.score.toUpperCase()}`);
  }

  logger.info('\n✓ EXPLAIN analysis complete.');
  await closePool();
}

main().catch((error) => {
  logger.error('EXPLAIN script failed', error);
  process.exit(1);
});
