import { StyleSheet } from 'react-native'

export const imageModalStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 99,
    elevation: 99,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 8,
    paddingRight: 8,
    alignItems: 'center',
  },
  meta: {
    position: 'absolute',
    top: 8,
    left: 8,
    alignItems: 'flex-start',
  },
  sizeText: {
    color: '#ccc',
    fontSize: 13,
    marginTop: 2,
  },
  countText: {
    color: '#fff',
    fontSize: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 0,
  },
  sizeTextOverMb: {
    color: '#f44336',
    fontWeight: 'bold',
  },
  headerBtn: {
    padding: 10,
  },
})
