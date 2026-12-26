import { PixelRatio } from 'react-native'
import rnTextSize from 'react-native-text-size'
import { applyImageDownloadPolicy, assignPostOffsets, getBlockSizes, postsNeedingLayout } from '../src/lib/LayoutHelper'

jest.mock('react-native-text-size', () => ({
  flatHeights: jest.fn(async ({ text, fontSize }) => text.map((t: string) => (t ? t.length * (fontSize || 15) : 0))),
}))

describe('LayoutHelper getBlockSizes', () => {
  it('keeps posts that already have a height out of the next layout pass', () => {
    const posts = [{ id: 1, parsed: { height: 80 } }, { id: 2, parsed: { height: null } }, { id: 3 }]
    expect(postsNeedingLayout(posts).map(post => post.id)).toEqual([2, 3])
  })

  it('does not emit bytes progress or overwrite cached byteLength in applyImageDownloadPolicy', async () => {
    const events: any[] = []
    const posts = [
      {
        id: 1,
        parsed: {
          images: [
            {
              src: 'https://nyx.cz/files/cached-size.jpg',
              width: 3,
              height: 2,
              byteLength: 450000,
              skipDownload: true,
            },
          ],
        },
      },
    ]
    await applyImageDownloadPolicy(posts, 200, event => events.push(event))
    expect(events.filter(e => e.id === 'bytes')).toEqual([])
    expect(events.filter(e => e.id === 'sizes')).toEqual([])
    expect(posts[0].parsed.images[0].byteLength).toBe(450000)
    expect(posts[0].parsed.images[0].skipDownload).toBe(true)
  })

  it('recomputes offsets from existing heights', () => {
    const posts = [
      { parsed: { height: 120 } },
      { parsed: { height: 80 } },
      { parsed: {} },
    ]
    assignPostOffsets(posts)
    expect(posts.map(post => post.parsed.offset)).toEqual([120, 200, 200])
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('calculates post height and offsets with default fontScale', async () => {
    const posts = [
      {
        id: 1,
        parsed: {
          clearText: 'Hello world',
          images: [],
        },
      },
      {
        id: 2,
        parsed: {
          clearText: 'Second post with more text',
          images: [],
        },
      },
    ]

    const result = await getBlockSizes(posts, 15, 1.0)
    expect(result[0].parsed.height).toBeGreaterThan(75)
    expect(result[0].parsed.offset).toBe(result[0].parsed.height)
    expect(result[1].parsed.offset).toBe(result[0].parsed.height + result[1].parsed.height)

    expect(rnTextSize.flatHeights).toHaveBeenCalledWith(
      expect.objectContaining({
        allowFontScaling: true,
        fontSize: expect.any(Number),
      }),
    )
  })

  it('scales post heights when fontScale increases', async () => {
    const makePosts = () => [
      {
        id: 1,
        parsed: {
          clearText: 'Same content',
          images: [],
        },
      },
    ]

    const normal = await getBlockSizes(makePosts(), 15, 1.0)
    const scaled = await getBlockSizes(makePosts(), 15, 1.3)

    expect(scaled[0].parsed.height).toBeGreaterThan(normal[0].parsed.height)
  })

  it('scales minPostHeight according to fontScale for empty posts', async () => {
    const emptyPost = [
      {
        id: 1,
        parsed: {
          clearText: '',
          images: [],
        },
      },
    ]

    const normal = await getBlockSizes(emptyPost, 15, 1.0)
    expect(normal[0].parsed.height).toBe(75)

    const scaledEmptyPost = [
      {
        id: 1,
        parsed: {
          clearText: '',
          images: [],
        },
      },
    ]
    const scaled = await getBlockSizes(scaledEmptyPost, 15, 1.5)
    expect(scaled[0].parsed.height).toBe(Math.round(75 * 1.5))
  })

  it('reserves poll image height and wrapping answers instead of the raw html tag', async () => {
    const poll = (instructions: string, answer: string, image?: { width: number; height: number }) => ({
      id: 1,
      content_raw: {
        type: 'poll',
        data: {
          question: 'Jak je to správně?',
          instructions,
          answers: { '1': { answer: 'Vlevo' }, '2': { answer } },
          computed_values: { user_did_vote: false, total_votes: 0, total_respondents: 0 },
        },
      },
      parsed: {
        clearText: '',
        images: image
          ? [
              {
                id: 'poll-1-0',
                src: 'https://nyx.cz/files/a.jpg',
                width: image.width,
                height: image.height,
              },
            ]
          : [],
      },
    })
    const tag =
      '<img src="https://nyx.cz/files/a.jpg?name=IMG-20261027-WA0000.jpg">'
    const plain = await getBlockSizes([poll('', 'Vpravo')], 15, 1)
    const pictured = await getBlockSizes([poll(tag, 'Vpravo', { width: 300, height: 300 })], 15, 1)
    const wrapped = await getBlockSizes([poll('', 'Vpravo '.repeat(80))], 15, 1)
    expect(pictured[0].parsed.pollPlain.instructions).toBe('')
    expect(pictured[0].parsed.height).toBeGreaterThan(plain[0].parsed.height + 100)
    expect(wrapped[0].parsed.height).toBeGreaterThan(plain[0].parsed.height + 100)
  })

  it('estimates formatted markdown blocks separately from raw plain text', async () => {
    const markdownContent = [
      '# Heading',
      '',
      '- item one',
      '- item two',
      '- item three',
      '',
      '> quoted line',
      '',
      '---',
      '',
      'See [link](https://example.com/very/long/path/that/is/hidden/when/formatted/in/markdown/view)',
    ].join('\n')
    const makePost = () => ({
      id: 1,
      content: markdownContent,
      parsed: {
        clearText: markdownContent,
        images: [],
      },
    })

    const formatted = await getBlockSizes([makePost()], 15, 1, undefined, true)
    const raw = await getBlockSizes([makePost()], 15, 1, undefined, false)
    expect(formatted[0].parsed.markdownLayout).toBe(true)
    expect(raw[0].parsed.markdownLayout).toBe(false)
    expect(formatted[0].parsed.height).not.toBe(raw[0].parsed.height)
  })

  it('scales markdown line heights with fontScale and measures fenced code blocks in monospace', async () => {
    const content = 'Paragraph with **bold** text.\n\n```js\nconst x = 1\nconst y = 2\n```'
    const makePost = () => ({ id: 1, content, parsed: { clearText: content, images: [] } })

    const normal = await getBlockSizes([makePost()], 15, 1.0, undefined, true)
    const scaled = await getBlockSizes([makePost()], 15, 1.3, undefined, true)

    expect(scaled[0].parsed.height).toBeGreaterThan(normal[0].parsed.height)
    expect(rnTextSize.flatHeights).toHaveBeenCalledWith(
      expect.objectContaining({
        fontSize: 12,
        fontFamily: expect.stringMatching(/^(Menlo|monospace)$/),
      }),
    )
  })

  it('keeps header height at least the fixed 40px avatar plus header padding and gap on small fonts', async () => {
    const post = { id: 1, content: 'a', parsed: { clearText: 'a', images: [] } }
    const small = await getBlockSizes([post], 11, 1.0, undefined, false)
    // header >= 51 + measured('a' = 11.825) + paddingBottom (~5.9) => ~68.7, clamped to minPostHeight 75,
    // while a multi-word post clearly shows the 51px header floor vs the old 39px formula.
    const medium = await getBlockSizes(
      [{ id: 2, content: 'word '.repeat(2), parsed: { clearText: 'word '.repeat(2), images: [] } }],
      11,
      1.0,
      undefined,
      false,
    )
    expect(small[0].parsed.height).toBeGreaterThanOrEqual(75)
    expect(medium[0].parsed.height).toBeGreaterThanOrEqual(51 + 10 * 11 * 1.075)
  })

  it('reserves height for spoiler segments inside formatted markdown posts', async () => {
    const base = '## Heading\n\nIntro paragraph'
    const withSpoiler = '## Heading\n\nIntro paragraph<div class="spoiler">hidden</div>'
    const [without] = await getBlockSizes([{ id: 1, content: base, parsed: { clearText: base, images: [] } }], 15, 1.0, undefined, true)
    const [withSp] = await getBlockSizes([{ id: 2, content: withSpoiler, parsed: { clearText: base, images: [] } }], 15, 1.0, undefined, true)
    expect(withSp.parsed.height).toBeGreaterThan(without.parsed.height)
  })
})
