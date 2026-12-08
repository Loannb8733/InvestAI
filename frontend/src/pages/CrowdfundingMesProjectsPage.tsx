import { Suspense } from 'react'
import { useSearchParams } from 'react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFilDAriane } from '@/components/layout/fil-ariane'
import { LayoutDashboard, FolderOpen, BarChart3, Loader2 } from 'lucide-react'
import { lazyWithRetry } from '@/lib/lazyWithRetry'

const OverviewTab = lazyWithRetry(() => import('@/features/crowdfunding/overview/OverviewTab'))
const ProjectsTab = lazyWithRetry(() => import('@/features/crowdfunding/projects/ProjectsTab'))
const PerformanceTab = lazyWithRetry(() => import('@/features/crowdfunding/performance/PerformanceTab'))

function TabLoader() {
  return (
    <div className="flex items-center justify-center h-[40vh]">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}

const TABS = [
  { value: 'dashboard', label: 'Vue d\'ensemble', icon: LayoutDashboard },
  { value: 'projects', label: 'Projets', icon: FolderOpen },
  { value: 'performance', label: 'Performance', icon: BarChart3 },
] as const

export default function CrowdfundingMesProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'dashboard'

  useFilDAriane([
    { label: 'Crowdfunding' },
    { label: TABS.find((t) => t.value === activeTab)?.label ?? "Vue d'ensemble" },
  ])

  const handleTabChange = (value: string) => {
    setSearchParams(value === 'dashboard' ? {} : { tab: value }, { replace: true })
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Crowdfunding</h1>
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="grid w-full max-w-md grid-cols-3">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="dashboard" className="mt-6">
          <Suspense fallback={<TabLoader />}>
            <OverviewTab />
          </Suspense>
        </TabsContent>

        <TabsContent value="projects" className="mt-6">
          <Suspense fallback={<TabLoader />}>
            <ProjectsTab />
          </Suspense>
        </TabsContent>

        <TabsContent value="performance" className="mt-6">
          <Suspense fallback={<TabLoader />}>
            <PerformanceTab />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  )
}
