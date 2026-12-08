import React from 'react'
import { Linking, ScrollView, View } from 'react-native'
import { Text } from 'react-native-paper'
import { androidStackBottomInset, LinkComponent, SectionHeaderComponent, UserRowComponent } from '../component'
import { useTheme } from '../lib'
import { contributors, testers, supporters } from '../../credits.json'
import { aboutViewStyles as styles } from './aboutViewStyles'
import { listScreenStyles } from './listScreenStyles'

type Props = {
  navigation: any
}
export function AboutView({ navigation }: Props) {
  const theme = useTheme()
  const screenStyle = [listScreenStyles.fill, { backgroundColor: theme.colors.background }]
  return (
    <View style={screenStyle}>
      <ScrollView
        style={screenStyle}
        contentContainerStyle={{ paddingBottom: androidStackBottomInset }}>
        <SectionHeaderComponent title={'Nnn'} backgroundColor={theme.colors.surface} />
        <Text style={styles.paragraph}>
          Nnn je neoficiální mobilní klient pro diskuzní server Nyx.cz, psaný v JS/TS s použitím frameworku
          React-Native. Aktuálně je ve vývoji pouze verze pro Android. Aplikaci můžete nainstalovat z Google Play,
          případně zbuildit ze zdrojového kódu.
        </Text>
        <LinkComponent
          onPress={() =>
            Linking.openURL('https://play.google.com/store/apps/details?id=net.b3da.nnn').catch(() => null)
          }>
          Záznam v Google Play Store
        </LinkComponent>
        <LinkComponent onPress={() => Linking.openURL('https://github.com/b3da-cz/rn-nyx-app').catch(() => null)}>
          Zdrojový kód aplikace
        </LinkComponent>
        <LinkComponent onPress={() => Linking.openURL('https://www.npmjs.com/package/nyx-api').catch(() => null)}>
          Knihovna pro komunikaci s Nyx API
        </LinkComponent>
        {/*<LinkComponent onPress={() => Linking.openURL('https://nyx.cz/discussion/271373').catch(() => null)}>*/}
        <LinkComponent onPress={() => navigation.navigate('discussion', { discussionId: 271373 })}>
          Klub věnovaný vývoji
        </LinkComponent>
        <LinkComponent
          onPress={() => Linking.openURL('https://docs.rnd.blue/nnn-privacy-policy.html').catch(() => null)}>
          Zásady ochrany soukromí
        </LinkComponent>
        <Text style={styles.paragraph}>
          {'Děkuji všem, kteří se podíleli na testování a ladění prvních vydání aplikace, či přispěli svým kódem později, zejména pak IDs níže.' +
            '\nTaké bych rád poděkoval těm, kteří se rozhodli podpořit vývoj aplikace na buymeacoffee.'}
        </Text>
        <View style={styles.credits}>
          <View style={listScreenStyles.fill}>
            <SectionHeaderComponent title={'Testeři'} backgroundColor={theme.colors.surface} />
            {testers.map(tester => (
              <UserRowComponent user={{ username: tester }} key={`tester-${tester}`} />
            ))}
          </View>
          <View style={listScreenStyles.fill}>
            <SectionHeaderComponent title={'Contributors'} backgroundColor={theme.colors.surface} />
            {contributors.map(contributor => (
              <UserRowComponent user={{ username: contributor }} key={`contributor-${contributor}`} />
            ))}
          </View>
          <View style={listScreenStyles.fill}>
            <SectionHeaderComponent
              title={'Podporovatelé'}
              backgroundColor={theme.colors.surface}
              // icon={'plus'}
              // isPressable={true} // todo gplay terms https://support.google.com/googleplay/android-developer/answer/9858738?hl=en
              // onPress={() => Linking.openURL('https://www.buymeacoffee.com/b3da').catch(() => null)}
            />
            {supporters.map(supporter => (
              <UserRowComponent user={{ username: supporter }} key={`supporter-${supporter}`} />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
