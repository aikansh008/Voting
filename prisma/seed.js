const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean up existing data (optional - remove if you want to preserve data)
  console.log('🧹 Cleaning up existing data...');
  await prisma.vote.deleteMany();
  await prisma.pollOption.deleteMany();
  await prisma.poll.deleteMany();
  await prisma.user.deleteMany();

  // Create sample users
  console.log('👤 Creating sample users...');
  
  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        passwordHash: await bcrypt.hash('password123', 12)
      }
    }),
    prisma.user.create({
      data: {
        name: 'Bob Smith',
        email: 'bob@example.com',
        passwordHash: await bcrypt.hash('password123', 12)
      }
    }),
    prisma.user.create({
      data: {
        name: 'Charlie Brown',
        email: 'charlie@example.com',
        passwordHash: await bcrypt.hash('password123', 12)
      }
    })
  ]);

  console.log(`✅ Created ${users.length} users`);

  // Create sample polls with options
  console.log('📊 Creating sample polls...');

  const poll1 = await prisma.poll.create({
    data: {
      question: 'What is your favorite programming language?',
      isPublished: true,
      creatorId: users[0].id
    }
  });

  const poll1Options = await Promise.all([
    prisma.pollOption.create({
      data: {
        text: 'JavaScript',
        pollId: poll1.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Python',
        pollId: poll1.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Java',
        pollId: poll1.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Go',
        pollId: poll1.id
      }
    })
  ]);

  const poll2 = await prisma.poll.create({
    data: {
      question: 'Which framework do you prefer for web development?',
      isPublished: true,
      creatorId: users[1].id
    }
  });

  const poll2Options = await Promise.all([
    prisma.pollOption.create({
      data: {
        text: 'React',
        pollId: poll2.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Vue.js',
        pollId: poll2.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Angular',
        pollId: poll2.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Svelte',
        pollId: poll2.id
      }
    })
  ]);

  const poll3 = await prisma.poll.create({
    data: {
      question: 'What is the best way to learn programming?',
      isPublished: false, // Unpublished poll
      creatorId: users[2].id
    }
  });

  const poll3Options = await Promise.all([
    prisma.pollOption.create({
      data: {
        text: 'Online Courses',
        pollId: poll3.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Books',
        pollId: poll3.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Bootcamps',
        pollId: poll3.id
      }
    }),
    prisma.pollOption.create({
      data: {
        text: 'Self-taught Projects',
        pollId: poll3.id
      }
    })
  ]);

  console.log(`✅ Created 3 polls with options`);

  // Create sample votes
  console.log('🗳️  Creating sample votes...');

  await Promise.all([
    // Votes for poll 1 (Programming languages)
    prisma.vote.create({
      data: {
        userId: users[1].id,
        pollOptionId: poll1Options[0].id // Bob votes for JavaScript
      }
    }),
    prisma.vote.create({
      data: {
        userId: users[2].id,
        pollOptionId: poll1Options[1].id // Charlie votes for Python
      }
    }),

    // Votes for poll 2 (Web frameworks)
    prisma.vote.create({
      data: {
        userId: users[0].id,
        pollOptionId: poll2Options[0].id // Alice votes for React
      }
    }),
    prisma.vote.create({
      data: {
        userId: users[2].id,
        pollOptionId: poll2Options[0].id // Charlie votes for React
      }
    })
  ]);

  console.log(`✅ Created sample votes`);

  // Display summary
  console.log('\n📈 Seeding Summary:');
  console.log('==================');
  
  const userCount = await prisma.user.count();
  const pollCount = await prisma.poll.count();
  const optionCount = await prisma.pollOption.count();
  const voteCount = await prisma.vote.count();
  
  console.log(`👤 Users: ${userCount}`);
  console.log(`📊 Polls: ${pollCount}`);
  console.log(`📝 Options: ${optionCount}`);
  console.log(`🗳️  Votes: ${voteCount}`);

  console.log('\n🔐 Sample Login Credentials:');
  console.log('============================');
  console.log('Email: alice@example.com | Password: password123');
  console.log('Email: bob@example.com   | Password: password123');
  console.log('Email: charlie@example.com | Password: password123');

  console.log('\n🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });