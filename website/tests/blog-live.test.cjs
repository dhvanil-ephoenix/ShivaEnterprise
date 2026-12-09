const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

test('the uncached blog revision changes for article-body edits and unpublished articles', async () => {
  const article = {
    id: 'article', slug: 'guide', kind: 'category', topics: [], title: 'Equipment guide',
    summary: 'Choosing equipment', image: null, imageAlt: '',
    sections: [{ id: 'guide', title: 'Choose a model', body: 'Original body' }],
  };
  let articles = [article];
  const { GET } = load('src/app/api/blog/route.ts', {
    mocks: {
      'server-only': {},
      'next/cache': { unstable_cache: (load) => load },
      '@/config/server': { backendApiUrl: 'http://backend.test', organizationSlug: 'test-site' },
    },
    globals: {
      fetch: async (url, options) => {
        assert.equal(url, 'http://backend.test/api/blog?org=test-site');
        assert.equal(options.cache, 'no-store');
        return Response.json({
          settings: { showTopicIndex: true, blogArticleIds: ['article'] },
          topics: [],
          articles,
        });
      },
    },
  });

  const index = () => GET(new Request('https://website.test/api/blog'));
  const revision = async () => {
    const response = await GET(new Request('https://website.test/api/blog?view=revision'));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    const value = await response.json();
    assert.match(value, /^[a-f0-9]{64}$/);
    return value;
  };

  const initial = await revision();
  assert.equal(await revision(), initial);
  const initialCard = (await (await index()).json()).articles[0];

  articles = [{ ...article, sections: [{ ...article.sections[0], body: 'Updated body' }] }];
  const edited = await revision();
  assert.notEqual(edited, initial);
  const editedCard = (await (await index()).json()).articles[0];
  assert.equal(editedCard.title, initialCard.title);
  assert.equal(editedCard.summary, initialCard.summary);

  articles = [];
  assert.notEqual(await revision(), edited);
  assert.deepEqual((await (await index()).json()).articles, []);
});
