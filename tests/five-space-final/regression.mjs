import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createPool } from '../../backend/src/db.ts'
import { migrate } from '../../backend/src/migrate.ts'
import { clone } from '../../scripts/registry-a2/preview.mjs'

// Playwright's write tests and cleanup must share this dedicated local database.
const cluster='postgresql://postgres@127.0.0.1:55461/'
const database='atlas_five_final_regression_qa'
const maintenance=createPool(cluster+'postgres')
try {
  if (!(await maintenance.query('SELECT FROM pg_database WHERE datname=$1',[database])).rowCount)
    await maintenance.query('CREATE DATABASE atlas_five_final_regression_qa TEMPLATE template0')
} finally {await maintenance.end()}
const pool=createPool(cluster+database)
try {
  await migrate(pool)
  await clone(pool)
  await pool.query('SELECT registry_restore_reviewed_excerpts()')
} finally {await pool.end()}
const env={...process.env,DATABASE_URL:cluster+database,PLAYWRIGHT_CHANNEL:'chrome'}
delete env.GROQ_API_KEY
delete env.GEMINI_API_KEY
const cli=fileURLToPath(import.meta.resolve('@playwright/test/cli'))
const child=spawn(process.execPath,[cli,'test','--reporter=line',...process.argv.slice(2)],{env,stdio:'inherit'})
child.on('exit',code=>{process.exitCode=code??1})
