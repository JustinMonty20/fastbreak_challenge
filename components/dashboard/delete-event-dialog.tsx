'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { deleteEvent } from '@/app/actions/events'
import type { Event } from '@/lib/types/index'

interface DeleteEventDialogProps {
  event: Event | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (id: string) => void
}

export function DeleteEventDialog({ event, open, onOpenChange, onSuccess }: DeleteEventDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  if (!event) return null
  const targetEvent = event

  async function handleDelete() {
    setIsDeleting(true)
    try {
      const result = await deleteEvent(targetEvent.id)
      if (!result.success) {
        toast.error('Failed to delete event', { description: result.error })
        return
      }

      onSuccess(targetEvent.id)
    } catch {
      toast.error('Failed to delete event', {
        description: 'Something went wrong. Please try again.',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete &ldquo;{event.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. The event will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void handleDelete()
            }}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting && <Loader2 className="size-4 animate-spin" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
