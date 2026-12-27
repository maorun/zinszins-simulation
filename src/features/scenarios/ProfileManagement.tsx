import { useCallback } from 'react'
import { useNestingLevel } from '../../lib/nesting-utils'
import { useNavigationItem } from '../../hooks/useNavigationItem'
import { loadConfiguration, type SavedConfiguration } from '~/infrastructure/storage/config-storage'
import { getActiveProfile, hasProfiles, type UserProfile } from '~/infrastructure/storage/profile-storage'
import { createSetters, useSimulationStore } from '~/state'
import { createDefaultConfiguration } from '../../contexts/helpers/default-config'
import type { DefaultConfiguration, ExtendedSavedConfiguration } from '../../contexts/helpers/config-types'
import { buildCompleteConfiguration } from '../../contexts/hooks/config/buildCurrentConfig'
import { loadAllConfigurations } from '../../contexts/hooks/config/loadConfigurationHelpers'
import { resetAllConfigurations } from '../../contexts/hooks/config/resetConfigurationHelpers'
import { ProfileCardInfo } from './ProfileManagement/ProfileCardInfo'
import { ProfileCardActions } from './ProfileManagement/ProfileCardActions'
import { ProfileContentArea } from './ProfileManagement/ProfileContentArea'
import { ProfileManagementView } from './ProfileManagement/ProfileManagementView'
import { useProfileHandlers } from './ProfileManagement/useProfileHandlers'
import { useProfileState } from './ProfileManagement/useProfileState'

interface ProfileListProps {
  profiles: UserProfile[]
  activeProfileId: string | undefined
  onSwitch: (profile: UserProfile) => void
  onEdit: (profile: UserProfile) => void
  onDuplicate: (profile: UserProfile) => void
  onDelete: (profile: UserProfile) => void
  formatDate: (dateString: string) => string
}

interface ProfileCardProps {
  profile: UserProfile
  isActive: boolean
  canDelete: boolean
  onSwitch: () => void
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  formatDate: (dateString: string) => string
}

/** Profile Card Component */
function ProfileCard({
  profile,
  isActive,
  canDelete,
  onSwitch,
  onEdit,
  onDuplicate,
  onDelete,
  formatDate,
}: ProfileCardProps) {
  return (
    <div
      className={`p-3 border rounded-md ${
        isActive ? 'border-blue-300 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-center justify-between">
        <ProfileCardInfo profile={profile} isActive={isActive} formatDate={formatDate} />
        <ProfileCardActions
          isActive={isActive}
          canDelete={canDelete}
          onSwitch={onSwitch}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
        />
      </div>
    </div>
  )
}

/** Profile list component */
function ProfileList({
  profiles,
  activeProfileId,
  onSwitch,
  onEdit,
  onDuplicate,
  onDelete,
  formatDate,
}: ProfileListProps) {
  if (profiles.length === 0) return null

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-gray-700">Verfügbare Profile ({profiles.length})</h4>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {profiles.map(profile => (
          <ProfileCard
            key={profile.id}
            profile={profile}
            isActive={profile.id === activeProfileId}
            canDelete={profiles.length > 1}
            onSwitch={() => onSwitch(profile)}
            onEdit={() => onEdit(profile)}
            onDuplicate={() => onDuplicate(profile)}
            onDelete={() => onDelete(profile)}
            formatDate={formatDate}
          />
        ))}
      </div>
    </div>
  )
}

function useProfileConfigActions() {
  const store = useSimulationStore()
  const getCurrentConfiguration = useCallback((): SavedConfiguration => {
    const s = store.getState()
    return buildCompleteConfiguration({
      ...s,
      randomSeed: s.randomSeed,
      customLifeExpectancy: s.customLifeExpectancy,
      gender: s.gender,
      spouse: s.spouse,
      birthYear: s.birthYear,
      expectedLifespan: s.expectedLifespan,
    })
  }, [store])
  const loadSavedConfiguration = useCallback(() => {
    const savedConfig = hasProfiles() ? (getActiveProfile()?.configuration ?? null) : loadConfiguration()
    if (!savedConfig) return
    const defaultConfig = createDefaultConfiguration() as unknown as DefaultConfiguration
    loadAllConfigurations(savedConfig as ExtendedSavedConfiguration, defaultConfig, createSetters(store))
  }, [store])
  const resetToDefaults = useCallback(() => {
    resetAllConfigurations(createDefaultConfiguration(), createSetters(store))
  }, [store])
  return { getCurrentConfiguration, loadSavedConfiguration, resetToDefaults }
}

/**
 * Profile Management Component
 * Provides comprehensive profile management including create, edit, switch, duplicate, and delete
 */
export default function ProfileManagement() {
  const { getCurrentConfiguration, loadSavedConfiguration, resetToDefaults } = useProfileConfigActions()
  const nestingLevel = useNestingLevel()
  const state = useProfileState()

  const handlers = useProfileHandlers({
    getCurrentConfiguration,
    loadSavedConfiguration,
    resetToDefaults,
    refreshProfiles: state.refreshProfiles,
    activeProfile: state.activeProfile,
    formData: state.formData,
    editingProfile: state.editingProfile,
    setFormData: state.setFormData,
    setIsCreateDialogOpen: state.setIsCreateDialogOpen,
    setIsEditDialogOpen: state.setIsEditDialogOpen,
    setEditingProfile: state.setEditingProfile,
    setDeleteConfirmProfile: state.setDeleteConfirmProfile,
    setIsClearAllConfirmOpen: state.setIsClearAllConfirmOpen,
    deleteConfirmProfile: state.deleteConfirmProfile,
  })

  const navigationRef = useNavigationItem({
    id: 'profile-management',
    title: 'Profile verwalten',
    icon: '👤',
    level: 0,
  })

  return (
    <ProfileManagementView
      nestingLevel={nestingLevel}
      navigationRef={navigationRef}
      state={state}
      handlers={handlers}
      ProfileList={ProfileList}
      ProfileContentArea={ProfileContentArea}
    />
  )
}
