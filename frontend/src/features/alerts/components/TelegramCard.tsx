import { useEffect, useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useAuthStore } from '@/stores/authStore'
import { useSaveTelegram, useTelegramTest } from '../mutations'

function TelegramHeader({ connected }: { connected: boolean }) {
  return (
    <CardHeader>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          <div>
            <CardTitle>Notifications Telegram</CardTitle>
            <CardDescription>
              Recevez vos alertes directement sur Telegram
            </CardDescription>
          </div>
        </div>
        <Badge variant={connected ? 'default' : 'secondary'}>
          {connected ? 'Connecté' : 'Non configuré'}
        </Badge>
      </div>
    </CardHeader>
  )
}

export default function TelegramCard() {
  const user = useAuthStore((state) => state.user)
  const [chatId, setChatId] = useState(user?.telegramChatId || '')
  const [enabled, setEnabled] = useState(user?.telegramEnabled || false)
  const save = useSaveTelegram()
  const test = useTelegramTest()

  useEffect(() => {
    setChatId(user?.telegramChatId || '')
    setEnabled(user?.telegramEnabled || false)
  }, [user?.telegramChatId, user?.telegramEnabled])

  const connected = !!(user?.telegramEnabled && user?.telegramChatId)
  const chatIdValid = /^-?\d+$/.test(chatId)

  return (
    <Card elevation="raised">
      <TelegramHeader connected={connected} />
      <CardContent className="space-y-4">
        <div className="rounded-lg border bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">
            1. Envoyez un message \u00e0 <strong>@investai_alerts_bot</strong> sur Telegram<br />
            2. Entrez votre Chat ID ci-dessous et activez les notifications
          </p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="telegram_chat_id">Chat ID Telegram</Label>
          <Input id="telegram_chat_id" placeholder="Ex: 6504620108" value={chatId} onChange={(e) => setChatId(e.target.value)} />
          {chatId && !chatIdValid && (
            <p className="text-xs text-destructive">Le Chat ID doit \u00eatre un nombre</p>
          )}
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="telegram_enabled">Activer les notifications Telegram</Label>
          <Switch id="telegram_enabled" checked={enabled} onCheckedChange={setEnabled} />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => save.mutate({ chatId, enabled })} disabled={save.isPending || (chatId !== '' && !chatIdValid)}>
            {save.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Enregistrer
          </Button>
          {connected && (
            <Button variant="outline" onClick={() => test.mutate()} disabled={test.isPending}>
              {test.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Envoyer un test
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
