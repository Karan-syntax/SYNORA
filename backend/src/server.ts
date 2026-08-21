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
import { app } from './app.js'
import { connectDB } from './config/db.js'
import { env } from './config/env.js'

async function startServer(): Promise<void> {
  try {
    await connectDB()

    app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

void startServer()
