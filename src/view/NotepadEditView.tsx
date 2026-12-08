import React, { useCallback, useRef, useState } from 'react'
import { BackHandler, Linking, View } from 'react-native'
import { ProgressBar } from 'react-native-paper'
import { WebView } from 'react-native-webview'
import { useFocusEffect } from '@react-navigation/native'
import { isNotepadEditorUrl, isNyxBrowserUrl, NYX_KEEP_LOGGED_SCRIPT, useTheme } from '../lib'
import { webEditorStyles } from './webEditorStyles'

export const NotepadEditView = ({ route }) => {
  const theme = useTheme()
  const editorStyle = [webEditorStyles.container, { backgroundColor: theme.colors.background }]
  const url = isNotepadEditorUrl(route?.params?.url) ? route.params.url : ''
  const webRef = useRef<any>(null)
  const canGoBack = useRef(false)
  const [progress, setProgress] = useState(0)

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack.current) {
          return false
        }
        webRef.current?.goBack()
        return true
      })
      return () => subscription.remove()
    }, []),
  )

  if (!url) {
    return <View style={editorStyle} />
  }

  return (
    <View style={editorStyle}>
      <WebView
        ref={webRef}
        source={{ uri: url }}
        style={editorStyle}
        cacheEnabled={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        domStorageEnabled={true}
        javaScriptEnabled={true}
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures={true}
        allowFileAccess={true}
        nestedScrollEnabled={true}
        originWhitelist={['*']}
        injectedJavaScript={NYX_KEEP_LOGGED_SCRIPT}
        onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
        onNavigationStateChange={nav => {
          canGoBack.current = nav.canGoBack
        }}
        onShouldStartLoadWithRequest={request => {
          if (request.isTopFrame === false || isNyxBrowserUrl(request.url)) {
            return true
          }
          Linking.openURL(request.url).catch(() => null)
          return false
        }}
        onOpenWindow={event => {
          const next = event.nativeEvent.targetUrl
          if (isNyxBrowserUrl(next)) {
            webRef.current?.injectJavaScript(`window.location.href = ${JSON.stringify(next)}; true;`)
          }
        }}
      />
      {progress > 0 && progress < 1 && (
        <ProgressBar progress={progress} color={theme.colors.primary} style={webEditorStyles.progressBar} />
      )}
    </View>
  )
}
