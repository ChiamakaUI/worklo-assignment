const { NextResponse } = require('next/server');
const { createApiSupabaseClient } = require('@/lib/supabase-server');
const { requireAuthAndPermission, handleGuardError } = require('@/lib/server-guards');
const { Permission } = require('@/lib/permissions');
const { logger } = require('@/lib/debug-logger');

/**
 * GET /api/admin/users
 *
 * Fetch users with optional search and cursor-based pagination.
 *
 * Query params:
 *   search  - filter by name or email (case-insensitive, partial match)
 *   cursor  - created_at cursor for pagination (ISO string)
 *   limit   - page size (default 20, max 100)
 */
async function GET(request) {
  try {
    await requireAuthAndPermission(Permission.MANAGE_USERS, {}, request);

    const supabase = createApiSupabaseClient(request);
    if (!supabase) {
      logger.error('Supabase not configured', { action: 'getAdminUsers' });
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const cursor = searchParams.get('cursor') || null;
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20', 10) || 20, 1), 100);

    // Build query — fetch one extra row to detect if there's a next page
    let query = supabase
      .from('user_profiles')
      .select(
        `
        id,
        name,
        email,
        image,
        created_at,
        user_roles!user_id(
          id,
          role_id,
          roles!role_id(
            id,
            name,
            department_id,
            departments(
              id,
              name
            )
          )
        )
      `,
      )
      .eq('is_client', false)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(limit + 1);

    // Apply search filter
    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Apply cursor for pagination
    if (cursor) {
      query = query.gt('created_at', cursor);
    }

    const { data: users, error } = await query;

    if (error) {
      logger.error('Error fetching admin users', { action: 'getAdminUsers' }, error);
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }

    const results = users || [];
    const hasNextPage = results.length > limit;
    const pageUsers = hasNextPage ? results.slice(0, limit) : results;
    const nextCursor = hasNextPage ? pageUsers[pageUsers.length - 1].created_at : null;

    return NextResponse.json({
      users: pageUsers,
      nextCursor,
      hasNextPage,
    });
  } catch (error) {
    return handleGuardError(error);
  }
}

exports.GET = GET;