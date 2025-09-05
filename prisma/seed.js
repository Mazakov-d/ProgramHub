const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create test users
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const user1 = await prisma.user.upsert({
    where: { email: 'john@example.com' },
    update: {},
    create: {
      email: 'john@example.com',
      password: hashedPassword,
      name: 'John Doe',
      bio: 'Software developer passionate about clean code'
    }
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'jane@example.com' },
    update: {},
    create: {
      email: 'jane@example.com',
      password: hashedPassword,
      name: 'Jane Smith',
      bio: 'Full-stack developer and open source contributor'
    }
  });

  console.log('✅ Users created:', { user1: user1.email, user2: user2.email });

  // Create folders
  const folder1 = await prisma.folder.create({
    data: {
      title: 'Workout Programs',
      readme: 'Collection of fitness and workout routines',
      ownerId: user1.id
    }
  });

  const folder2 = await prisma.folder.create({
    data: {
      title: 'Learning Projects',
      readme: 'Programming and learning projects',
      ownerId: user1.id
    }
  });

  const folder3 = await prisma.folder.create({
    data: {
      title: 'Nested Folder',
      readme: 'This is a nested folder inside Workout Programs',
      ownerId: user1.id,
      parentFolderId: folder1.id
    }
  });

  console.log('✅ Folders created');

  // Create programs
  const program1 = await prisma.program.create({
    data: {
      title: 'Beginner Workout Routine',
      description: 'A simple workout routine for beginners',
      readme: `# Beginner Workout Routine

This is a beginner-friendly workout routine that focuses on building strength and endurance.

## Exercises:
- Push-ups: 3 sets of 5-10 reps
- Squats: 3 sets of 10-15 reps
- Planks: 3 sets of 20-30 seconds

## Schedule:
- Monday: Upper body
- Wednesday: Lower body
- Friday: Full body

Start slow and gradually increase intensity!`,
      isPublic: true,
      ownerId: user1.id,
      folderId: folder1.id
    }
  });

  const program2 = await prisma.program.create({
    data: {
      title: 'Advanced JavaScript Concepts',
      description: 'Deep dive into modern JavaScript features',
      readme: `# Advanced JavaScript Concepts

Master advanced JavaScript concepts including:
- Closures and scope
- Prototypes and inheritance
- Async/await patterns
- Functional programming

## Prerequisites:
- Basic JavaScript knowledge
- Understanding of ES6+ features`,
      isPublic: true,
      ownerId: user2.id,
      folderId: folder2.id
    }
  });

  const program3 = await prisma.program.create({
    data: {
      title: 'Private Study Plan',
      description: 'My personal study schedule',
      readme: 'This is a private study plan for personal use.',
      isPublic: false,
      ownerId: user1.id,
      folderId: folder2.id
    }
  });

  console.log('✅ Programs created');

  // Create sessions
  const session1 = await prisma.session.create({
    data: {
      title: 'Morning Workout',
      notes: 'Felt great today, increased reps on push-ups',
      duration: 45,
      programId: program1.id
    }
  });

  const session2 = await prisma.session.create({
    data: {
      title: 'JavaScript Study Session',
      notes: 'Covered closures and scope, need to practice more',
      duration: 120,
      programId: program2.id
    }
  });

  console.log('✅ Sessions created');

  // Create logs
  await prisma.log.create({
    data: {
      userId: user1.id,
      sessionId: session1.id,
      completed: true,
      notes: 'Completed all sets, feeling stronger'
    }
  });

  await prisma.log.create({
    data: {
      userId: user2.id,
      sessionId: session2.id,
      completed: true,
      notes: 'Good progress on closures concept'
    }
  });

  console.log('✅ Logs created');

  // Fork a program
  const forkedProgram = await prisma.program.create({
    data: {
      title: 'Beginner Workout Routine (Forked)',
      description: 'A modified version of the beginner workout',
      readme: 'This is my modified version of the workout routine.',
      isPublic: false,
      parentProgramId: program1.id,
      ownerId: user2.id
    }
  });

  console.log('✅ Forked program created');

  console.log('🎉 Database seeding completed!');
  console.log('\n📊 Sample data created:');
  console.log(`- Users: ${user1.email}, ${user2.email}`);
  console.log(`- Folders: ${folder1.title}, ${folder2.title}, ${folder3.title}`);
  console.log(`- Programs: ${program1.title}, ${program2.title}, ${program3.title}`);
  console.log(`- Sessions: ${session1.title}, ${session2.title}`);
  console.log(`- Forked: ${forkedProgram.title}`);
  console.log('\n🔑 Test credentials:');
  console.log('Email: john@example.com, Password: password123');
  console.log('Email: jane@example.com, Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
