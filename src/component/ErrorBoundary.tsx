import React, { Component, ReactNode } from 'react'
import { Text, View } from 'react-native'
import { errorBoundaryStyles as styles } from './errorBoundaryStyles'

type Props = {
  children: ReactNode
  fallback?: ReactNode
}

type State = {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: any) {
    console.warn('[ErrorBoundary]', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <View style={styles.fallback}>
            <Text style={styles.message}>Chyba při načítání obsahu</Text>
          </View>
        )
      )
    }
    return this.props.children
  }
}
