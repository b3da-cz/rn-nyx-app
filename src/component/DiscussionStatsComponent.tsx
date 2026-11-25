import React, { Component } from 'react'
import { View, LayoutAnimation, FlatList } from 'react-native'
import { Text } from 'react-native-paper'
import { UserRowComponent } from '../component'
import { formatDate, LayoutAnimConf, Styling, t, useTheme, type Nyx, type Theme } from '../lib'

import { useSessionClient } from '../lib/SessionClientContext'

type Props = {
  id: number
}
type State = {
  visits: any[]
  isFetching: boolean
}
export function DiscussionStatsComponent(props: Props) {
  const nyx = useSessionClient()
  const theme = useTheme()
  return <DiscussionStats {...props} nyx={nyx} theme={theme} />
}

class DiscussionStats extends Component<Props & { nyx?: Nyx; theme: Theme }, State> {
  state: Readonly<State>
  constructor(props) {
    super(props)
    this.state = {
      visits: [],
      isFetching: false,
    }
  }

  componentDidMount() {
    this.getVisits(true)
  }

  async getVisits(isAnimated = false) {
    this.setState({ isFetching: true })
    const res = await this.props.nyx?.api.getDiscussionStats(this.props.id)
    if (isAnimated) {
      LayoutAnimation.configureNext(LayoutAnimConf.easeInEaseOut)
    }
    this.setState({ visits: res?.visits || [], isFetching: false })
  }

  render() {
    const {
      colors,
      metrics: { blocks, fontSizes },
    } = this.props.theme
    return (
      <View style={{ height: '100%' }}>
        {this.state.visits?.length > 0 && (
          <View style={[{ margin: blocks.medium }]}>
            <View style={[Styling.groups.flexRowSpbCentered, { marginBottom: blocks.medium }]}>
              <Text style={{ fontSize: fontSizes.p }}>{t('stats.visited')}</Text>
              <Text style={{ fontSize: fontSizes.p }}>{this.state.visits.length}</Text>
            </View>
            <View style={[Styling.groups.flexRowSpbCentered, { marginBottom: blocks.medium }]}>
              <Text style={{ fontSize: fontSizes.p }}>{t('stats.booked')}</Text>
              <Text style={{ fontSize: fontSizes.p }}>{this.state.visits.filter(v => v.bookmark).length}</Text>
            </View>
            <View style={[Styling.groups.flexRowSpbCentered]}>
              <Text style={{ fontSize: fontSizes.p }}>{t('stats.readLast')}</Text>
              <Text style={{ fontSize: fontSizes.p }}>{this.state.visits.filter(v => !v.new_posts).length}</Text>
            </View>
          </View>
        )}
        <FlatList
          data={this.state.visits}
          extraData={this.state}
          keyExtractor={item => `${item.username}-${item.last_visited_at}`}
          refreshing={this.state.isFetching}
          onRefresh={() => this.getVisits(true)}
          getItemLayout={(data, index) => {
            return { length: 38, offset: 38 * index, index }
          }}
          initialNumToRender={30}
          renderItem={({ item }) => (
            <UserRowComponent
              key={`${item.username}-${item.last_visited_at}`}
              user={item}
              borderLeftWidth={blocks.small}
              borderColor={item.bookmark ? colors.primary : 'transparent'}
              extraText={`${item.new_posts}  |  ${formatDate(item.last_visited_at)}`}
              isPressable={false}
            />
          )}
        />
      </View>
    )
  }
}
