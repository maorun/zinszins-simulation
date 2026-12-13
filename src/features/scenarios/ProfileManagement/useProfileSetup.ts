import { useProfileHandlers } from './useProfileHandlers'
import type { UserProfile } from '~/infrastructure/storage/profile-storage'
import type { SavedConfiguration } from '~/infrastructure/storage/config-storage'

interface ProfileFormData {
  name: string
  description: string
}

interface UseProfileSetupParams {
  getCurrentConfiguration: () => SavedConfiguration
  loadSavedConfiguration: () => void
  resetToDefaults: () => void
  refreshProfiles: () => void
  activeProfile: UserProfile | null
  formData: ProfileFormData
  editingProfile: UserProfile | null
  setFormData: (data: ProfileFormData) => void
  setIsCreateDialogOpen: (open: boolean) => void
  setIsEditDialogOpen: (open: boolean) => void
  setEditingProfile: (profile: UserProfile | null) => void
  setDeleteConfirmProfile: (profile: UserProfile | null) => void
  setIsClearAllConfirmOpen: (open: boolean) => void
  deleteConfirmProfile: UserProfile | null
}

/** Custom hook for profile setup */
export function useProfileSetup(params: UseProfileSetupParams) {
  return useProfileHandlers(params)
}
