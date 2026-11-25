import React from 'react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { reloadEventAttendees, setEventAttendance } from '../store/eventDetailActions'
import { selectEventDetail } from '../store/eventDetails'
import { EventDetailComponent } from './EventDetailComponent'

type Props = Pick<React.ComponentProps<typeof EventDetailComponent>, 'onImage' | 'onOpenDiscussion'> & {
  discussionId: string
}

export function DiscussionEventDetail({ discussionId, onImage, onOpenDiscussion }: Props) {
  const entry = useAppSelector(state => selectEventDetail(state, discussionId))
  const dispatch = useAppDispatch()
  if (!entry?.detail) return null
  return (
    <EventDetailComponent
      detail={entry.detail}
      isAttendanceSaving={entry.operation === 'attendance'}
      onAttendance={attendance => dispatch(setEventAttendance(discussionId, attendance))}
      onReloadAttendees={() => dispatch(reloadEventAttendees(discussionId))}
      onImage={onImage}
      onOpenDiscussion={onOpenDiscussion}
    />
  )
}
