import { Shield } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectAudit } from '../auditTypes'

export default function AuditGuarantees({ audit }: { audit: ProjectAudit }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Garanties
          {audit.admin_status && (
            <Badge variant="outline" className="ml-2">{audit.admin_status}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground text-left">
                <th scope="col" className="pb-2 font-medium">Type</th>
                <th scope="col" className="pb-2 font-medium">Rang</th>
                <th scope="col" className="pb-2 font-medium">Description</th>
                <th scope="col" className="pb-2 font-medium">Force</th>
              </tr>
            </thead>
            <tbody>
              {audit.guarantees.map((g, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="py-2 font-medium">{g.type}</td>
                  <td className="py-2">{g.rank || '—'}</td>
                  <td className="py-2 text-muted-foreground">{g.description}</td>
                  <td className="py-2">
                    <Badge
                      variant={g.strength === 'forte' ? 'default' : g.strength === 'moyenne' ? 'secondary' : 'destructive'}
                    >
                      {g.strength}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
