import AppearanceCard from '@/features/identity/components/AppearanceCard'
import InvestorProfileCard from '@/features/identity/components/InvestorProfileCard'
import ProfileCard from '@/features/identity/components/ProfileCard'
import SecurityCard from '@/features/identity/components/SecurityCard'

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-serif font-medium">Paramètres</h1>
      <div className="grid gap-6">
        <ProfileCard />
        <InvestorProfileCard />
        <SecurityCard />
        <AppearanceCard />
      </div>
    </div>
  )
}
