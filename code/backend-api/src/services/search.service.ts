/**
 * Search Service
 * Business logic for search operations
 */

import {
  searchRepository,
  SearchFilters,
  SearchResult,
  SearchHistoryEntry,
  PopularSearch,
} from '../repositories/search.repository.js';
import { cacheService, CacheKeys } from './cache.service.js';
import { logger } from '../utils/logger.js';

export interface SearchOptions {
  query: string;
  filters?: SearchFilters;
  page?: number;
  limit?: number;
  userId?: number;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  search_id?: number;
}

export class SearchService {
  /**
   * Perform full-text search with caching
   */
  async search(options: SearchOptions): Promise<SearchResponse> {
    const {
      query,
      filters = {},
      page = 1,
      limit = 20,
      userId,
      sessionId,
      ipAddress,
      userAgent,
    } = options;

    const offset = (page - 1) * limit;

    // Try cache first (only for simple queries without user context)
    const cacheKey = CacheKeys.searchResults(query, filters as Record<string, unknown>, page, limit);
    const cached = await cacheService.get<SearchResponse>(cacheKey);
    
    if (cached) {
      logger.info('Search cache hit', { query, page });
      return cached;
    }

    // Perform search
    const [results, total] = await Promise.all([
      searchRepository.searchJobs(query, filters, limit, offset),
      searchRepository.countSearchResults(query, filters),
    ]);

    const totalPages = Math.ceil(total / limit);

    const response: SearchResponse = {
      results,
      total,
      page,
      limit,
      total_pages: totalPages,
    };

    // Cache results (5 minutes)
    await cacheService.set(cacheKey, response, 300);

    // Record search history (async, don't wait)
    this.recordSearchAsync({
      user_id: userId || null,
      search_query: query,
      search_type: Object.keys(filters).length > 0 ? 'advanced' : 'keyword',
      filters,
      results_count: total,
      clicked_job_id: null,
      session_id: sessionId || null,
      ip_address: ipAddress || null,
      user_agent: userAgent || null,
    }).catch(err => {
      logger.error('Failed to record search history', err);
    });

    return response;
  }

  /**
   * Get search suggestions (autocomplete)
   */
  async getSuggestions(query: string, limit: number = 10): Promise<string[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    // Try cache first
    const cacheKey = CacheKeys.searchSuggestions(query);
    const cached = await cacheService.get<string[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const suggestions = await searchRepository.getSearchSuggestions(query, limit);

    // Cache for 1 hour
    await cacheService.set(cacheKey, suggestions, 3600);

    return suggestions;
  }

  /**
   * Get popular searches
   */
  async getPopularSearches(limit: number = 10): Promise<PopularSearch[]> {
    const cacheKey = 'search:popular';
    const cached = await cacheService.get<PopularSearch[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const popular = await searchRepository.getPopularSearches(limit);

    // Cache for 1 hour
    await cacheService.set(cacheKey, popular, 3600);

    return popular;
  }

  /**
   * Get trending searches (last 7 days)
   */
  async getTrendingSearches(limit: number = 10): Promise<PopularSearch[]> {
    const cacheKey = 'search:trending';
    const cached = await cacheService.get<PopularSearch[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const trending = await searchRepository.getTrendingSearches(limit);

    // Cache for 30 minutes
    await cacheService.set(cacheKey, trending, 1800);

    return trending;
  }

  /**
   * Record search history (async)
   */
  private async recordSearchAsync(entry: SearchHistoryEntry): Promise<void> {
    try {
      const searchId = await searchRepository.recordSearch(entry);
      
      // Invalidate popular/trending cache
      await Promise.all([
        cacheService.del('search:popular'),
        cacheService.del('search:trending'),
      ]);

      logger.info('Search recorded', { searchId, query: entry.search_query });
    } catch (error) {
      logger.error('Failed to record search', error);
    }
  }

  /**
   * Update search click (when user clicks a result)
   */
  async recordClick(searchId: number, jobId: number): Promise<void> {
    try {
      await searchRepository.updateSearchClick(searchId, jobId);
      
      // Invalidate popular searches cache
      await cacheService.del('search:popular');
      
      logger.info('Search click recorded', { searchId, jobId });
    } catch (error) {
      logger.error('Failed to record search click', error);
      throw error;
    }
  }

  /**
   * Get user search history
   */
  async getUserSearchHistory(userId: number, limit: number = 20): Promise<SearchHistoryEntry[]> {
    const cacheKey = `search:history:user:${userId}`;
    const cached = await cacheService.get<SearchHistoryEntry[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const history = await searchRepository.getUserSearchHistory(userId, limit);

    // Cache for 5 minutes
    await cacheService.set(cacheKey, history, 300);

    return history;
  }

  /**
   * Clear search cache (admin operation)
   */
  async clearSearchCache(): Promise<void> {
    await cacheService.delPattern('search:*');
    logger.info('Search cache cleared');
  }
}

export const searchService = new SearchService();
