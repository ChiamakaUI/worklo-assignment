import { createAdminSupabaseClient } from './supabase-server';

export const roleManagementService = {
  async updateRole(roleId: string, updates: Record<string, any>) {
    const supabase = createAdminSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('roles')
      .update(updates)
      .eq('id', roleId)
      .select()
      .single();

    if (error) {
      console.error('Error updating role:', error);
      return null;
    }

    return data;
  },
};