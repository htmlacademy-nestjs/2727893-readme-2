const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const authorId = '00000000-0000-4000-8000-000000000001';
async function main() {
  const posts = [
    {
      id: '00000000-0000-4000-8000-000000000101',
      type: 'link',
      url: 'https://nodejs.org',
      description: 'Node.js documentation',
      tags: ['node'],
    },
    {
      id: '00000000-0000-4000-8000-000000000102',
      type: 'quote',
      quote: 'Programs must be written for people to read.',
      quoteAuthor: 'Harold Abelson',
      tags: ['coding'],
    },
    {
      id: '00000000-0000-4000-8000-000000000103',
      type: 'text',
      title: 'Welcome to the Readme blog',
      announcement:
        'An example introduction to a small microservice-based blog.',
      text: 'This example publication demonstrates the text format supported by the Readme project. Create your own account to publish new posts and leave comments.',
      tags: ['readme'],
    },
  ];
  for (const post of posts) {
    await prisma.post.upsert({
      where: { id: post.id },
      update: {},
      create: { ...post, authorId },
    });
  }
  await prisma.comment.upsert({
    where: { id: '00000000-0000-4000-8000-000000000201' },
    update: {},
    create: {
      id: '00000000-0000-4000-8000-000000000201',
      postId: posts[0].id,
      authorId,
      text: 'A helpful documentation link.',
    },
  });
  await prisma.like.upsert({
    where: { postId_userId: { postId: posts[0].id, userId: authorId } },
    update: {},
    create: { postId: posts[0].id, userId: authorId },
  });
  console.log('Seed complete: 3 posts, 1 comment and 1 like.');
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
