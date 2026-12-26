jest.mock('@bugfender/rn-bugfender', () => ({ Bugfender: { error: jest.fn(), log: jest.fn() } }))
jest.mock('react-native-text-size', () => ({
  flatHeights: jest.fn(async ({ text, fontSize }) => text.map((t: string) => (t ? t.length * (fontSize || 15) : 0))),
}))
jest.mock('react-native-document-picker', () => ({}))
jest.mock('@bam.tech/react-native-image-resizer', () => ({}))
jest.mock('react-native-notification-banner', () => ({ RNNotificationBanner: { Show: jest.fn(), Dismiss: jest.fn() } }))
jest.mock('react-native-vector-icons/Feather', () => () => null)

import { Parser, parsePostsContent } from '../src/lib/Parser'

const NEW_CARD_ACTIVE_HTML =
  '<div class="pc pc-advertisement"><a class="card card-market lightbox-wrapper" href="/discussion/292207"><div class=card-lead><span class=card-thumb><img class="media-thumb" data-lightbox-url="/files/000/031/3177855_80ab6b862932085511d0/original.jpg" src="/files/000/031/3177855_80ab6b862932085511d0/square.jpg"></span><div class=card-header><span class=badge>nabízím</span>Cypher-O – Psychedelia Junglistia</div><div class=card-meta><span>konec světa</span><b>300 CZK</b><span>20.12.2026</span></div></div><div class=card-body>ACID / GOA TRANCE</div></a></div>'

const NEW_CARD_OLD_NO_LOCATION_HTML =
  '<div class="pc pc-advertisement"><a class="card card-market old" href="/discussion/291875"><div class=card-header><span class=badge>sháním</span><span class="badge badge-muted">starý</span>Korg NTS &amp; 1</div><div class=card-meta><b>2000 CZK</b><span>4.11.2026</span></div><div class=card-body>Custom case<br>FW J6</div></a></div>'

const LEGACY_AD_HTML =
  '<div class="pc pc-advertisement"><h3>nabízím</h3><h2>Starý inzerát</h2><div class="location">Praha</div><div class="price">500 CZK</div><div class="updated">1.5.2021</div></div>'

describe('advertisement parsing', () => {
  it('parses current API advertisement posts from content_raw without failing on new card HTML', () => {
    const posts: any[] = [
      {
        id: 59189357,
        post_type: 'advertisement',
        content: NEW_CARD_ACTIVE_HTML,
        content_raw: {
          type: 'advertisement',
          data: {
            discussion_id: 292207,
            full_name: 'Cypher-O – Psychedelia Junglistia',
            photo_ids: ['/files/000/031/3177855_80ab6b862932085511d0/square.jpg'],
            ad_type: 'offer',
            price: 300,
            location: 'konec světa',
            currency: 'CZK',
            state: 'active',
            summary: 'ACID / GOA TRANCE',
            refreshed_at: '2026-12-20T20:30:32',
            posts_count: 0,
          },
        },
      },
      {
        id: 59189358,
        post_type: 'advertisement',
        content: NEW_CARD_OLD_NO_LOCATION_HTML,
        content_raw: {
          type: 'advertisement',
          data: {
            discussion_id: 291875,
            full_name: 'Korg NTS & 1',
            photo_ids: [],
            ad_type: 'need',
            price: 0,
            location: '',
            currency: 'CZK',
            state: 'old',
            summary: 'Custom case',
            refreshed_at: '2026-11-04T09:15:00',
            posts_count: 2,
          },
        },
      },
    ]

    parsePostsContent(posts)

    expect(posts[0].parsed).toBeDefined()
    expect(posts[0].parsed.advertisement).toEqual({
      action: 'nabízím',
      title: 'Cypher-O – Psychedelia Junglistia',
      location: 'konec světa',
      price: '300 CZK',
      updated: '20.12.2026',
    })
    expect(posts[0].parsed.images).toHaveLength(1)
    expect(posts[0].parsed.images[0].src).toBe('https://nyx.cz/files/000/031/3177855_80ab6b862932085511d0/square.jpg')
    expect(posts[0].parsed.clearText).toContain('Cypher-O')
    expect(posts[0].parsed.clearText).toContain('ACID / GOA TRANCE')

    expect(posts[1].parsed).toBeDefined()
    expect(posts[1].parsed.advertisement).toEqual({
      action: 'sháním',
      title: 'Korg NTS & 1',
      location: '',
      price: '0 CZK',
      updated: '4.11.2026',
    })
    expect(posts[1].parsed.images).toEqual([])
  })

  it('falls back to parsing new card HTML when content_raw is absent', () => {
    const parsedActive = new Parser(NEW_CARD_ACTIVE_HTML, 'advertisement').parse()
    expect(parsedActive.advertisement).toEqual({
      action: 'nabízím',
      title: 'Cypher-O – Psychedelia Junglistia',
      location: 'konec světa',
      price: '300 CZK',
      updated: '20.12.2026',
    })

    const parsedNoLocation = new Parser(NEW_CARD_OLD_NO_LOCATION_HTML, 'advertisement').parse()
    expect(parsedNoLocation.advertisement).toEqual({
      action: 'sháním',
      title: 'Korg NTS & 1',
      location: '',
      price: '2000 CZK',
      updated: '4.11.2026',
    })
  })

  it('keeps backwards compatibility with legacy HTML and handles empty HTML without throwing', () => {
    const parsedLegacy = new Parser(LEGACY_AD_HTML, 'advertisement').parse()
    expect(parsedLegacy.advertisement).toEqual({
      action: 'nabízím',
      title: 'Starý inzerát',
      location: 'Praha',
      price: '500 CZK',
      updated: '1.5.2021',
    })

    const parsedEmpty = new Parser('<div class="pc pc-advertisement"></div>', 'advertisement').parse()
    expect(parsedEmpty.advertisement).toEqual({
      action: '',
      title: '',
      location: '',
      price: '',
      updated: '',
    })
  })

  it('isolates parser failures per post so later posts still get parsed', () => {
    const badPost: any = { id: 1, post_type: 'text' }
    Object.defineProperty(badPost, 'content', {
      get() {
        throw new Error('boom')
      },
    })
    const goodPost: any = { id: 2, post_type: 'text', content: 'Ahoj světe' }

    parsePostsContent([badPost, goodPost])

    expect(badPost.parsed).toBeUndefined()
    expect(goodPost.parsed).toBeDefined()
    expect(goodPost.parsed.clearText).toBe('Ahoj světe')
  })

  it('strips the new discussion_request vote buttons row from search clearText', () => {
    const html =
      '<div class="pc pc-discussion-request"><table class="ch"><tbody><tr><td>název</td><td><b>VERNI*TEKK</b></td></tr><tr><td>kategorie</td><td><b>OSTATNÍ KULTURA</b></td></tr><tr><td>akce</td><td><button type="button" name="vote_for"><span class="icon-entypo icon-up-bold"></span> hlas pro</button><button type="button" name="vote_against"><span class="icon-entypo icon-down-bold"></span> hlas proti</button></td></tr></tbody></table></div>'
    const parsed = new Parser(html, 'discussion_request').parse()
    expect(parsed.clearText).toContain('VERNI*TEKK')
    expect(parsed.clearText).not.toContain('hlas pro')
    expect(parsed.clearText).not.toContain('hlas proti')
  })

  it('cleans up YouTube embed-wrapper with data-embed-type and preserves video block', () => {
    const html =
      '<b>pf2025</b><br><a href="https://youtu.be/LUSh82L2gRM" class="extlink">https://youtu.be/LUSh82L2gRM</a><br><div class="embed-wrapper" data-embed-type="youtube" data-embed-value="LUSh82L2gRM" data-embed-hd="1"><img height="360" referrerpolicy="no-referrer" src="https://img.youtube.com/vi/LUSh82L2gRM/0.jpg" width="480"><img src="/images/play.png" class="play sd"><img src="/images/play-hd.png" class="play hd"></div>'
    const parsed = new Parser(html, 'text').parse()
    expect(parsed.ytBlocks).toHaveLength(1)
    expect(parsed.ytBlocks[0].videoId).toBe('LUSh82L2gRM')
    expect(parsed.images).toHaveLength(1)
    expect(parsed.images[0].src).toBe('https://img.youtube.com/vi/LUSh82L2gRM/0.jpg')
  })
})
