import React, { useEffect, useMemo } from 'react'
import { WebView } from 'react-native-webview'
import { NOTEPAD_LIST_EXTRACT_SCRIPT, NOTEPAD_LIST_URL } from '../lib/notepad'
import type { Nyx } from '../lib/Nyx'
import { useAppDispatch } from '../store/hooks'
import { finishNotepadWebFallback } from '../store/notepadActions'

export function NotepadListFallback({ nyx, requestId }: { nyx: Nyx; requestId: string }) {
  const dispatch = useAppDispatch()
  const source = useMemo(() => ({ uri: NOTEPAD_LIST_URL, headers: nyx.api.notepadPageHeaders() }), [nyx])

  useEffect(() => {
    const timer = setTimeout(() => dispatch(finishNotepadWebFallback(nyx, requestId)), 8000)
    return () => clearTimeout(timer)
  }, [dispatch, nyx, requestId])

  return (
    <WebView
      source={source}
      style={{ position: 'absolute', left: -2000, width: 320, height: 480, opacity: 0 }}
      sharedCookiesEnabled={true}
      thirdPartyCookiesEnabled={true}
      domStorageEnabled={true}
      javaScriptEnabled={true}
      injectedJavaScript={NOTEPAD_LIST_EXTRACT_SCRIPT}
      onMessage={event => {
        const raw = event.nativeEvent.data
        if (typeof raw === 'string') dispatch(finishNotepadWebFallback(nyx, requestId, raw))
      }}
    />
  )
}
