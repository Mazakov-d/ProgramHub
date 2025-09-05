const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Simple session store for testing (temporary workaround for JWT issue)
const sessions = new Map();

// Environment variables loaded
console.log('🚀 ProgramHub API server starting...');

// Middleware
app.use(cors());
app.use(express.json());

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    // First check session store (temporary workaround)
    if (sessions.has(token)) {
      const sessionData = sessions.get(token);
      if (sessionData.expiresAt > Date.now()) {
        req.user = sessionData.user;
        console.log('🔐 AUTH MIDDLEWARE - Session authenticated:', req.user.id);
        return next();
      } else {
        // Session expired, remove it
        sessions.delete(token);
      }
    }

    // Fallback to JWT verification
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('🔐 AUTH MIDDLEWARE - Token verification failed:', error.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// User Routes
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name
      },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Store in session (temporary workaround)
    sessions.set(token, {
      user,
      expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
    });

    console.log('🔐 SIGNUP - Session created:', token);

    res.status(201).json({
      user,
      token
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Store in session (temporary workaround)
    sessions.set(token, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt
      },
      expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
    });

    console.log('🔐 LOGIN - Session created:', token);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update profile information
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, bio, avatarUrl } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(bio !== undefined && { bio }),
        ...(avatarUrl !== undefined && { avatarUrl })
      },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Change password
app.put('/api/auth/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedNewPassword }
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Program Routes - MainTrack API

// MainTrack API: GET /api/programs?ownerId=me
app.get('/api/programs', authenticateToken, async (req, res) => {
  try {
    const { ownerId, isPublic, query, type, tags } = req.query;

    let where = {};

    if (ownerId === 'me') {
      // User's own programs
      where.ownerId = req.user.id;
    } else if (isPublic === 'true') {
      // Public programs for search
      where.isPublic = true;
      
      // Add search filters
      if (query) {
        where.OR = [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ];
      }
      
      if (type && type !== 'all') {
        where.type = type;
      }
      
      if (tags) {
        const tagArray = tags.split(',').map(tag => tag.trim());
        where.tags = { hasSome: tagArray };
      }
    }

    const programs = await prisma.program.findMany({
      where,
      include: {
        owner: {
          select: {
            id: true,
            name: true
          }
        },
        logs: {
          where: { userId: req.user.id }
        },
        userLikes: {
          where: { userId: req.user.id }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json(programs);
  } catch (error) {
    console.error('Get programs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: PATCH /api/programs/:id/visibility - toggle isPublic
app.patch('/api/programs/:id/visibility', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if program exists and user owns it
    const program = await prisma.program.findUnique({
      where: { id }
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (program.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Toggle visibility
    const updatedProgram = await prisma.program.update({
      where: { id },
      data: { isPublic: !program.isPublic }
    });

    res.json(updatedProgram);
  } catch (error) {
    console.error('Toggle program visibility error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete program (only by owner)
app.delete('/api/programs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if program exists and user owns it
    const program = await prisma.program.findUnique({
      where: { id }
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (program.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Delete program (cascade will handle related records)
    await prisma.program.delete({
      where: { id }
    });

    res.json({ message: 'Program deleted successfully' });
  } catch (error) {
    console.error('Delete program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/programs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const program = await prisma.program.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true
          }
        },
        userLikes: true
      }
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json(program);
  } catch (error) {
    console.error('Get program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: POST /api/programs - owner create
app.post('/api/programs', authenticateToken, async (req, res) => {
  try {
    const { title, description, content, type, tags, isPublic, planId } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const program = await prisma.program.create({
      data: {
        title,
        description,
        content,
        type: type || 'general',
        tags: tags || [],
        isPublic: isPublic || false,
        ownerId: req.user.id,
        planId: planId || null
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    res.status(201).json(program);
  } catch (error) {
    console.error('Create program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/programs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, content, type, tags, isPublic } = req.body;

    // Check if program exists and user owns it
    const program = await prisma.program.findUnique({
      where: { id }
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (program.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updatedProgram = await prisma.program.update({
      where: { id },
      data: {
        title,
        description,
        content,
        type,
        tags,
        isPublic
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    res.json(updatedProgram);
  } catch (error) {
    console.error('Update program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Like/Unlike program
app.post('/api/programs/:id/like', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if program exists
    const program = await prisma.program.findUnique({
      where: { id },
      include: {
        userLikes: {
          where: { userId: req.user.id }
        }
      }
    });

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    const existingLike = program.userLikes[0];

    if (existingLike) {
      // Unlike - remove the like
      await prisma.userLike.delete({
        where: { id: existingLike.id }
      });

      // Decrement like count
      await prisma.program.update({
        where: { id },
        data: { likes: { decrement: 1 } }
      });

      res.json({ isLiked: false, likes: program.likes - 1 });
    } else {
      // Like - create new like
      await prisma.userLike.create({
        data: {
          userId: req.user.id,
          programId: id
        }
      });

      // Increment like count
      await prisma.program.update({
        where: { id },
        data: { likes: { increment: 1 } }
      });

      res.json({ isLiked: true, likes: program.likes + 1 });
    }
  } catch (error) {
    console.error('Like program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Plan Routes
app.post('/api/plans', authenticateToken, async (req, res) => {
  try {
    const { title, description } = req.body;
    
    const plan = await prisma.plan.create({
      data: {
        title,
        description,
        ownerId: req.user.id
      }
    });
    
    res.status(201).json(plan);
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/plans', authenticateToken, async (req, res) => {
  try {
    const plans = await prisma.plan.findMany({
      where: { ownerId: req.user.id },
      include: {
        programs: true
      },
      orderBy: { updatedAt: 'desc' }
    });
    
    res.json(plans);
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/plans/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const plan = await prisma.plan.findUnique({
      where: { id },
      include: {
        programs: {
          include: {
            owner: {
              select: {
                id: true,
                name: true
              }
            },
            logs: {
              where: { userId: req.user.id }
            }
          }
        }
      }
    });
    
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    
    if (plan.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    res.json(plan);
  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/plans/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;
    
    // Check ownership
    const plan = await prisma.plan.findUnique({
      where: { id }
    });
    
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    
    if (plan.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    const updatedPlan = await prisma.plan.update({
      where: { id },
      data: { title, description }
    });
    
    res.json(updatedPlan);
  } catch (error) {
    console.error('Update plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/plans/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check ownership
    const plan = await prisma.plan.findUnique({
      where: { id }
    });
    
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    
    if (plan.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await prisma.plan.delete({
      where: { id }
    });
    
    res.json({ message: 'Plan deleted successfully' });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Move program to plan
app.patch('/api/programs/:id/move-to-plan', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { planId } = req.body;
    
    // Check if program exists and user owns it
    const program = await prisma.program.findUnique({
      where: { id }
    });
    
    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }
    
    if (program.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    // If planId is provided, check if plan exists and user owns it
    if (planId) {
      const plan = await prisma.plan.findUnique({
        where: { id: planId }
      });
      
      if (!plan) {
        return res.status(404).json({ error: 'Plan not found' });
      }
      
      if (plan.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
    }
    
    // Update program's plan
    const updatedProgram = await prisma.program.update({
      where: { id },
      data: { planId: planId || null }
    });
    
    res.json(updatedProgram);
  } catch (error) {
    console.error('Move program to plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Log Routes (MainTrack API)
// GET /api/logs/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD
app.get('/api/logs/calendar', authenticateToken, async (req, res) => {
  try {
    const { from, to } = req.query;
    
    if (!from || !to) {
      return res.status(400).json({ error: 'from and to dates are required' });
    }
    
    const logs = await prisma.log.findMany({
      where: {
        userId: req.user.id,
        scheduledFor: {
          gte: new Date(from),
          lte: new Date(to)
        }
      },
      include: {
        program: {
          select: {
            id: true,
            title: true,
            type: true
          }
        }
      },
      orderBy: { scheduledFor: 'asc' }
    });
    
    res.json(logs);
  } catch (error) {
    console.error('Get calendar logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/logs/by-program/:programId
app.get('/api/logs/by-program/:programId', authenticateToken, async (req, res) => {
  try {
    const { programId } = req.params;
    
    const logs = await prisma.log.findMany({
      where: {
        userId: req.user.id,
        programId
      },
      include: {
        program: {
          select: {
            id: true,
            title: true,
            type: true
          }
        }
      },
      orderBy: { scheduledFor: 'desc' }
    });
    
    res.json(logs);
  } catch (error) {
    console.error('Get program logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/logs - create or upsert log
app.post('/api/logs', authenticateToken, async (req, res) => {
  try {
    const { programId, scheduledFor, notes } = req.body;
    
    if (!programId) {
      return res.status(400).json({ error: 'programId is required' });
    }
    
    // Check if program exists
    const program = await prisma.program.findUnique({
      where: { id: programId }
    });
    
    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }
    
    // Create or update log
    const log = await prisma.log.upsert({
      where: {
        userId_programId: {
          userId: req.user.id,
          programId: programId
        }
      },
      update: {
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        notes
      },
      create: {
        userId: req.user.id,
        programId: programId,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        notes
      }
    });
    
    res.json(log);
  } catch (error) {
    console.error('Create/update log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/logs/:id - update log
app.patch('/api/logs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduledFor, notes } = req.body;
    
    // Check if log exists and belongs to user
    const log = await prisma.log.findUnique({
      where: { id }
    });
    
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }
    
    if (log.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    const updatedLog = await prisma.log.update({
      where: { id },
      data: {
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        notes
      }
    });
    
    res.json(updatedLog);
  } catch (error) {
    console.error('Update log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/logs/:id/complete - convenience endpoint
app.patch('/api/logs/:id/complete', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if log exists and belongs to user
    const log = await prisma.log.findUnique({
      where: { id }
    });
    
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }
    
    if (log.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    const updatedLog = await prisma.log.update({
      where: { id },
      data: {
        completed: !log.completed,
        completedAt: !log.completed ? new Date() : null
      }
    });
    
    res.json(updatedLog);
  } catch (error) {
    console.error('Complete log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/logs/:id - Delete a log
app.delete('/api/logs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if log exists and belongs to user
    const log = await prisma.log.findUnique({
      where: { id }
    });
    
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }
    
    if (log.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await prisma.log.delete({
      where: { id }
    });
    
    res.json({ message: 'Log deleted successfully' });
  } catch (error) {
    console.error('Delete log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Bulk scheduling endpoint
app.post('/api/programs/:id/schedule-bulk', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate } = req.body;
    
    if (!startDate) {
      return res.status(400).json({ error: 'startDate is required' });
    }
    
    // Check if program exists
    const program = await prisma.program.findUnique({
      where: { id }
    });
    
    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }
    
    // Create a single log entry for the entire program
    const log = await prisma.log.create({
      data: {
        userId: req.user.id,
        programId: id,
        scheduledFor: new Date(startDate)
      }
    });
    
    res.json(log);
  } catch (error) {
    console.error('Bulk schedule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: GET /api/users/:id - Public profile view
app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true,
        programs: {
          where: { isPublic: true },
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            tags: true,
            likes: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: PATCH /api/me - Edit own profile
app.patch('/api/me', authenticateToken, async (req, res) => {
  try {
    const { name, bio, avatarUrl } = req.body;
    
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(bio !== undefined && { bio }),
        ...(avatarUrl !== undefined && { avatarUrl })
      },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true
      }
    });
    
    res.json(updatedUser);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: PATCH /api/me/password - Change password
app.patch('/api/me/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    
    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedNewPassword }
    });
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// MainTrack API: GET /api/programs/:id/likes/count - Get like count
app.get('/api/programs/:id/likes/count', async (req, res) => {
  try {
    const { id } = req.params;
    
    const program = await prisma.program.findUnique({
      where: { id },
      select: { likes: true }
    });
    
    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }
    
    res.json({ likes: program.likes });
  } catch (error) {
    console.error('Get like count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Test JWT endpoint
app.get('/api/debug/test-jwt', (req, res) => {
  try {
    const token = jwt.sign(
      { userId: 'test-user-id' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    
    res.json({
      message: 'JWT test token generated',
      token,
      secret: process.env.JWT_SECRET ? 'Set' : 'Not set'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 ProgramHub API server running on port ${PORT}`);
  console.log(`📊 Database: ${process.env.DATABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? 'Set' : 'Not set'}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server...');
  await prisma.$disconnect();
  process.exit(0);
});
