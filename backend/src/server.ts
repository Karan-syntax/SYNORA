/**
 * ========================================================
 * GenAI Chat Workspace backend server
 * MAIN CORE CONTROLLER & ROUTING ROUTER
 * * DEVELOPED BY : Karan | B.Tech CSE
 * PURPOSE      : Academic Project Submission (2026)
 * SYSTEM AUTH  : Secured Session & Cookies Middleware Core
 * * COPYRIGHT © 2026 KARAN. ALL RIGHTS RESERVED.
 * ========================================================
 */
import dns from 'dns';

dns.setServers(['8.8.8.8', '8.8.4.4']);
dns.setDefaultResultOrder('ipv4first');
import bcrypt from 'bcryptjs'
import { app } from './app.js'
import { connectDB } from './config/db.js'
import { env } from './config/env.js'
import { User, UserRole } from './models/user.model.js'

async function ensureDemoUser(): Promise<void> {
  const demoEmail = 'student@example.com'
  const demoPassword = 'Password123'
  const demoHash = await bcrypt.hash(demoPassword, 12)

  await User.findOneAndUpdate(
    { email: demoEmail.toLowerCase() },
    {
      $set: {
        email: demoEmail.toLowerCase(),
        name: 'Student Demo',
        password: demoHash,
        role: UserRole.USER,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  )

  console.log('Demo user ready: student@example.com / Password123')
}

async function startServer(): Promise<void> {
  try {
    await connectDB()
    await ensureDemoUser()

    app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

void startServer()
