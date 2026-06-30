const { NextResponse } = require('next/server');
const { createApiSupabaseClient, createAdminSupabaseClient } = require('@/lib/supabase-server');
const { requireAuthAndPermission, handleGuardError } = require('@/lib/server-guards');
const { Permission } = require('@/lib/permissions');
const { logger } = require('@/lib/debug-logger');
const { isValidUUID } = require('@/lib/validation-helpers');

/**
 * DELETE /api/admin/users/[userId]
 *
 * Remove a user from the organization by deleting their profile and role
 * assignments.  The underlying auth.users row is NOT deleted (that requires
 * Supabase admin SDK auth.admin.deleteUser which is out of scope for this
 * assignment), but the user_profiles row and all user_roles rows are removed
 * which effectively revokes access.
 */
async function DELETE(request, { params }) {
  try {
    const { userId } = await params;

    if (!isValidUUID(userId)) {
      return NextResponse.json({ error: 'Invalid user ID format' }, { status: 400 });
    }

    const currentUser = await requireAuthAndPermission(Permission.MANAGE_USERS, {}, request);

    // Prevent self-deletion
    if (userId === currentUser.id) {
      return NextResponse.json(
        { error: 'You cannot remove yourself from the organization' },
        { status: 400 },
      );
    }

    const supabase = createApiSupabaseClient(request);
    const adminClient = createAdminSupabaseClient();
    if (!supabase || !adminClient) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    // Verify user exists
    const { data: targetUser, error: userError } = await supabase
      .from('user_profiles')
      .select('id, name, email, is_superadmin')
      .eq('id', userId)
      .single();

    if (userError || !targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prevent removing superadmins
    if (targetUser.is_superadmin) {
      return NextResponse.json(
        { error: 'Cannot remove a superadmin from the organization' },
        { status: 403 },
      );
    }

    // Remove all role assignments first (cascade on user_profiles delete
    // should handle this, but being explicit)
    const { error: rolesError } = await adminClient
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    if (rolesError) {
      logger.error('Error removing user roles', { userId }, rolesError);
      return NextResponse.json({ error: 'Failed to remove user roles' }, { status: 500 });
    }

    // Delete the user profile (cascades to account_members, project_assignments, etc.)
    const { error: deleteError } = await adminClient
      .from('user_profiles')
      .delete()
      .eq('id', userId);

    if (deleteError) {
      logger.error('Error deleting user profile', { userId }, deleteError);
      return NextResponse.json({ error: 'Failed to remove user' }, { status: 500 });
    }

    logger.info('User removed from organization', {
      action: 'removeUser',
      removedUserId: userId,
      removedUserName: targetUser.name,
      removedBy: currentUser.id,
    });

    return NextResponse.json({
      success: true,
      message: `${targetUser.name || targetUser.email} has been removed from the organization`,
    });
  } catch (error) {
    return handleGuardError(error);
  }
}

exports.DELETE = DELETE;